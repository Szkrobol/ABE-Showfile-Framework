// Plugin reload after a deploy: sends "ReloadUI All" as a DIRECT OSC /cmd (same as typing it in the command
// line). Verified 2026-10-12: from inside Lua, Cmd('ReloadUI All') is refused by MA3 ("Not allowed:ReloadUI"),
// so it must not go through handler.lua. Success is judged from the System Monitor log, not from the send.
import { CONFIG } from "./bridge.mjs";
import { sendOsc } from "./osc.mjs";
import { readSysmonFrom, sysmonSize } from "./sysmon.mjs";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const COMMAND = "ReloadUI All"; // fixed string, no parameters

export async function reloadPlugins({ timeoutMs = 10000 } = {}) {
    const offset = sysmonSize();
    const sent = await sendOsc({ host: CONFIG.oscHost, port: CONFIG.oscPort, address: "/cmd", args: [COMMAND] });
    if (offset === null) {
        return {
            sent,
            verified: null,
            note: "System Monitor log missing (listener not running), so the result cannot be verified.",
        };
    }
    const started = Date.now();
    let lines = [];
    let accepted = false;
    let rejected = false;
    while (Date.now() - started < timeoutMs && !accepted && !rejected) {
        await sleep(400);
        lines = readSysmonFrom(offset);
        accepted = lines.some((l) => /OK:\s*ReloadUI/.test(l));
        rejected = lines.some((l) => /Not allowed:\s*ReloadUI/.test(l));
    }
    return {
        sent,
        verified: true,
        accepted,
        rejected,
        waited_ms: Date.now() - started,
        updated_files: lines.filter((l) => /Updating file content/.test(l)).map((l) => l.replace(/^\S+\s+MainTask : /, "")),
        log_lines: lines.slice(-15),
    };
}
