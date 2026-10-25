<#
.SYNOPSIS
  Starts/stops a passive grandMA3 System Monitor listener that logs to a file.

.DESCRIPTION
  Mirrors what the VS Code extension carrot-industries.ma3-lua-api does: runs app_terminal.exe with no
  arguments and sends the single word "sysmon" to its stdin. stdin is kept open by a long-running ping,
  otherwise app_terminal exits on EOF. Output goes to <IpcDir>\sysmon.log.

  Only listens: nothing but "sysmon" is ever sent. Never touches other app_terminal processes (e.g. the
  one in the VS Code terminal); Stop kills only the process tree recorded in sysmon.pid.json.

.PARAMETER Action
  Start | Stop | Status
#>
param(
    [Parameter(Mandatory = $true)][ValidateSet('Start', 'Stop', 'Status')][string]$Action,
    [string]$IpcDir = 'C:\ProgramData\ABE_MA3_Bridge',
    [string]$Terminal = 'C:\Program Files\MALightingTechnology\gma3_2.5.1\bin\app_terminal.exe',
    [int]$MaxLogMB = 20,
    [int]$LifetimeSeconds = 86400,
    [string]$SessionIp = '127.0.0.1'   # 2.5: bare "sysmon" auto-discovers a dead virtual address (2.0.x.x)
)

$ErrorActionPreference = 'Stop'
$log = Join-Path $IpcDir 'sysmon.log'
$pidFile = Join-Path $IpcDir 'sysmon.pid.json'

function Get-Listener {
    if (-not (Test-Path $pidFile)) { return $null }
    $info = Get-Content $pidFile -Raw | ConvertFrom-Json
    $proc = Get-Process -Id $info.cmdPid -ErrorAction SilentlyContinue
    if ($proc -and $proc.ProcessName -eq 'powershell') { return $info }
    return $null
}

switch ($Action) {
    'Status' {
        $l = Get-Listener
        if ($l) { "RUNNING cmdPid=$($l.cmdPid) started=$($l.started)" } else { 'NOT RUNNING' }
        if (Test-Path $log) {
            $f = Get-Item $log
            "log: $($f.FullName) $([math]::Round($f.Length / 1KB)) KB, modified $($f.LastWriteTime)"
        } else { 'log: missing' }
    }
    'Start' {
        if (Get-Listener) { 'Already running.'; & $PSCommandPath -Action Status -IpcDir $IpcDir; return }
        if (-not (Test-Path $Terminal)) { throw "app_terminal.exe not found: $Terminal" }
        New-Item -ItemType Directory -Force $IpcDir | Out-Null
        if ((Test-Path $log) -and ((Get-Item $log).Length -gt ($MaxLogMB * 1MB))) {
            Move-Item $log "$log.1" -Force   # simple one-generation rotation
        }
        # 2.5 app_terminal block-buffers stdout unless it has a console, so it runs under a pseudo-console.
        $helper = Join-Path $PSScriptRoot 'sysmon-conpty.ps1'
        $helperArgs = @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', "`"$helper`"", '-Terminal', "`"$Terminal`"",
            '-Log', "`"$log`"", '-SessionIp', $SessionIp, '-LifetimeSeconds', $LifetimeSeconds)
        $p = Start-Process -FilePath 'powershell.exe' -ArgumentList $helperArgs -WindowStyle Hidden -PassThru
        @{ cmdPid = $p.Id; started = (Get-Date).ToString('o'); log = $log } | ConvertTo-Json | Set-Content $pidFile -Encoding UTF8
        Start-Sleep -Seconds 5
        & $PSCommandPath -Action Status -IpcDir $IpcDir
    }
    'Stop' {
        $l = Get-Listener
        if (-not $l) { 'Not running.'; if (Test-Path $pidFile) { Remove-Item $pidFile }; return }
        # /T kills only the tree under our helper powershell.exe (+ its app_terminal), not other terminals.
        & taskkill.exe /T /F /PID $l.cmdPid | Out-Null
        Remove-Item $pidFile -ErrorAction SilentlyContinue
        'Stopped.'
    }
}
