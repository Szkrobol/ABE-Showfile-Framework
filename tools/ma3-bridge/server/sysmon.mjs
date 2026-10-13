// Reader for the System Monitor log written by scripts/sysmon-listener.ps1.
// Read-only: only looks at the tail of the log file and never talks to MA3.
import fs from "node:fs";
import path from "node:path";
import { CONFIG } from "./bridge.mjs";

const TAIL_BYTES = 1024 * 1024; // look at the last 1 MiB only

export const SYSMON_LOG = path.join(CONFIG.ipcDir, "sysmon.log");
export const SYSMON_PID = path.join(CONFIG.ipcDir, "sysmon.pid.json");

// app_terminal writes in the console code page (observed: windows-1250 for Polish error text), while
// Lua output may be UTF-8. Decode per line: strict UTF-8 first, windows-1250 as fallback.
const utf8 = new TextDecoder("utf-8", { fatal: true });
const cp1250 = new TextDecoder("windows-1250");

function decodeLines(buf) {
    const out = [];
    let from = 0;
    while (from <= buf.length) {
        let to = buf.indexOf(0x0a, from);
        if (to < 0) to = buf.length;
        const line = buf.subarray(from, to);
        try {
            out.push(utf8.decode(line));
        } catch {
            out.push(cp1250.decode(line));
        }
        from = to + 1;
    }
    return out.join("\n");
}

function readTail(file, maxBytes) {
    const fd = fs.openSync(file, "r");
    try {
        const { size } = fs.fstatSync(fd);
        const start = Math.max(0, size - maxBytes);
        const buf = Buffer.alloc(size - start);
        fs.readSync(fd, buf, 0, buf.length, start);
        const bytes = start > 0 ? buf.subarray(buf.indexOf(0x0a) + 1) : buf; // drop partial first line
        return { text: decodeLines(bytes), size, truncated: start > 0 };
    } finally {
        fs.closeSync(fd);
    }
}

/** Current size of the log in bytes, or null when the listener never produced one. */
export function sysmonSize() {
    try {
        return fs.statSync(SYSMON_LOG).size;
    } catch {
        return null;
    }
}

/** Lines appended after byte `offset` (an earlier sysmonSize()). */
export function readSysmonFrom(offset) {
    const fd = fs.openSync(SYSMON_LOG, "r");
    try {
        const { size } = fs.fstatSync(fd);
        const start = offset <= size ? offset : 0; // log was rotated: read it all
        const buf = Buffer.alloc(size - start);
        fs.readSync(fd, buf, 0, buf.length, start);
        return decodeLines(buf).split("\n").filter((l) => l.length > 0);
    } finally {
        fs.closeSync(fd);
    }
}

function listenerInfo() {
    try {
        // PowerShell 5.1 writes a UTF-8 BOM with -Encoding UTF8
        const info = JSON.parse(fs.readFileSync(SYSMON_PID, "utf8").replace(/^﻿/, ""));
        let alive = false;
        try {
            process.kill(info.cmdPid, 0);
            alive = true;
        } catch {
            alive = false;
        }
        return { ...info, alive };
    } catch {
        return null;
    }
}

/**
 * @param {{lines?: number, filter?: string, afterId?: string}} opts
 * @returns {object|null} null when the log does not exist
 */
export function readSysmon({ lines = 200, filter, afterId } = {}) {
    if (!fs.existsSync(SYSMON_LOG)) return null;
    const stat = fs.statSync(SYSMON_LOG);
    const { text, size, truncated } = readTail(SYSMON_LOG, TAIL_BYTES);
    let all = text.split(/\r?\n/).filter((l) => l.length > 0);

    let markerFound = null;
    if (afterId) {
        const needle = `[BRIDGE] id=${afterId} begin`;
        const idx = all.findIndex((l) => l.includes(needle));
        markerFound = idx >= 0;
        if (markerFound) all = all.slice(idx);
        else all = [];
    }
    if (filter) {
        const f = filter.toLowerCase();
        all = all.filter((l) => l.toLowerCase().includes(f));
    }
    const total = all.length;
    const out = all.slice(-lines);
    return {
        file: SYSMON_LOG,
        size_bytes: size,
        modified: stat.mtime.toISOString(),
        age_s: Math.round((Date.now() - stat.mtimeMs) / 1000),
        tail_truncated: truncated,
        listener: listenerInfo(),
        after_id_found: markerFound,
        matched_lines: total,
        returned_lines: out.length,
        lines: out,
    };
}
