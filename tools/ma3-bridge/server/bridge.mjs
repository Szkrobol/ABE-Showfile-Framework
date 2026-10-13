// ABE <-> grandMA3 bridge core: request/response over OSC trigger + file IPC.
//
//   Node --(OSC /cmd  Lua "dofile('handler.lua')")--> MA3 (UDP 127.0.0.1:9000)
//   Node --(request.txt)--> handler.lua --(response-<id>.txt)--> Node
//
// Only loopback is used. Only allow-listed operations are accepted.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { sendOsc } from "./osc.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));

export const CONFIG = {
    ipcDir: process.env.MA3_BRIDGE_IPC_DIR || "C:/ProgramData/ABE_MA3_Bridge",
    oscHost: "127.0.0.1", // never configurable on purpose: no network exposure
    oscPort: Number(process.env.MA3_BRIDGE_OSC_PORT || 9000),
    handlerPath: path.resolve(HERE, "..", "lua", "handler.lua").replace(/\\/g, "/"),
};

if (/['"\r\n]/.test(CONFIG.handlerPath)) {
    throw new Error("handler path contains quote characters: " + CONFIG.handlerPath);
}

// ABE_Debug modes (docs/BUILD_AND_TEST.md section 4.2): all 1..31 may run.
// READONLY_MODES = modes that do not store anything (3 and 23 touch programmer state, so excluded).
export const ALL_MODES = Array.from({ length: 43 }, (_, i) => i + 1);
export const READONLY_MODES = [1, 2, 7, 8, 11, 12, 14, 15, 16, 19, 20, 21, 22, 24, 25, 26, 27, 28, 29, 30, 31, 32, 36, 37, 38, 41, 42];
export const WRITE_MODES = ALL_MODES.filter((m) => !READONLY_MODES.includes(m));

// Deny-list (accident guard, NOT a sandbox); same entries as CMD_DENY in handler.lua.
export const CMD_DENY = /^\s*(newshow|loadshow|saveshow|shutdown|reboot|restart|quit|lua)\b/i;

const history = [];
let chain = Promise.resolve();

function sleep(ms) {
    return new Promise((r) => setTimeout(r, ms));
}

function parseResponse(text) {
    const kv = {};
    const out = [];
    for (const line of text.split(/\r?\n/)) {
        if (line === "--END--" || line === "") continue;
        if (line.startsWith("out:")) {
            const body = line.slice(4);
            const i = body.indexOf("|");
            out.push(i < 0 ? { fn: "?", text: body } : { fn: body.slice(0, i), text: body.slice(i + 1) });
            continue;
        }
        const i = line.indexOf("=");
        if (i > 0) kv[line.slice(0, i)] = line.slice(i + 1);
    }
    return { kv, out };
}

async function callUnlocked(op, params = {}, timeoutMs = 6000) {
    const id = crypto.randomBytes(6).toString("hex");
    const lines = [`id=${id}`, `op=${op}`];
    for (const [k, v] of Object.entries(params)) {
        const s = String(v);
        if (/[\r\n]/.test(s)) throw new Error(`parameter ${k} contains a line break`);
        if (!/^[a-z_]+$/.test(k)) throw new Error(`bad parameter name ${k}`);
        lines.push(`${k}=${s}`);
    }
    fs.mkdirSync(CONFIG.ipcDir, { recursive: true });
    const respFile = path.join(CONFIG.ipcDir, `response-${id}.txt`);
    fs.writeFileSync(path.join(CONFIG.ipcDir, "request.txt"), lines.join("\n") + "\n", "utf8");

    const trigger = `Lua "dofile('${CONFIG.handlerPath}')"`;
    const t0 = Date.now();
    const rec = {
        id,
        op,
        params,
        sent_at: new Date(t0).toISOString(),
        protocol: { osc_sent: false, target: `${CONFIG.oscHost}:${CONFIG.oscPort}`, address: "/cmd" },
    };
    try {
        const sent = await sendOsc({ host: CONFIG.oscHost, port: CONFIG.oscPort, address: "/cmd", args: [trigger] });
        rec.protocol.osc_sent = true;
        rec.protocol.bytes = sent.bytes;
    } catch (e) {
        rec.error = "OSC send failed: " + e.message;
        history.push(rec);
        return rec;
    }

    while (Date.now() - t0 < timeoutMs) {
        if (fs.existsSync(respFile)) {
            const text = fs.readFileSync(respFile, "utf8");
            if (text.includes("--END--")) {
                try { fs.unlinkSync(respFile); } catch { /* ignore */ }
                const { kv, out } = parseResponse(text);
                rec.elapsed_ms = Date.now() - t0;
                rec.exec = { ok: kv.exec_ok === "true", error: kv.exec_error ?? null };
                rec.plugin = kv; // diagnostics produced by handler.lua
                rec.capture = out; // lines seen on global Echo/Printf while the hook was active
                history.push(rec);
                if (history.length > 200) history.shift();
                return rec;
            }
        }
        await sleep(40);
    }
    rec.elapsed_ms = Date.now() - t0;
    rec.error =
        "TIMEOUT: OSC datagram was sent, but no response file appeared. Either MA3 did not receive/execute " +
        "the /cmd (OSC input off, wrong port, Lua command refused) or handler.lua failed.";
    history.push(rec);
    return rec;
}

// Serialise calls: there is a single request.txt slot.
// Audit hook is injected (server.mjs) to avoid a circular import with audit.mjs.
let auditHook = null;
export function setAuditHook(fn) {
    auditHook = fn;
}

export function call(op, params, timeoutMs) {
    const run = chain.then(() => callUnlocked(op, params, timeoutMs));
    chain = run.catch(() => {});
    run.then(
        (r) => auditHook?.({ op, params, id: r.id, ok: r.exec?.ok ?? false, error: r.exec?.error ?? r.error }),
        (e) => auditHook?.({ op, params, ok: false, error: String(e?.message ?? e) }),
    );
    return run;
}

export function getHistory(n = 20) {
    return history.slice(-n);
}

export async function status() {
    const r = await call("info", {}, 4000);
    return r;
}

export async function sendCommand(command) {
    const m = CMD_DENY.exec(command);
    if (m) {
        return { error: `command rejected before sending: '${m[1]}' is on the deny-list`, command };
    }
    return call("cmd", { cmd: command });
}

// Mode 40 (Build All) runs for minutes: poll much longer and tolerate longer quiet gaps between sections.
export async function runTest({
    mode,
    plugin,
    quietMs = mode === 40 ? 20000 : 2500,
    maxMs = mode === 40 ? 420000 : 20000,
}) {
    if (!ALL_MODES.includes(mode)) {
        return { error: `ABE_Debug mode ${mode} is out of range 1..31`, allowed: ALL_MODES };
    }
    if (!/^[\w \-]{1,60}$/.test(plugin)) return { error: "invalid plugin name" };
    const start = await call("abe_test", { mode, plugin });
    if (!start.exec?.ok) return { stage: "start", start };
    const lines = [];
    const t0 = Date.now();
    let lastNew = Date.now();
    let polls = 0;
    while (Date.now() - t0 < maxMs) {
        await sleep(700);
        const f = await call("flush", {});
        polls++;
        if (f.capture?.length) {
            lines.push(...f.capture);
            lastNew = Date.now();
        } else if (!f.exec?.ok) {
            break;
        }
        if (lines.length > 0 && Date.now() - lastNew >= quietMs) break;
    }
    const stop = await call("flush", { stop: 1 });
    if (stop.capture?.length) lines.push(...stop.capture);
    return {
        stage: "done",
        mode,
        plugin,
        start: { exec: start.exec, plugin: start.plugin },
        polls,
        captured_lines: lines.length,
        capture: lines,
        stop: { exec: stop.exec },
        note: "capture = lines routed through global Echo/Printf while the hook was installed; not the System Monitor itself",
    };
}
