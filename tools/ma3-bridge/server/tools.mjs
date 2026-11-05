// ABE grandMA3 bridge - tool definitions (McpServer, no transport). Local only; OSC loopback + file IPC.
// Loaded fresh by worker.mjs for every list/call, so edits take effect without reconnecting MCP.
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { CONFIG, READONLY_MODES, call, runTest, sendCommand, setAuditHook, status } from "./bridge.mjs";
import { audit, readAuditTail } from "./audit.mjs";
import { diffSnapshots, listSnapshots, loadSnapshot, takeSnapshot } from "./snapshot.mjs";
import { SYSMON_LOG, readSysmon, sysmonSize } from "./sysmon.mjs";
import { reloadPlugins } from "./reload.mjs";
import { deploy } from "./deploy.mjs";
import { summarize } from "./runlog.mjs";

setAuditHook(audit);

const server = new McpServer({ name: "abe-ma3-bridge", version: "0.2.0" });
const SEND_CAPTURE_LINES = 20;

const text = (obj, isError = false) => ({
    content: [{ type: "text", text: typeof obj === "string" ? obj : JSON.stringify(obj, null, 2) }],
    isError,
});

server.registerTool(
    "ma3_status",
    {
        description:
            "Round-trip check: sends an OSC /cmd to grandMA3 that runs the bridge handler and returns its reply " +
            "(MA3 version, hook state). exec.ok=true proves OSC arrived, Lua ran and the file reply came back.",
        inputSchema: {},
    },
    async () => {
        const r = await status();
        return text({ config: { ...CONFIG }, result: r }, !r.exec?.ok);
    },
);

server.registerTool(
    "ma3_send_command",
    {
        description:
            "Run an MA3 command line command via Cmd(). Any command is allowed except those on the deny-list " +
            "(NewShow, LoadShow, SaveShow, Shutdown, Reboot, Restart, Quit, Lua), which are rejected before they leave " +
            "this process. The result carries ma3_refused when the System Monitor shows MA3 refused the command.",
        inputSchema: {
            command: z.string().min(1).max(220),
            verbose: z.boolean().default(false).describe("false: capture trimmed to the last 20 lines; true: full reply"),
        },
    },
    async ({ command, verbose }) => {
        const r = await sendCommand(command);
        if (!verbose && r.capture?.length > SEND_CAPTURE_LINES) {
            r.capture_omitted = r.capture.length - SEND_CAPTURE_LINES;
            r.capture = r.capture.slice(-SEND_CAPTURE_LINES);
        }
        // exec.ok only means pcall(Cmd) did not throw. MA3 can still refuse the command ("Not allowed:...");
        // that shows up only in the System Monitor, so look there.
        const id = r.plugin?.id;
        if (id && !r.error && sysmonSize() !== null) {
            await new Promise((res) => setTimeout(res, 300));
            const m = readSysmon({ lines: 50, afterId: id });
            const refused = m?.lines?.filter((l) => /Not allowed|Illegal|Unknown command|Cannot Create Object|Cannot |Object not found|Error/i.test(l)) ?? [];
            r.ma3_refused = refused;
            if (refused.length) return text(r, true);
        }
        return text(r, Boolean(r.error) || !r.exec?.ok);
    },
);

server.registerTool(
    "ma3_reload_plugins",
    {
        description:
            "Run 'ReloadUI All' (fixed command) so grandMA3 re-reads plugins from datapools/plugins after a deploy. " +
            "Sent as direct OSC, because MA3 refuses it from Lua. Verified from the System Monitor log " +
            "(accepted / rejected, which plugin files were updated). Does not modify showfile data.",
        inputSchema: {},
    },
    async () => {
        const r = await reloadPlugins();
        return text(r, r.verified === true && !r.accepted);
    },
);

server.registerTool(
    "ma3_list_plugins",
    {
        description: "List plugins in the loaded showfile (name and number) to find the ABE plugin. Read-only.",
        inputSchema: {},
    },
    async () => {
        const r = await call("list_plugins", {});
        return text(r, !r.exec?.ok);
    },
);

server.registerTool(
    "ma3_run_test",
    {
        description:
            "Run an ABE_Debug mode (1-43) and return a bounded view of the captured Echo/Printf output. " +
            `Read-only modes: ${READONLY_MODES.join(", ")}. All other modes STORE to the showfile ` +
            "(4,5,6 position macro/derived presets; 9,10 Gobo; 13 Beam; 17,18 Zoom/Focus) or touch the programmer (3,23): " +
            "take ma3_snapshot before and ma3_diff after. Sets the ABE_Debug global var for the run and restores it.",
        inputSchema: {
            mode: z.number().int().min(1).max(43).describe("ABE_Debug mode 1-43"),
            plugin: z.string().min(1).max(60).describe("Name of the ABE plugin in the showfile (see ma3_list_plugins)"),
            max_lines: z.number().int().min(1).max(500).default(80).describe("max captured lines returned inline"),
            filter: z.string().min(1).max(100).optional().describe("return only captured lines containing this (case-insensitive)"),
            full: z.boolean().default(false).describe("false: only problem lines + last 5 lines; true: head/tail of the whole capture"),
        },
    },
    async ({ mode, plugin, max_lines, filter, full }) => {
        const r = await runTest({ mode, plugin });
        if (r.error || r.stage !== "done") return text(r, true);
        // The full capture is written to a file (full_output_file); only a bounded view is returned inline.
        return text(summarize(r, { maxLines: max_lines, filter, full }));
    },
);

server.registerTool(
    "ma3_deploy",
    {
        description:
            "Deploy the ABE plugin to grandMA3 in one call: typecheck -> build -> package -> verify entry-point contract " +
            "-> backup the deployed plugin -> replace datapools/plugins/ABE_Showfile -> hash check -> ReloadUI All. " +
            "Stops at the first failing step; restores the backup if the copy fails. Fixed commands only. " +
            "Never touches showfile data. dry_run=true stops after verifying the package (MA3 untouched).",
        inputSchema: { dry_run: z.boolean().default(false) },
    },
    async ({ dry_run }) => {
        const r = await deploy({ dry_run });
        return text(r, !r.ok);
    },
);

server.registerTool(
    "ma3_snapshot",
    {
        description:
            "Structural snapshot of the pools ABE writes to (preset pools 1-9, groups, macros, sequences, ...): " +
            "pool / number / name. Saved to <IPC>/snapshots. Read-only. Detects creation, deletion and rename; " +
            "not value changes.",
        inputSchema: { label: z.string().max(30).optional() },
    },
    async ({ label }) => {
        const r = await takeSnapshot(label ?? "");
        if (!r.ok) return text(r, true);
        return text({ file: r.file, taken: r.snap.taken, objects: r.snap.items.length, containers: r.snap.containers });
    },
);

server.registerTool(
    "ma3_diff",
    {
        description:
            "Diff two snapshots (default: the two newest). Reports added / removed / renamed objects per pool. " +
            "Local files only; does not talk to MA3.",
        inputSchema: {
            before: z.string().optional().describe("snapshot file path (default: second newest)"),
            after: z.string().optional().describe("snapshot file path (default: newest)"),
        },
    },
    async ({ before, after }) => {
        const files = listSnapshots();
        const b = before ?? files[1];
        const a = after ?? files[0];
        if (!a || !b) return text({ error: "need two snapshots; call ma3_snapshot first", available: files.slice(0, 5) }, true);
        return text({ before: b, after: a, ...diffSnapshots(loadSnapshot(b), loadSnapshot(a)) });
    },
);

server.registerTool(
    "ma3_inspect",
    {
        description:
            "Read-only: discover the MA3 object API empirically for a path of child names under Root/DataPool " +
            "(e.g. 'DataPool.PresetPools.Beam'). Every attempt is reported as value or ERR; nothing is assumed. " +
            "dump=true also calls Dump() (output appears in the System Monitor between this call's markers).",
        inputSchema: {
            path: z.string().min(1).max(120),
            dump: z.boolean().default(false),
        },
    },
    async ({ path: objPath, dump }) => {
        const r = await call("inspect", { path: objPath, ...(dump ? { dump: 1 } : {}) });
        return text(r, !r.exec?.ok);
    },
);

// ABE effects (T14): one recipe line "Sequence N Cue C Part P.L". Path shape and property list are checked in handler.lua.
server.registerTool(
    "ma3_obj_dump",
    {
        description:
            "Read-only: Dump() of one recipe line, path 'Sequence N Cue C Part P.L'. Output appears in the System Monitor.",
        inputSchema: {
            path: z.string().min(1).max(80),
        },
    },
    async ({ path: objPath }) => {
        const r = await call("obj_dump", { path: objPath });
        return text(r, !r.exec?.ok);
    },
);

server.registerTool(
    "ma3_recipe_set",
    {
        description:
            "Set one allow-listed property (X, Y, XBlock, YBlock, XGroup, XWings) on a recipe line 'Sequence N Cue C Part P.L'. " +
            "Not a Lua tool: the property list and the path shape are fixed in handler.lua.",
        inputSchema: {
            path: z.string().min(1).max(80),
            prop: z.enum(["X", "Y", "XBlock", "YBlock", "XGroup", "XWings"]),
            value: z.string().min(1).max(40),
        },
    },
    async ({ path: objPath, prop, value }) => {
        const r = await call("recipe_set", { path: objPath, prop, value });
        return text(r, !r.exec?.ok);
    },
);

server.registerTool(
    "ma3_get_results",
    {
        description:
            "Recent calls the bridge sent to MA3, newest last, from the audit log (time, op, params, ok/error). " +
            "The log is shared across calls and sessions; full reply bodies are not kept.",
        inputSchema: { count: z.number().int().min(1).max(100).default(10) },
    },
    async ({ count }) => text(readAuditTail(count)),
);

server.registerTool(
    "ma3_get_system_monitor",
    {
        description:
            "Read the real grandMA3 System Monitor from the log written by the passive listener " +
            "(tools/ma3-bridge/scripts/sysmon-listener.ps1 -Action Start). Returns the last `lines` lines, optionally " +
            "filtered by case-insensitive substring `filter`, or starting at the bridge call `after_id` " +
            "('[BRIDGE] id=<id> begin'). If the listener log does not exist, falls back to the Echo/Printf capture buffer.",
        inputSchema: {
            lines: z.number().int().min(1).max(2000).default(50),
            filter: z.string().min(1).max(100).optional().describe("case-insensitive substring filter"),
            after_id: z.string().regex(/^[0-9a-f]{6,32}$/).optional().describe("bridge call id to start from"),
        },
    },
    async ({ lines, filter, after_id }) => {
        const r = readSysmon({ lines, filter, afterId: after_id });
        if (r) return text({ system_monitor_readable: true, ...r });
        const f = await call("flush", {});
        return text({
            system_monitor_readable: false,
            reason:
                `No System Monitor log at ${SYSMON_LOG}. Start the listener: ` +
                "powershell -File tools/ma3-bridge/scripts/sysmon-listener.ps1 -Action Start. " +
                "Falling back to the Echo/Printf capture buffer.",
            capture_since_last_flush: f.capture ?? [],
            exec: f.exec,
        });
    },
);

export { server };

