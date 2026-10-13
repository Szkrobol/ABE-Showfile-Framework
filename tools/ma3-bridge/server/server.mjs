#!/usr/bin/env node
// ABE grandMA3 bridge - stable MCP front (stdio). Tiny on purpose: no bridge logic lives here.
// Tool code is in tools.mjs and runs in a FRESH node process (worker.mjs) per list/call, so editing the
// bridge never needs an MCP reconnect. Only this file does, and it should rarely change.
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WORKER = path.join(HERE, "worker.mjs");
const WATCH_DIRS = [HERE, path.join(HERE, "..", "lua")];
const CALL_TIMEOUT_MS = 10 * 60 * 1000; // ma3_deploy can take minutes
const LIST_TIMEOUT_MS = 20 * 1000;

// MA3 requests share one request.txt slot, so jobs run strictly one at a time.
let queue = Promise.resolve();
function runWorker(payload, timeoutMs) {
    const job = queue.then(
        () =>
            new Promise((resolve) => {
                const child = spawn(process.execPath, [WORKER], { cwd: HERE, windowsHide: true });
                let out = "";
                let err = "";
                const timer = setTimeout(() => child.kill(), timeoutMs);
                child.stdout.on("data", (d) => (out += d));
                child.stderr.on("data", (d) => (err += d));
                child.on("close", (code) => {
                    clearTimeout(timer);
                    try {
                        resolve({ ok: true, value: JSON.parse(out) });
                    } catch {
                        resolve({ ok: false, error: `worker failed (exit ${code}): ${(err || out).slice(-1200)}` });
                    }
                });
                child.stdin.end(JSON.stringify(payload));
            }),
    );
    queue = job.catch(() => {});
    return job;
}

const server = new Server(
    { name: "abe-ma3-bridge", version: "0.3.0" },
    { capabilities: { tools: { listChanged: true } } },
);

// Keep the last good list: a syntax error in tools.mjs must not make every tool vanish; calls then
// report the real error instead.
let lastGood = null;
async function currentTools() {
    const r = await runWorker({ action: "list" }, LIST_TIMEOUT_MS);
    if (r.ok && Array.isArray(r.value?.tools)) {
        lastGood = r.value.tools;
        return lastGood;
    }
    if (lastGood) return lastGood;
    throw new Error(r.error ?? "worker returned no tool list");
}

server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: await currentTools() }));

server.setRequestHandler(CallToolRequestSchema, async (req) => {
    const r = await runWorker(
        { action: "call", name: req.params.name, arguments: req.params.arguments ?? {} },
        CALL_TIMEOUT_MS,
    );
    if (!r.ok) return { content: [{ type: "text", text: r.error }], isError: true };
    return r.value;
});

// Tell the client when the tool list (names/descriptions/schemas) changed.
let baseline = null;
let debounce = null;
async function checkList() {
    try {
        const now = JSON.stringify(await currentTools());
        if (baseline !== null && now !== baseline) await server.sendToolListChanged();
        baseline = now;
    } catch (e) {
        console.error("[abe-ma3-bridge] list check failed:", e.message);
    }
}
// Polling instead of fs.watch: on Windows fs.watch aborts the whole process with a native libuv assertion
// when the directory is given as an 8.3 short path, and that cannot be caught.
function sourceSignature() {
    let sig = "";
    for (const dir of WATCH_DIRS) {
        let names = [];
        try {
            names = fs.readdirSync(dir).filter((n) => /\.(mjs|lua)$/.test(n)).sort();
        } catch {
            continue;
        }
        for (const n of names) {
            try {
                sig += `${n}:${fs.statSync(path.join(dir, n)).mtimeMs};`;
            } catch {
                /* file vanished between readdir and stat */
            }
        }
    }
    return sig;
}
let lastSig = sourceSignature();
setInterval(() => {
    const sig = sourceSignature();
    if (sig === lastSig) return;
    lastSig = sig;
    clearTimeout(debounce);
    debounce = setTimeout(checkList, 400);
}, 1000).unref();

await server.connect(new StdioServerTransport());
console.error("[abe-ma3-bridge] front ready (hot-reload worker)");
void checkList();
