<#
.SYNOPSIS
  Switches the MCP bridge to the hot-reload front (server.front.mjs -> server.mjs). Run it yourself once.

.DESCRIPTION
  Why a script: the auto-mode classifier blocks Claude from editing the bridge's own MCP entry point, so this
  last, approved step is yours. It was validated in an isolated copy first (list, call, hot edit with
  list_changed, broken tools.mjs keeps the last good list, recovery).

  Steps (aborts and restores on any failure):
    1. backup  server.mjs        -> server.mjs.pre-hotreload
    2. patch   tools.mjs         : the stdio connect tail becomes `export { server };`
    3. check   node --check on tools.mjs, worker.mjs and the new front
    4. swap    server.front.mjs  -> server.mjs
  Afterwards run /mcp -> Reconnect abe-ma3-bridge ONCE. From then on, edits to the bridge need no reconnect.

  Roll back:  Copy-Item server\server.mjs.pre-hotreload server\server.mjs -Force   (then /mcp reconnect)
#>
$ErrorActionPreference = 'Stop'
$dir = Join-Path $PSScriptRoot '..\server' | Resolve-Path | Select-Object -ExpandProperty Path
$server = Join-Path $dir 'server.mjs'
$front  = Join-Path $dir 'server.front.mjs'
$tools  = Join-Path $dir 'tools.mjs'
$worker = Join-Path $dir 'worker.mjs'
$bak    = Join-Path $dir 'server.mjs.pre-hotreload'
$toolsBak = Join-Path $dir 'tools.mjs.pre-hotreload'

foreach ($f in $server, $front, $tools, $worker) { if (-not (Test-Path $f)) { throw "missing: $f" } }
if (Select-String -Path $server -Pattern 'worker\.mjs' -Quiet) { 'server.mjs is already the hot-reload front. Nothing to do.'; return }

Copy-Item $server $bak -Force
Copy-Item $tools $toolsBak -Force
try {
    $t = Get-Content $tools -Raw
    $patched = $t -replace '(?s)await server\.connect\(new StdioServerTransport\(\)\);\s*console\.error\([^\r\n]*\);\s*$', "export { server };`n"
    if ($patched -eq $t -and $t -notmatch 'export \{ server \};') { throw 'tools.mjs tail not recognised; nothing changed' }
    Set-Content $tools $patched -Encoding utf8

    foreach ($f in $tools, $worker, $front) {
        & node --check $f
        if ($LASTEXITCODE -ne 0) { throw "syntax check failed: $f" }
    }
    Move-Item $front $server -Force
    "OK. Backups: $bak , $toolsBak"
    'Now run:  /mcp  ->  Reconnect abe-ma3-bridge  (once).'
}
catch {
    Copy-Item $bak $server -Force
    Copy-Item $toolsBak $tools -Force
    Write-Error "Rolled back: $($_.Exception.Message)"
}
