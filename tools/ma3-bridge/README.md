# ABE ↔ grandMA3 bridge (Claude Code MCP)

Local, loopback-only bridge. No Python, no new npm dependencies (uses the already installed
`@modelcontextprotocol/sdk` + its `zod`).

```
Claude Code ──MCP stdio──> server.mjs ──OSC /cmd (UDP 127.0.0.1:9000)──> grandMA3
                               ^                                              │ Lua "dofile('.../handler.lua')"
                               └── response-<id>.txt  <── C:/ProgramData/ABE_MA3_Bridge ◄┘
```

* Trigger: OSC `/cmd` with `Lua "dofile('<repo>/tools/ma3-bridge/lua/handler.lua')"`. Requires MA3 OSC input on
  port 9000 with *Receive Command* enabled (this is the existing setup on this machine).
* Request: `request.txt` (key=value lines, unique `id`). Reply: `response-<id>.txt`, last line `--END--`.
* No plugin has to run inside MA3; `handler.lua` is a one-shot script, so nothing polls and nothing is imported
  into the showfile.

## Files
| File | Role |
|---|---|
| `server/server.mjs` | MCP server (tools below) |
| `server/bridge.mjs` | request/response core, allow-lists, test runner |
| `server/osc.mjs` | minimal OSC encoder/decoder + UDP sender |
| `lua/handler.lua` | one-shot MA3 handler, allow-listed operations only |
| `lua/probe.lua` | experiment 1: writes `probe.txt` with environment facts |
| `server/deploy.mjs` | one-call deploy (see `ma3_deploy`) |
| `server/runlog.mjs` | writes the full test capture to a file and returns a bounded summary |
| `server/reload.mjs` | `ReloadUI All` via direct OSC + verification in the System Monitor log |
| `server/sysmon.mjs` | reads the tail of `sysmon.log` (filter / start at a bridge call id) |
| `scripts/sysmon-listener.ps1` | `-Action Start\|Stop\|Status` for the passive System Monitor listener |

## System Monitor listener
Same mechanism as the VS Code extension `carrot-industries.ma3-lua-api`: `app_terminal.exe` is started with no
arguments and receives the single word `sysmon` on stdin (stdin is held open, otherwise it exits on EOF). It is a
second, independent client of app_gma3 (TCP 127.0.0.1:30021); it only listens. Output: `C:\ProgramData\ABE_MA3_Bridge\sysmon.log`.

```
powershell -File tools\ma3-bridge\scripts\sysmon-listener.ps1 -Action Start   # or Stop / Status
```
Lives about 24 h (`-LifetimeSeconds`) or until MA3 restarts; `Stop` kills only its own process tree. The log is appended
and rotated once (to `sysmon.log.1`) on `Start` when above 20 MB. Note: every (re)connect makes MA3 replay its whole
buffer, so after a `Stop`/`Start` the log contains the earlier lines again.

## Tools
| Tool | What it does |
|---|---|
| `ma3_status` | round trip: OSC → MA3 → Lua → file; returns MA3 version and hook state |
| `ma3_send_command` | any command via `Cmd()` except the deny-list (`NewShow`, `LoadShow`, `SaveShow`, `Shutdown`, `Reboot`, `Restart`, `Quit`, `Lua`), rejected before sending; adds `ma3_refused` when the System Monitor shows MA3 refused the command (`exec.ok` alone does not mean MA3 accepted it). The deny-list is an accident guard, not a sandbox; `capture` trimmed to the last 20 lines unless `verbose=true` |
| `ma3_reload_plugins` | fixed `ReloadUI All` as direct OSC (MA3 refuses it from Lua: `Not allowed:ReloadUI`), verified from the System Monitor log |
| `ma3_list_plugins` | `DataPool().Plugins` names/numbers (read-only) |
| `ma3_run_test` | any `ABE_Debug` mode 1–31. Read-only: 1,2,7,8,11,12,14,15,16,19–22,24–31; **storing** (showfile): 4,5,6,9,10,13,17,18; programmer state: 3,23 — snapshot before / diff after. Captures Echo/Printf. By default returns only problem lines + the last 5 lines; `full=true` gives the head/tail view (`max_lines`, `filter`, `problem_samples`); the full capture is written to `runs/run-<stamp>-mode<N>.txt` in the IPC dir (last 30 kept) |
| `ma3_deploy` | typecheck → build → package → verify entry contract → backup → replace `datapools/plugins/ABE_Showfile` → hash check → `ReloadUI All`; `dry_run=true` stops after the package check. Backups: `backup/` in the IPC dir (last 10 kept) |
| `ma3_snapshot` | read-only structural snapshot (pool / number / name) of preset pools 1–9, groups, macros, sequences, ...; saved to `snapshots/`. Detects create/delete/rename, not value changes |
| `ma3_diff` | diff of two snapshots (default: two newest); local files only |
| `ma3_inspect` | read-only empirical API discovery for an object path (every attempt reported as value or `ERR`); `dump=true` also calls `Dump()` |
| `ma3_get_results` | recent calls of this server process |

Every call into MA3 is appended to `audit.jsonl` in the IPC dir (time, op, params, ok/error).
There is intentionally no arbitrary-Lua tool (`ma3_lua`) yet; `Lua ...` is on the command deny-list.
MA3 treats an unknown leading word as an object name (`Illegal object:Fixture "<word>"` in the System Monitor).
| `ma3_get_system_monitor` | reads the real System Monitor from `sysmon.log` (params: `lines` default 50, `filter`, `after_id`); falls back to the capture buffer if the listener is not running |

Every result separates: `protocol` (OSC datagram sent), `exec` (result of executing), `plugin` (bridge
diagnostics from `handler.lua`), `capture` (lines that passed through global `Echo/Printf/ErrEcho/ErrPrintf`
while the capture hook was installed).

## After a reboot
1. Start grandMA3 onPC with OSC input on 9000 enabled (as before).
2. `mkdir C:\ProgramData\ABE_MA3_Bridge` if missing (the server also creates it).
3. Start Claude Code in the repo; approve the project MCP server `abe-ma3-bridge` from `.mcp.json`; call `ma3_status`.
