#requires -Version 5.1
<#
.SYNOPSIS
    ABE development loop - runner kolejki zadań (docs/TASKS.md).

.DESCRIPTION
    Skrypt odczytuje kolejkę zadań, wybiera pierwsze zadanie TODO, którego
    zależności są spełnione i którego bramka pozwala na autonomiczne wykonanie,
    po czym (w zależności od trybu) prezentuje plan lub wykonuje zadanie.

    Domyślny tryb to DryRun: skrypt NIE uruchamia agenta, NIE modyfikuje plików
    i NIE wykonuje operacji Git. W trybie DryRun skrypt pokazuje wybrane zadanie,
    gotowy prompt, plan kontroli oraz powody ewentualnego zatrzymania.

    Tryb wykonawczy (parametr -Execute) jest zablokowany do czasu jawnego
    włączenia: wymagana jest zmienna środowiskowa ABE_LOOP_EXECUTE=1.
    W trybie wykonawczym skrypt uruchamia `claude -p --output-format json`, wykonuje
    bramki `npm run typecheck` i `npm run build` (z limitem poprawek), sprawdza
    ochronę zmian użytkownika i weryfikuje aktualizację statusu w docs/TASKS.md.

    Bezpieczeństwo:
    - skrypt nigdy nie używa `--dangerously-skip-permissions` ani `--permission-mode bypassPermissions`;
      agent dostaje jawną listę narzędzi (`--allowedTools`) i listę zakazanych (`--disallowedTools`);
    - skrypt nigdy nie uruchamia `npm run package`;
    - zadania z bramką wymagającą decyzji użytkownika, testu MA3 lub package
      NIGDY nie są wykonywane automatycznie - blokują pętlę z raportem;
    - tryb wykonawczy nie modyfikuje konfiguracji Claude Code (.claude/settings*.json) ani nie przyznaje uprawnień;
    - skrypt sam nigdy nie wykonuje commit/stage/reset/checkout - po każdym etapie
      porównuje migawkę Git (HEAD, branch, indeks, hashe plików) i zatrzymuje pętlę
      przy naruszeniu (zmiana HEAD/brancha, stage, chronione ścieżki, zmiana pliku
      z niezacommitowanymi zmianami użytkownika). Niczego nie cofa automatycznie.

    Kody wyjścia: 0 = sukces / brak zadań do wykonania, 1 = błąd skryptu lub
    nieprawidłowe wywołanie, 2 = pętla zatrzymana po niepowodzeniu (agent, bramka,
    ochrona, status zadania), 3 = tryb wykonawczy zablokowany (brak ABE_LOOP_EXECUTE=1).

.PARAMETER QueuePath
    Ścieżka do kolejki (domyślnie docs/TASKS.md w katalogu repozytorium).

.PARAMETER Execute
    Próbuje włączyć tryb wykonawczy. Działa tylko przy ABE_LOOP_EXECUTE=1.

.PARAMETER SelfTest
    Uruchamia wewnętrzne kontrole skryptu (parser kolejki, bramki, wynik JSON agenta)
    na danych przykładowych. Bezpieczne: brak uruchamiania prawdziwego agenta
    i brak modyfikacji repozytorium (testy używają atrapy w katalogu
    tymczasowym %TEMP%, usuwanym po teście).

.PARAMETER TaskFilter
    Ogranicza raport DryRun do jednego zadania (np. ABE-T02).

.PARAMETER MaxTasks
    Maksymalna liczba zadań na jedno uruchomienie (tryb wykonawczy; domyślnie 3).

.PARAMETER MaxFixAttempts
    Maksymalna liczba ponownych prób poprawki na bramkę (domyślnie 2).

.PARAMETER TaskTimeoutSeconds
    Limit czasu wykonania pojedynczego zadania/agenta (domyślnie 1200).

.EXAMPLE
    powershell -ExecutionPolicy Bypass -File scripts\abe-loop.ps1
    powershell -ExecutionPolicy Bypass -File scripts\abe-loop.ps1 -SelfTest
    powershell -ExecutionPolicy Bypass -File scripts\abe-loop.ps1 -TaskFilter ABE-T02
    $env:ABE_LOOP_EXECUTE="1"; powershell -ExecutionPolicy Bypass -File scripts\abe-loop.ps1 -Execute -MaxTasks 1
#>
[CmdletBinding()]
param(
    [string]$QueuePath = "",
    [switch]$Execute,
    [switch]$SelfTest,
    [string]$TaskFilter = "",
    [ValidateRange(1, 50)][int]$MaxTasks = 3,
    [ValidateRange(0, 10)][int]$MaxFixAttempts = 2,
    [ValidateRange(10, 86400)][int]$TaskTimeoutSeconds = 1200
)

$ErrorActionPreference = "Stop"
$Script:RepoRoot = Split-Path -Parent $PSScriptRoot
if (-not $QueuePath) { $QueuePath = Join-Path $Script:RepoRoot "docs\TASKS.md" }
$Script:LoopExitCode = 0

$KnownStatuses = @("TODO", "IN_PROGRESS", "BLOCKED", "WAITING-DECISION", "WAITING-MA3", "DONE")
# Ścieżki względem korenia repo, separator "/", porównanie bez rozróżniania wielkości liter.
# Wpis kończący się na "/" oznacza katalog (prefiks), pozostałe - dokładną ścieżkę pliku.
$ProtectedPaths = @(
    ".gitignore", "plugins/", "copilot-instructions.md",
    "AGENTS.md", "CLAUDE.md", ".claude/", "scripts/abe-loop.ps1"
)
# Nadpisywane wyłącznie w SelfTest (atrapy); w trybie wykonawczym zawsze "claude" / "npm.cmd".
$Script:AgentExecutable = "claude"
$Script:NpmExecutable = "npm.cmd"
# Agent działa w `-p` bez pytań o zgodę: narzędzie spoza listy jest odrzucone. Bramki (npm) uruchamia
# wyłącznie skrypt, więc agent nie dostaje build/package/instalacji ani operacji Git zmieniających stan.
$Script:AgentAllowedTools = "Read,Edit,Write,Glob,Grep,Bash(npm run typecheck),Bash(git status *),Bash(git diff *),Bash(git log *),Bash(git show *)"
$Script:AgentDeniedTools = "Bash(git add *),Bash(git commit *),Bash(git push *),Bash(git reset *),Bash(git checkout *),Bash(git switch *),Bash(git restore *),Bash(git stash *),Bash(git clean *),Bash(npm run build*),Bash(npm run package*),Bash(node scripts/package.mjs*),Bash(npm install*),Bash(npm ci*),Bash(npx *),Bash(rm *),Bash(Remove-Item *)"

# =====================================================================
# Parsowanie kolejki
# =====================================================================

function Read-QueueFile {
    param([string]$Path)
    if (-not (Test-Path -LiteralPath $Path)) {
        throw "Kolejka nie znaleziona: $Path"
    }
    $raw = Get-Content -LiteralPath $Path -Raw -Encoding UTF8
    if ([string]::IsNullOrEmpty($raw)) {
        throw "Kolejka jest pusta: $Path"
    }
    return $raw
}

function Get-FieldValue {
    param([string]$Block, [string]$Name)
    $pattern = '(?ms)^- \*\*' + [regex]::Escape($Name) + ':\*\*\s*(.*?)(?=^\s*- \*\*[A-Za-z]|\z)'
    $m = [regex]::Match($Block, $pattern)
    if (-not $m.Success) { return "" }
    return $m.Groups[1].Value.Trim()
}

function Get-DependencyIds {
    param([string]$DependencyText)
    $result = @()
    if ([string]::IsNullOrWhiteSpace($DependencyText)) { return ,@($result) }
    if ($DependencyText -match '^\s*brak\b') { return ,@($result) }
    foreach ($m in [regex]::Matches($DependencyText, 'ABE-T\d+')) {
        $result += $m.Value
    }
    return ,@($result | Sort-Object -Unique)
}

function Parse-TaskQueue {
    param([string]$Raw)
    $headings = [regex]::Matches($Raw, '(?m)^###\s+(ABE-T\d+)\s+[—-]\s*(.+?)\s*$')
    if ($headings.Count -eq 0) {
        throw "Nieprawidlowy format kolejki: brak naglowkow '### ABE-Txx — tytul'."
    }
    $tasks = @()
    for ($i = 0; $i -lt $headings.Count; $i++) {
        $id = $headings[$i].Groups[1].Value.Trim()
        $title = $headings[$i].Groups[2].Value.Trim()
        $start = $headings[$i].Index + $headings[$i].Length
        $end = if ($i -lt $headings.Count - 1) { $headings[$i + 1].Index } else { $Raw.Length }
        $block = $Raw.Substring($start, $end - $start)
        $status = Get-FieldValue -Block $block -Name "Status"
        $tasks += [pscustomobject]@{
            Id       = $id
            Title    = $title
            Status   = $status
            Cel      = Get-FieldValue -Block $block -Name "Cel"
            Zakres   = Get-FieldValue -Block $block -Name "Zakres"
            Kryteria = Get-FieldValue -Block $block -Name "Kryteria akceptacji"
            Kontrole = Get-FieldValue -Block $block -Name "Kontrole"
            Bramka   = Get-FieldValue -Block $block -Name "Bramka"
            Deps     = Get-DependencyIds -DependencyText (Get-FieldValue -Block $block -Name "Zależności")
        }
    }
    return ,@($tasks)
}

# =====================================================================
# Logika bramek i wyboru zadania
# =====================================================================

function Get-GateBlockingReasons {
    param([string]$Gate)
    $reasons = @()
    if ([string]::IsNullOrWhiteSpace($Gate)) { return ,@($reasons) }
    $t = $Gate
    $soft = ($t -match 'zalecan|opcjonaln|nie wymag|nie blokuje|nie konieczn')
    if ($t -match 'decyzja') { $reasons += "wymagana decyzja uzytkownika" }
    if ($t -match 'package|pakowani') { $reasons += "wymaga operacji package" }
    if (-not $soft) {
        if ($t -match 'MA3|konsola') { $reasons += "wymaga testu na konsoli grandMA3" }
        if ($t -match 'zgoda') { $reasons += "wymaga zgody uzytkownika" }
    }
    return ,@($reasons | Sort-Object -Unique)
}

function Get-TaskBlockingReasons {
    param($Task, $AllTasks)
    $reasons = @()

    if ([string]::IsNullOrWhiteSpace($Task.Status)) {
        return ,@("brak pola Status")
    }
    if ($KnownStatuses -notcontains $Task.Status) {
        return ,@("nierozpoznany status '$($Task.Status)'")
    }

    switch ($Task.Status) {
        "IN_PROGRESS" { return ,@("status IN_PROGRESS (zadanie w trakcie)") }
        "BLOCKED" { return ,@("status BLOCKED (oznaczone przez wczesniejsze wykonanie)") }
        "WAITING-DECISION" { return ,@("status WAITING-DECISION (czeka na decyzje uzytkownika)") }
        "WAITING-MA3" { return ,@("status WAITING-MA3 (czeka na test na konsoli grandMA3)") }
        "DONE" { return ,@("status DONE") }
    }

    foreach ($depId in $Task.Deps) {
        $dep = $null
        foreach ($t in $AllTasks) { if ($t.Id -eq $depId) { $dep = $t; break } }
        if ($dep -eq $null) {
            $reasons += "nieznana zależność $depId (brak w kolejce)"
        }
        elseif ($dep.Status -ne "DONE") {
            $reasons += "zależność $depId nieukończona (status: $($dep.Status))"
        }
    }

    $gateReasons = Get-GateBlockingReasons -Gate $Task.Bramka
    if ($gateReasons.Count -gt 0) {
        $reasons += ("bramka: " + ($gateReasons -join "; "))
    }

    return ,$reasons
}

function Select-NextTask {
    param($Tasks)
    foreach ($task in $Tasks) {
        $reasons = Get-TaskBlockingReasons -Task $task -AllTasks $Tasks
        if ($reasons.Count -eq 0) {
            return @{ Task = $task; Reasons = @() }
        }
    }
    return $null
}

# =====================================================================
# Prompt i plan kontroli
# =====================================================================

function New-TaskPrompt {
    param($Task)
    $lines = @(
        "Zadanie ABE z kolejki: $($Task.Id) — $($Task.Title)",
        "",
        "[CEL]",
        $Task.Cel,
        "",
        "[ZAKRES]",
        $Task.Zakres,
        "",
        "[KRYTERIA AKCEPTACJI]",
        $Task.Kryteria,
        "",
        "[ZASADY GLOBALNE]",
        "- Nie nadpisuj zmian użytkownika (.gitignore, plugins/ABE_Showfile/*, copilot-instructions.md, AGENTS.md, CLAUDE.md, .claude/*, scripts/abe-loop.ps1) ani innych plików z niezacommitowanymi zmianami.",
        "- Zmieniaj wyłącznie pliki należące do zakresu zadania.",
        "- Po zmianach uruchom ``npm run typecheck`` i napraw błędy. Bramkę ``npm run build`` uruchamia skrypt po Twoim zakończeniu.",
        "- Nie uruchamiaj ``npm run build`` ani ``npm run package`` i nie wykonuj operacji Git zmieniających stan (stage, commit, reset, checkout).",
        "- Po zakończeniu zaktualizuj status zadania w docs/TASKS.md (DONE albo BLOCKED z powodem) i dopisz sekcję 'Wynik' (pliki, kontrole, ryzyka)."
    )
    return ($lines -join "`r`n")
}

function New-ControlPlan {
    param($Task)
    $lines = @(
        "1. npm run typecheck    — bramka 1 (po zmianach)",
        "2. npm run build        — bramka 2 (po typecheck)",
        "3. Poprawki             — maks. $MaxFixAttempts ponowne próby na bramkę (claude -p --resume <session_id>, z outputem błędu w prompcie)",
        "4. Kontrola ochronna    — migawka Git przed/po (po agencie i po każdej bramce): HEAD/branch, indeks, hashe plików, chronione ścieżki, pliki z zmianami użytkownika",
        "5. Weryfikacja statusu  — docs/TASKS.md: status DONE (BLOCKED zatrzymuje pętlę, kod wyjścia 2) + sekcja 'Wynik'",
        "Limity: max zadań na uruchomienie: $MaxTasks | timeout zadania: $TaskTimeoutSeconds s | max poprawek: $MaxFixAttempts"
    )
    return ($lines -join "`r`n")
}

# =====================================================================
# Odczyt wyniku agenta (claude -p --output-format json, defensywny)
# =====================================================================

function ConvertFrom-ClaudeJsonResult {
    # `claude -p --output-format json` zwraca jeden obiekt wyniku (type = "result").
    # Linie nie-JSON (np. ostrzeżenia na stdout) są tolerowane i zbierane osobno.
    param([string[]]$Lines)
    $nonJson = @()
    $result = $null
    foreach ($line in $Lines) {
        $s = [string]$line
        if ([string]::IsNullOrWhiteSpace($s)) { continue }
        if ($s.Trim().StartsWith("{")) {
            try {
                $e = $s | ConvertFrom-Json -ErrorAction Stop
                if ($e.PSObject.Properties['type']) { $result = $e; continue }
            }
            catch { }
        }
        $nonJson += $s
    }
    $sessionId = ""
    $lastText = ""
    $subtype = ""
    $isError = $false
    if ($null -ne $result) {
        if ($result.PSObject.Properties['session_id']) { $sessionId = [string]$result.session_id }
        if ($result.PSObject.Properties['result']) { $lastText = [string]$result.result }
        if ($result.PSObject.Properties['subtype']) { $subtype = [string]$result.subtype }
        if ($result.PSObject.Properties['is_error']) { $isError = [bool]$result.is_error }
    }
    return [pscustomobject]@{
        SessionId = $sessionId
        LastText  = $lastText
        Subtype   = $subtype
        IsError   = $isError
        NonJson   = $nonJson
    }
}

function Test-AgentResultOk {
    # Kod wyjścia 0 nie wystarcza: wynik musi mieć subtype "success", bez is_error,
    # i musi zawierać session_id (potrzebny do poprawek przez --resume).
    param([int]$ExitCode, [string]$Subtype, [bool]$IsError = $false, [string]$SessionId = "")
    if ($ExitCode -ne 0) { return $false }
    if ($IsError) { return $false }
    if ($Subtype -ne "success") { return $false }
    if ([string]::IsNullOrWhiteSpace($SessionId)) { return $false }
    return $true
}

function Get-DirectChildPids {
    $kids = @(Get-CimInstance -ClassName Win32_Process -Filter ("ParentProcessId=" + $PID) -ErrorAction SilentlyContinue)
    return @($kids | ForEach-Object { [int]$_.ProcessId })
}

function Stop-NewChildProcessTrees {
    # Start-Job w PS 5.1 uruchamia osobny powershell.exe jako dziecko bieżącego procesu.
    # Stop-Job zabija tylko jego, a nie agenta/npm uruchomionego głębiej - taki proces-sierota
    # mógłby dalej zmieniać repozytorium po timeoucie. Zabijamy więc całe drzewo
    # (taskkill /T) dla dzieci powstałych po $KnownPids, PRZED Stop-Job.
    param([int[]]$KnownPids)
    foreach ($childPid in (Get-DirectChildPids)) {
        if ($KnownPids -contains $childPid) { continue }
        & taskkill.exe /PID $childPid /T /F 2>&1 | Out-Null
    }
}

# =====================================================================
# Tryb wykonawczy (ZABLOKOWANY domyślnie)
# =====================================================================

function Invoke-AgentTask {
    # Start-Job w Windows PowerShell 5.1 startuje w katalogu Documents, a nie w
    # katalogu wywołującego - dlatego job sam ustawia i weryfikuje katalog roboczy.
    # Gdy $SessionId jest podany, agent kontynuuje tę sesję (claude -p --resume <id>).
    # Prompt idzie na końcu po `--`, bo --allowedTools/--disallowedTools przyjmują wiele wartości.
    param(
        [string]$Prompt,
        [int]$TimeoutSeconds,
        [string]$SessionId = "",
        [string]$WorkingDirectory = ""
    )
    if (-not $WorkingDirectory) { $WorkingDirectory = $Script:RepoRoot }
    $knownPids = Get-DirectChildPids
    $job = Start-Job -ScriptBlock {
        param($p, $dir, $sid, $exe, $allowed, $denied)
        try {
            Set-Location -LiteralPath $dir -ErrorAction Stop
            $actual = (Get-Location).ProviderPath
            $expected = (Resolve-Path -LiteralPath $dir -ErrorAction Stop).ProviderPath
            if ($actual -ne $expected) {
                throw "katalog roboczy joba '$actual' != oczekiwany '$expected'"
            }
        }
        catch {
            return [pscustomobject]@{ Out = @("[abe-loop] nie mozna ustawic katalogu roboczego: " + $_.Exception.Message); Code = -1; Cwd = "" }
        }
        # cmd.exe kończy polecenie na znaku nowej linii (prompt zostałby po cichu obcięty
        # do pierwszej linii) i nie rozumie \" (ryzyko wstrzyknięcia). Dla shimów .cmd/.bat
        # prompt jest więc spłaszczany; .ps1/.exe dostają prompt bez zmian.
        $resolved = Get-Command $exe -ErrorAction SilentlyContinue | Select-Object -First 1
        if ($resolved -and ([string]$resolved.Source) -match '\.(cmd|bat)$') {
            $p = ([string]$p -replace "\r?\n", " ") -replace '"', "'"
        }
        $cliArgs = @("-p", "--output-format", "json", "--permission-mode", "acceptEdits", "--allowedTools", $allowed, "--disallowedTools", $denied)
        if ($sid) { $cliArgs += @("--resume", $sid) }
        $cliArgs += @("--", $p)
        $out = & $exe @cliArgs 2>&1
        [pscustomobject]@{ Out = $out; Code = $LASTEXITCODE; Cwd = $actual }
    } -ArgumentList $Prompt, $WorkingDirectory, $SessionId, $Script:AgentExecutable, $Script:AgentAllowedTools, $Script:AgentDeniedTools
    $failure = { param($reason) [pscustomobject]@{ ExitCode = -1; SessionId = ""; LastText = ""; Subtype = $reason; IsError = $true; NonJson = @(); Cwd = "" } }
    try {
        if (-not (Wait-Job -Job $job -Timeout $TimeoutSeconds)) {
            Stop-NewChildProcessTrees -KnownPids $knownPids
            Stop-Job -Job $job -ErrorAction SilentlyContinue
            return (& $failure "timeout")
        }
        if ($job.State -eq "Failed") {
            return (& $failure "job-failed")
        }
        $result = @(Receive-Job -Job $job -ErrorAction SilentlyContinue) | Where-Object { $_ -ne $null } | Select-Object -Last 1
        if ($null -eq $result -or -not $result.PSObject.Properties['Code']) {
            return (& $failure "no-output")
        }
        $parsed = ConvertFrom-ClaudeJsonResult -Lines $result.Out
        return [pscustomobject]@{
            ExitCode  = [int]$result.Code
            SessionId = $parsed.SessionId
            LastText  = $parsed.LastText
            Subtype   = $parsed.Subtype
            IsError   = $parsed.IsError
            NonJson   = $parsed.NonJson
            Cwd       = [string]$result.Cwd
        }
    }
    finally {
        Remove-Job -Job $job -Force -ErrorAction SilentlyContinue
    }
}

# =====================================================================
# Bramki (npm) - przechwycenie stderr i kodu wyjścia, retry z outputem błędu
# =====================================================================

function Invoke-GateCommand {
    # W Windows PowerShell 5.1 przekierowanie `2>&1` natywnego polecenia zamienia
    # każdą linię stderr w ErrorRecord, który przy $ErrorActionPreference='Stop'
    # staje się wyjątkiem (przerywa pętlę, zanim zadziała retry). Dlatego na czas
    # polecenia preferencja jest ustawiana na Continue, a o wyniku decyduje
    # wyłącznie $LASTEXITCODE. Output (stdout+stderr) wraca w polu Output.
    # $WorkingDirectory: polecenie zawsze startuje w tym katalogu (domyślnie korzeń repo),
    # niezależnie od katalogu, z którego uruchomiono skrypt.
    param([string]$FilePath, [string[]]$Arguments = @(), [string]$WorkingDirectory = "")
    if (-not $WorkingDirectory) { $WorkingDirectory = $Script:RepoRoot }
    $saved = $ErrorActionPreference
    $ErrorActionPreference = "Continue"
    $code = -1
    $lines = @()
    $pushed = $false
    try {
        Push-Location -LiteralPath $WorkingDirectory -ErrorAction Stop
        $pushed = $true
        $global:LASTEXITCODE = 0
        $lines = @(& $FilePath @Arguments 2>&1 | ForEach-Object { [string]$_ })
        $code = [int]$global:LASTEXITCODE
    }
    catch {
        $lines += ("[abe-loop] nie mozna uruchomic '" + $FilePath + "': " + $_.Exception.Message)
        $code = -1
    }
    finally {
        if ($pushed) { Pop-Location }
        $ErrorActionPreference = $saved
    }
    return [pscustomobject]@{ ExitCode = $code; Output = ($lines -join "`n") }
}

function New-FixPrompt {
    # Prompt poprawkowy zawiera rzeczywisty output nieudanej bramki (ogon, gdy długi).
    # Gdy sesja NIE jest kontynuowana, agent nie zna zadania - dołączamy jego kontekst.
    param([string]$GateName, [string]$Output, $Task, [bool]$ContinuesSession, [int]$MaxChars = 6000)
    $text = [string]$Output
    if ($text.Length -gt $MaxChars) {
        $text = "[...obciete, pokazano koncowke...]`n" + $text.Substring($text.Length - $MaxChars)
    }
    if ([string]::IsNullOrWhiteSpace($text)) { $text = "(komenda nie zwrocila zadnego outputu)" }
    $lines = @("[POPRAWKA] Bramka $GateName nie przechodzi.")
    if (-not $ContinuesSession -and $Task) {
        $lines += ""
        $lines += "To jest NOWA sesja (poprzednia nie jest kontynuowana). Kontekst zadania: $($Task.Id) — $($Task.Title)"
        if ($Task.Cel) { $lines += "[CEL] " + $Task.Cel }
        if ($Task.Zakres) { $lines += "[ZAKRES] " + $Task.Zakres }
    }
    $lines += ""
    $lines += "[WYNIK KOMENDY npm run $GateName]"
    $lines += $text
    $lines += ""
    $lines += "Popraw wylacznie problemy konieczne do przejscia bramki, bez zmiany logiki ABE poza zakresem zadania, a nastepnie uruchom ``npm run $GateName`` ponownie."
    return ($lines -join "`r`n")
}

function Invoke-GateWithRetry {
    # $Gate: scriptblock zwracający { ExitCode; Output }.
    # $Fix : scriptblock przyjmujący output bramki, zwracający $true gdy agent poprawki zakończył się OK.
    # Wykonuje bramkę, a po porażce maks. $MaxFix prób poprawki (każda po niej: ponowna bramka).
    param([scriptblock]$Gate, [scriptblock]$Fix, [int]$MaxFix)
    $fixes = 0
    $runs = 0
    while ($true) {
        $g = & $Gate
        $runs++
        if ($g.Output) { Write-Host $g.Output }
        if ($g.ExitCode -eq 0) {
            return [pscustomobject]@{ Ok = $true; Runs = $runs; Fixes = $fixes; Reason = "" }
        }
        if ($fixes -ge $MaxFix) {
            return [pscustomobject]@{ Ok = $false; Runs = $runs; Fixes = $fixes; Reason = "limit-poprawek" }
        }
        $fixes++
        $fixOk = & $Fix $g.Output
        if (-not $fixOk) {
            return [pscustomobject]@{ Ok = $false; Runs = $runs; Fixes = $fixes; Reason = "poprawka-nieudana" }
        }
    }
}

function Invoke-NpmGateStage {
    param([string]$GateName, $Task, [hashtable]$State)
    # Zwykłe scriptblocki (bez GetNewClosure): zmienne $GateName/$Task/$State są
    # widoczne przez zakres dynamiczny, a funkcje skryptu pozostają dostępne.
    $gate = { Invoke-GateCommand -FilePath $Script:NpmExecutable -Arguments @("run", $GateName) -WorkingDirectory $Script:RepoRoot }
    $fix = {
        param($out)
        $continues = [bool]$State.SessionId
        $prompt = New-FixPrompt -GateName $GateName -Output $out -Task $Task -ContinuesSession $continues
        $fr = Invoke-AgentTask -Prompt $prompt -TimeoutSeconds ([math]::Min(600, $TaskTimeoutSeconds)) -SessionId $State.SessionId
        if ($fr.SessionId) { $State.SessionId = $fr.SessionId }
        $ok = Test-AgentResultOk -ExitCode $fr.ExitCode -Subtype $fr.Subtype -IsError $fr.IsError -SessionId $fr.SessionId
        if (-not $ok) {
            Write-Host "[NIEPOWODZENIE] poprawka $GateName (exit=$($fr.ExitCode) subtype=$($fr.Subtype))" -ForegroundColor Red
        }
        return $ok
    }
    return (Invoke-GateWithRetry -Gate $gate -Fix $fix -MaxFix $MaxFixAttempts)
}

# ---------------------------------------------------------------------
# Ochrona repozytorium (migawki Git). Skrypt jest wyłącznie obserwatorem:
# nigdy nie wykonuje stage/commit/reset/checkout ani nie cofa zmian.
# ---------------------------------------------------------------------

function Invoke-Git {
    # Zawsze `git -C <korzeń repo>` - wynik nie zależy od bieżącego katalogu procesu.
    # core.quotepath=false + UTF-8: ścieżki z polskimi znakami nie są cytowane/psute.
    param([string[]]$GitArgs)
    $saved = $ErrorActionPreference
    $ErrorActionPreference = "Continue"
    $savedEnc = $null
    try {
        try { $savedEnc = [Console]::OutputEncoding; [Console]::OutputEncoding = [Text.Encoding]::UTF8 } catch { $savedEnc = $null }
        $global:LASTEXITCODE = 0
        $out = @(& git -C $Script:RepoRoot -c core.quotepath=false @GitArgs 2>$null | ForEach-Object { [string]$_ })
        return [pscustomobject]@{ ExitCode = [int]$global:LASTEXITCODE; Output = $out }
    }
    finally {
        if ($savedEnc) { try { [Console]::OutputEncoding = $savedEnc } catch { } }
        $ErrorActionPreference = $saved
    }
}

function ConvertTo-RepoPath {
    param([string]$Path)
    return (([string]$Path) -replace '\\', '/').Trim()
}

function Assert-RepoRoot {
    # Wykonywanie ma sens tylko w korzeniu właściwego repozytorium (z package.json).
    $r = Invoke-Git @("rev-parse", "--show-prefix")
    if ($r.ExitCode -ne 0) { throw "'$($Script:RepoRoot)' nie jest repozytorium Git" }
    $prefix = ($r.Output -join "").Trim()
    if ($prefix) { throw "'$($Script:RepoRoot)' nie jest korzeniem repozytorium Git (prefiks: '$prefix')" }
    if (-not (Test-Path -LiteralPath (Join-Path $Script:RepoRoot "package.json") -PathType Leaf)) {
        throw "brak package.json w '$($Script:RepoRoot)' - bramki npm nie mialyby sensu"
    }
}

function Get-GitSnapshot {
    # Migawka: HEAD, branch oraz każdy wpis `git status` (z rozwiniętymi katalogami
    # nieśledzonymi) wraz z hashem zawartości pliku. Hash pozwala wykryć dalszą zmianę
    # pliku, który użytkownik miał już zmodyfikowany (sam wiersz statusu się nie zmienia).
    $head = Invoke-Git @("rev-parse", "--verify", "-q", "HEAD")
    $branch = Invoke-Git @("symbolic-ref", "--short", "-q", "HEAD")
    $st = Invoke-Git @("status", "--porcelain=v1", "-z", "--untracked-files=all")
    if ($st.ExitCode -ne 0) { throw "git status nie dziala (kod wyjscia $($st.ExitCode))" }

    $parts = ($st.Output -join "`n").Split([char]0)
    $entries = @{}
    $i = 0
    while ($i -lt $parts.Count) {
        $e = $parts[$i]
        $i++
        if ($e.Length -lt 4) { continue }
        $x = $e.Substring(0, 1)
        $y = $e.Substring(1, 1)
        $path = ConvertTo-RepoPath $e.Substring(3)
        if ($x -eq "R" -or $x -eq "C" -or $y -eq "R" -or $y -eq "C") {
            # W formacie -z po ścieżce docelowej następuje ścieżka źródłowa.
            if ($i -lt $parts.Count -and $parts[$i]) {
                $orig = ConvertTo-RepoPath $parts[$i]
                if (-not $entries.ContainsKey($orig.ToLowerInvariant())) {
                    $entries[$orig.ToLowerInvariant()] = [pscustomobject]@{ Path = $orig; X = "D"; Y = " "; Hash = "<brak>" }
                }
            }
            $i++
        }
        $full = Join-Path $Script:RepoRoot $path
        $hash = "<brak>"
        if (Test-Path -LiteralPath $full -PathType Leaf) {
            $hash = (Get-FileHash -LiteralPath $full -Algorithm SHA256).Hash
        }
        $entries[$path.ToLowerInvariant()] = [pscustomobject]@{ Path = $path; X = $x; Y = $y; Hash = $hash }
    }
    return [pscustomobject]@{
        Head    = $(if ($head.ExitCode -eq 0) { ($head.Output -join "").Trim() } else { "" })
        Branch  = $(if ($branch.ExitCode -eq 0) { ($branch.Output -join "").Trim() } else { "(detached)" })
        Entries = $entries
    }
}

function Test-ProtectedPath {
    param([string]$Path)
    $p = ConvertTo-RepoPath $Path
    foreach ($pp in $ProtectedPaths) {
        if ($pp.EndsWith("/")) {
            if ($p.StartsWith($pp, [StringComparison]::OrdinalIgnoreCase)) { return $true }
        }
        elseif ($p.Equals($pp, [StringComparison]::OrdinalIgnoreCase)) { return $true }
    }
    return $false
}

function Get-QueueRelativePath {
    $root = [IO.Path]::GetFullPath($Script:RepoRoot).TrimEnd('\') + '\'
    $full = [IO.Path]::GetFullPath($QueuePath)
    if ($full.StartsWith($root, [StringComparison]::OrdinalIgnoreCase)) {
        return (ConvertTo-RepoPath $full.Substring($root.Length))
    }
    return ""
}

function Test-ProtectionViolation {
    # Porównuje migawkę przed/po. Zwraca listę naruszeń (pusta = brak).
    # Reguły: (1) HEAD/branch bez zmian, (2) chronione ścieżki nietknięte,
    # (3) pliki, które użytkownik miał już zmodyfikowane, nie zmieniają zawartości
    # (wyjątek: plik kolejki), (4) brak nowych wpisów w indeksie (stage),
    # (5) brak nowych usunięć, (6) zmiany użytkownika nie znikają ze statusu.
    param($Before, $After, [string]$QueueRelPath = "")
    $v = @()
    if ($Before.Head -ne $After.Head) {
        $v += "zmieniono HEAD ($($Before.Head) -> $($After.Head)): commit/reset/checkout sa niedozwolone"
    }
    if ($Before.Branch -ne $After.Branch) {
        $v += "zmieniono branch ($($Before.Branch) -> $($After.Branch))"
    }
    $queueKey = $QueueRelPath.ToLowerInvariant()
    foreach ($key in $After.Entries.Keys) {
        $a = $After.Entries[$key]
        $b = $Before.Entries[$key]
        $isNew = ($b -eq $null)
        $changed = $isNew -or ($b.Hash -ne $a.Hash) -or ($b.X -ne $a.X) -or ($b.Y -ne $a.Y)
        if (-not $changed) { continue }
        if (Test-ProtectedPath $a.Path) {
            $v += "zmiana chronionego zasobu: [$($a.X)$($a.Y)] $($a.Path)"
        }
        if (-not $isNew -and $b.Hash -ne $a.Hash -and $key -ne $queueKey) {
            $v += "zmieniono plik z niezacommitowanymi zmianami uzytkownika: $($a.Path)"
        }
        if ($a.X -ne " " -and $a.X -ne "?" -and $a.X -ne "!" -and ($isNew -or $b.X -ne $a.X)) {
            $v += "zmiana indeksu (stage) niedozwolona: [$($a.X)$($a.Y)] $($a.Path)"
        }
        if (($a.X -eq "D" -or $a.Y -eq "D") -and ($isNew -or $b.X -ne $a.X -or $b.Y -ne $a.Y)) {
            $v += "usuniecie pliku w trybie exec: $($a.Path)"
        }
    }
    foreach ($key in $Before.Entries.Keys) {
        if (-not $After.Entries.ContainsKey($key)) {
            $v += "zmiana uzytkownika zniknela ze statusu (revert/stash/commit?): $($Before.Entries[$key].Path)"
        }
    }
    return ,@($v | Sort-Object -Unique)
}

function Test-ProtectionAndReport {
    # $true = naruszenie (pętla ma się zatrzymać). Niczego nie cofa.
    param($Before, [string]$QueueRelPath, [string]$Stage)
    $after = Get-GitSnapshot
    $violations = Test-ProtectionViolation -Before $Before -After $after -QueueRelPath $QueueRelPath
    if ($violations.Count -eq 0) { return $false }
    Write-Host "[STOP] Naruszenie ochrony repozytorium (etap: $Stage):" -ForegroundColor Red
    $violations | ForEach-Object { Write-Host "  $_" -ForegroundColor Red }
    Write-Host "  Skrypt niczego nie cofa - sprawdz 'git status' / 'git diff' recznie." -ForegroundColor Yellow
    return $true
}

function Invoke-ExecutionMode {
    # Zwraca { Executed; Stopped; Reason }. Stopped=$true oznacza zatrzymanie po
    # niepowodzeniu (-> kod wyjścia 2); brak gotowych zadań NIE jest niepowodzeniem.
    Assert-RepoRoot
    $queueRel = Get-QueueRelativePath
    $executed = 0
    $stopReason = ""
    Push-Location -LiteralPath $Script:RepoRoot
    try {
        for ($n = 0; $n -lt $MaxTasks; $n++) {
            $tasks = Parse-TaskQueue -Raw (Read-QueueFile -Path $QueuePath)
            $pick = Select-NextTask -Tasks $tasks
            if ($pick -eq $null) {
                Write-Host ""
                Write-Host "[STOP] Brak zadan TODO gotowych do autonomicznego wykonania." -ForegroundColor Yellow
                break
            }
            $task = $pick.Task
            Write-Host ""
            Write-Host ("[WYKONANIE] " + $task.Id + " — " + $task.Title) -ForegroundColor Green

            # Migawka bazowa per zadanie: zmiany z poprzednich (zaakceptowanych) zadań
            # stają się nowym punktem odniesienia.
            $before = Get-GitSnapshot

            $prompt = New-TaskPrompt -Task $task
            $r = Invoke-AgentTask -Prompt $prompt -TimeoutSeconds $TaskTimeoutSeconds

            if (-not (Test-AgentResultOk -ExitCode $r.ExitCode -Subtype $r.Subtype -IsError $r.IsError -SessionId $r.SessionId)) {
                Write-Host "[NIEPOWODZENIE] claude: exit=$($r.ExitCode) subtype=$($r.Subtype) is_error=$($r.IsError)" -ForegroundColor Red
                Write-Host ($r.NonJson -join "`n")
                $stopReason = "agent: exit=$($r.ExitCode) subtype=$($r.Subtype)"
                # Agent mógł zdążyć coś zmienić - pokaż naruszenia, jeśli są.
                Test-ProtectionAndReport -Before $before -QueueRelPath $queueRel -Stage "po-nieudanym-agencie" | Out-Null
                break
            }
            Write-Host "[AGENT] koniec sesji $($r.SessionId) subtype=$($r.Subtype)"

            if (Test-ProtectionAndReport -Before $before -QueueRelPath $queueRel -Stage "po-agencie") {
                $stopReason = "naruszenie ochrony po agencie"
                break
            }

            # Id sesji agenta jest przekazywane do poprawek (claude -p --resume).
            $state = @{ SessionId = [string]$r.SessionId }

            $tc = Invoke-NpmGateStage -GateName "typecheck" -Task $task -State $state
            if (-not $tc.Ok) {
                Write-Host "[STOP] Bramka typecheck nie przechodzi (poprawek: $($tc.Fixes), powod: $($tc.Reason))." -ForegroundColor Red
                $stopReason = "bramka typecheck: $($tc.Reason)"
                Test-ProtectionAndReport -Before $before -QueueRelPath $queueRel -Stage "po-typecheck" | Out-Null
                break
            }
            if (Test-ProtectionAndReport -Before $before -QueueRelPath $queueRel -Stage "po-typecheck") {
                $stopReason = "naruszenie ochrony po typecheck"
                break
            }

            $bd = Invoke-NpmGateStage -GateName "build" -Task $task -State $state
            if (-not $bd.Ok) {
                Write-Host "[STOP] Bramka build nie przechodzi (poprawek: $($bd.Fixes), powod: $($bd.Reason))." -ForegroundColor Red
                $stopReason = "bramka build: $($bd.Reason)"
                Test-ProtectionAndReport -Before $before -QueueRelPath $queueRel -Stage "po-build" | Out-Null
                break
            }
            if (Test-ProtectionAndReport -Before $before -QueueRelPath $queueRel -Stage "po-build") {
                $stopReason = "naruszenie ochrony po build"
                break
            }

            $tasks = Parse-TaskQueue -Raw (Read-QueueFile -Path $QueuePath)
            $updated = $null
            foreach ($t in $tasks) { if ($t.Id -eq $task.Id) { $updated = $t; break } }
            if ($updated -eq $null) {
                Write-Host "[STOP] Zadanie $($task.Id) zniknelo z kolejki." -ForegroundColor Red
                $stopReason = "zadanie $($task.Id) zniknelo z kolejki"
                break
            }
            if ($updated.Status -eq "BLOCKED") {
                Write-Host "[STOP] Zadanie $($task.Id) oznaczone BLOCKED przez agenta - wymaga decyzji uzytkownika." -ForegroundColor Red
                $stopReason = "zadanie $($task.Id) BLOCKED"
                break
            }
            if ($updated.Status -ne "DONE") {
                Write-Host "[STOP] Zadanie $($task.Id) nie zostalo oznaczone DONE (status: $($updated.Status))." -ForegroundColor Red
                $stopReason = "zadanie $($task.Id) ma status $($updated.Status)"
                break
            }

            Write-Host ("[OK] Zadanie " + $task.Id + " ukonczone (status " + $updated.Status + ").") -ForegroundColor Green
            $executed++
        }
    }
    finally {
        Pop-Location
    }
    Write-Host ""
    Write-Host ("[RAPORT] Wykonane zadania w tym uruchomieniu: " + $executed) -ForegroundColor Cyan
    if ($stopReason) {
        Write-Host ("[RAPORT] Pętla zatrzymana po niepowodzeniu: " + $stopReason) -ForegroundColor Red
    }
    return [pscustomobject]@{ Executed = $executed; Stopped = [bool]$stopReason; Reason = $stopReason }
}

# =====================================================================
# Tryb DryRun
# =====================================================================

function Show-DryRun {
    $tasks = Parse-TaskQueue -Raw (Read-QueueFile -Path $QueuePath)

    $counts = @{}
    foreach ($s in $KnownStatuses) { $counts[$s] = 0 }
    $unknown = 0
    foreach ($t in $tasks) {
        if ($KnownStatuses -contains $t.Status) { $counts[$t.Status]++ }
        else { $unknown++ }
    }

    Write-Host "ABE LOOP — TRYB DRY-RUN (bez wykonywania)" -ForegroundColor Cyan
    Write-Host ("Kolejka: " + $QueuePath)
    Write-Host ("Zadania w kolejce: " + $tasks.Count)
    Write-Host ("  TODO: " + $counts["TODO"] + " | IN_PROGRESS: " + $counts["IN_PROGRESS"] + " | BLOCKED: " + $counts["BLOCKED"] + " | WAITING-DECISION: " + $counts["WAITING-DECISION"] + " | WAITING-MA3: " + $counts["WAITING-MA3"] + " | DONE: " + $counts["DONE"] + " | NIEZNANE: " + $unknown)
    Write-Host "================================================================"

    if ($TaskFilter) {
        $target = $null
        foreach ($t in $tasks) { if ($t.Id -eq $TaskFilter) { $target = $t; break } }
        if ($target -eq $null) {
            Write-Host ("Zadanie " + $TaskFilter + " nie znalezione w kolejce.") -ForegroundColor Yellow
            $Script:LoopExitCode = 1
            return
        }
        $reasons = Get-TaskBlockingReasons -Task $target -AllTasks $tasks
        Write-Host ("Zadanie: " + $target.Id + " — " + $target.Title)
        Write-Host ("Status: " + $target.Status + " | Bramka: " + $target.Bramka)
        if ($reasons.Count -eq 0) {
            Write-Host "[WYBIERALNE AUTONOMICZNIE]" -ForegroundColor Green
            Write-Host ""
            Write-Host "[PROMPT (do wykonawcy w trybie exec)]"
            Write-Host (New-TaskPrompt -Task $target)
            Write-Host ""
            Write-Host "[PLAN KONTROLI]"
            Write-Host (New-ControlPlan -Task $target)
        }
        else {
            Write-Host "[ZABLOKOWANE]" -ForegroundColor Red
            $reasons | ForEach-Object { Write-Host ("  - " + $_) }
        }
        return
    }

    $pick = Select-NextTask -Tasks $tasks
    if ($pick -ne $null) {
        $task = $pick.Task
        Write-Host (">> WYBRANE ZADANIE: " + $task.Id + " — " + $task.Title) -ForegroundColor Green
        Write-Host ("   Status: " + $task.Status + " | Bramka: " + $task.Bramka)
        if ($task.Deps.Count -gt 0) { Write-Host ("   Zależności: " + ($task.Deps -join ", ")) }
        Write-Host ""
        Write-Host "[PROMPT (do wykonawcy w trybie exec)]"
        Write-Host (New-TaskPrompt -Task $task)
        Write-Host ""
        Write-Host "[PLAN KONTROLI]"
        Write-Host (New-ControlPlan -Task $task)
        Write-Host ""
        Write-Host "[ZADANIA ZABLOKOWANE / CZEKAJĄCE]"
        foreach ($t in $tasks) {
            $reasons = Get-TaskBlockingReasons -Task $t -AllTasks $tasks
            if ($reasons.Count -eq 0) { continue }
            if ($t.Id -eq $task.Id) { continue }
            Write-Host ("  " + $t.Id + " (" + $t.Status + "): " + ($reasons -join "; "))
        }
        Write-Host ""
        Write-Host "[ZATRZYMANIE] Brak dalszych zadan TODO gotowych do wykonania w tym uruchomieniu (limit: $MaxTasks)." -ForegroundColor Yellow
        return
    }

    Write-Host "[STOP] Brak zadan TODO gotowych do autonomicznego wykonania." -ForegroundColor Yellow
    Write-Host ""
    Write-Host "[ZADANIA ZABLOKOWANE / CZEKAJĄCE]"
    foreach ($t in $tasks) {
        $reasons = Get-TaskBlockingReasons -Task $t -AllTasks $tasks
        if ($reasons.Count -eq 0) { continue }
        Write-Host ("  " + $t.Id + " (" + $t.Status + "): " + ($reasons -join "; "))
    }
}

# =====================================================================
# SelfTest (bezpieczne kontrole na danych przykładowych)
# =====================================================================

function Assert-True {
    param([bool]$Condition, [string]$Name, [string]$Detail)
    if ($Condition) {
        Write-Host ("  [PASS] " + $Name) -ForegroundColor Green
        return $true
    }
    Write-Host ("  [FAIL] " + $Name + " :: " + $Detail) -ForegroundColor Red
    return $false
}

function New-SelfTestScenario {
    # Izolowane repo Git w katalogu tymczasowym + atrapy claude/npm (pliki .cmd).
    # Nic poza $Dir nie jest dotykane; prawdziwy agent ani npm nie są uruchamiane.
    # $MainAction/$FixAction: linie .cmd wykonywane przez atrapę agenta (cwd = repo)
    # przy pierwszym wywołaniu / przy kolejnych (poprawki).
    param([string]$Dir, [string[]]$MainAction = @(), [string[]]$FixAction = @(), [bool]$TypecheckFails = $false, [bool]$PreDirty = $false)
    $enc = New-Object Text.UTF8Encoding $false
    $repo = Join-Path $Dir "repo"
    New-Item -ItemType Directory -Path (Join-Path $repo "docs") -Force | Out-Null
    New-Item -ItemType Directory -Path (Join-Path $repo "src") -Force | Out-Null
    [IO.File]::WriteAllText((Join-Path $repo "package.json"), "{}", $enc)
    [IO.File]::WriteAllText((Join-Path $repo ".gitignore"), "dist/`n", $enc)
    [IO.File]::WriteAllText((Join-Path $repo "copilot-instructions.md"), "rules`n", $enc)
    [IO.File]::WriteAllText((Join-Path $repo "user.txt"), "base`n", $enc)
    [IO.File]::WriteAllText((Join-Path $repo "src\code.ts"), "a`n", $enc)
    $queue = @(
        "### ABE-T01 — Fake",
        "- **Status:** TODO",
        "- **Cel:** cel testowy.",
        "- **Zakres:** src/code.ts",
        "- **Kryteria akceptacji:** brak.",
        "- **Kontrole:** typecheck; build.",
        "- **Bramka:** brak.",
        "- **Zależności:** brak."
    )
    [IO.File]::WriteAllLines((Join-Path $repo "docs\TASKS.md"), $queue, $enc)
    $gitId = @("-c", "user.name=selftest", "-c", "user.email=selftest@example.invalid", "-c", "commit.gpgsign=false")
    $null = Invoke-GateCommand -FilePath "git" -Arguments @("init", "-q") -WorkingDirectory $repo
    $null = Invoke-GateCommand -FilePath "git" -Arguments ($gitId + @("add", "-A")) -WorkingDirectory $repo
    $null = Invoke-GateCommand -FilePath "git" -Arguments ($gitId + @("commit", "-q", "-m", "init")) -WorkingDirectory $repo
    if ($PreDirty) { [IO.File]::AppendAllText((Join-Path $repo "user.txt"), "user-edit`n", $enc) }

    $agent = @(
        '@echo off',
        'echo %*>> "%~dp0calls.log"',
        'if exist "%~dp0first.done" goto fix',
        'echo x> "%~dp0first.done"',
        'if exist "%~dp0action-main.cmd" call "%~dp0action-main.cmd"',
        'goto out',
        ':fix',
        'if exist "%~dp0action-fix.cmd" call "%~dp0action-fix.cmd"',
        ':out',
        'echo {"type":"result","subtype":"success","is_error":false,"session_id":"ses_main","result":"ok"}',
        'exit /b 0'
    )
    $npm = @(
        '@echo off',
        'echo %1 %2 CWD=%CD%>> "%~dp0npm.log"',
        'if "%2"=="typecheck" if exist "%~dp0tc-fail.flag" goto fail',
        'exit /b 0',
        ':fail',
        'echo TS_FAKE_ERROR 1>&2',
        'exit /b 1'
    )
    [IO.File]::WriteAllLines((Join-Path $Dir "fake-claude.cmd"), $agent, $enc)
    [IO.File]::WriteAllLines((Join-Path $Dir "fake-npm.cmd"), $npm, $enc)
    $mainLines = @('@echo off') + $MainAction
    $fixLines = @('@echo off') + $FixAction
    [IO.File]::WriteAllLines((Join-Path $Dir "action-main.cmd"), $mainLines, $enc)
    [IO.File]::WriteAllLines((Join-Path $Dir "action-fix.cmd"), $fixLines, $enc)
    if ($TypecheckFails) { [IO.File]::WriteAllText((Join-Path $Dir "tc-fail.flag"), "x", $enc) }
    return [pscustomobject]@{ Dir = $Dir; Repo = $repo; Queue = (Join-Path $repo "docs\TASKS.md"); Agent = (Join-Path $Dir "fake-claude.cmd"); Npm = (Join-Path $Dir "fake-npm.cmd") }
}

function Invoke-ScenarioExecution {
    # Uruchamia prawdziwą funkcję Invoke-ExecutionMode, ale WYŁĄCZNIE na repo tymczasowym
    # i z atrapami. Przed uruchomieniem sprawdza, że żaden cel nie wskazuje na prawdziwe repo.
    param($Scenario, [int]$FixAttempts = 2, [string]$SafeRoot)
    foreach ($p in @($Scenario.Repo, $Scenario.Queue, $Scenario.Agent, $Scenario.Npm)) {
        if (-not $p.StartsWith($SafeRoot, [StringComparison]::OrdinalIgnoreCase)) {
            throw "SelfTest: cel '$p' poza katalogiem tymczasowym - przerwano"
        }
    }
    $saved = @{ Repo = $Script:RepoRoot; Queue = $Script:QueuePath; Exe = $Script:AgentExecutable; Npm = $Script:NpmExecutable; Fix = $Script:MaxFixAttempts; Tasks = $Script:MaxTasks }
    try {
        $Script:RepoRoot = $Scenario.Repo
        $Script:QueuePath = $Scenario.Queue
        $Script:AgentExecutable = $Scenario.Agent
        $Script:NpmExecutable = $Scenario.Npm
        $Script:MaxFixAttempts = $FixAttempts
        $Script:MaxTasks = 1
        return (@(Invoke-ExecutionMode) | Select-Object -Last 1)
    }
    finally {
        $Script:RepoRoot = $saved.Repo
        $Script:QueuePath = $saved.Queue
        $Script:AgentExecutable = $saved.Exe
        $Script:NpmExecutable = $saved.Npm
        $Script:MaxFixAttempts = $saved.Fix
        $Script:MaxTasks = $saved.Tasks
    }
}

function New-FakeSnapshot {
    param([string]$Head = "H1", [string]$Branch = "main", [object[]]$Entries = @())
    $h = @{}
    foreach ($e in $Entries) {
        $h[([string]$e.Path).ToLowerInvariant()] = [pscustomobject]@{ Path = $e.Path; X = $e.X; Y = $e.Y; Hash = $e.Hash }
    }
    return [pscustomobject]@{ Head = $Head; Branch = $Branch; Entries = $h }
}

function Invoke-SelfTest {
    $allOk = $true

    Write-Host "ABE LOOP — SELF TEST" -ForegroundColor Cyan

    Write-Host "1) Parsowanie kolejki (format docs/TASKS.md)"
    $sample = @"
### ABE-T01 — Test parse
- **Status:** TODO
- **Cel:** cel testowy.
- **Zakres:** plik X.
- **Kryteria akceptacji:**
  - kryterium 1;
  - kryterium 2.
- **Kontrole:** typecheck; build.
- **Bramka:** brak — zadanie autonomiczne. Test MA3: zalecany, nie wymagany.
- **Zależności:** brak.

### ABE-T99 — Test zależności
- **Status:** WAITING-MA3
- **Cel:** inny.
- **Bramka:** test MA3 (za zgodą użytkownika).
- **Zależności:** ABE-T01.
"@
    $parsed = Parse-TaskQueue -Raw $sample
    $allOk = $allOk -and (Assert-True ($parsed.Count -eq 2) "parsowanie: 2 zadania" ("count=" + $parsed.Count))
    $t01 = $parsed[0]
    $t99 = $parsed[1]
    $allOk = $allOk -and (Assert-True ($t01.Id -eq "ABE-T01" -and $t01.Title -eq "Test parse") "parsowanie: ID/tytuł" $t01.Title)
    $allOk = $allOk -and (Assert-True ($t01.Kryteria -match "kryterium 2") "parsowanie: pole wielolinijkowe" $t01.Kryteria)
    $allOk = $allOk -and (Assert-True ($t01.Deps.Count -eq 0) "parsowanie: brak zależności" ($t01.Deps -join ","))
    $allOk = $allOk -and (Assert-True ($t99.Deps.Count -eq 1 -and $t99.Deps[0] -eq "ABE-T01") "parsowanie: zależność" ($t99.Deps -join ","))

    Write-Host "2) Bramki (blokowanie wykonania)"
    $g1 = Get-GateBlockingReasons -Gate "brak — zadanie autonomiczne. Test MA3: zalecany, nie wymagany."
    $allOk = $allOk -and (Assert-True ($g1.Count -eq 0) "bramka autonomiczna nie blokuje" ($g1 -join ";"))
    $g2 = Get-GateBlockingReasons -Gate "decyzja użytkownika."
    $allOk = $allOk -and (Assert-True ($g2.Count -ge 1 -and ($g2 -match "decyzja")) "bramka decyzja blokuje" ($g2 -join ";"))
    $g3 = Get-GateBlockingReasons -Gate "test MA3 (za zgodą użytkownika)."
    $allOk = $allOk -and (Assert-True ($g3.Count -ge 1 -and ($g3 -match "MA3")) "bramka MA3 blokuje" ($g3 -join ";"))
    $g4 = Get-GateBlockingReasons -Gate "człowiek + konsola MA3."
    $allOk = $allOk -and (Assert-True ($g4.Count -ge 1) "bramka konsola blokuje" ($g4 -join ";"))
    $g5 = Get-GateBlockingReasons -Gate "decyzja użytkownika (wybór narzędzia + zgoda na instalację zależności)."
    $allOk = $allOk -and (Assert-True ($g5.Count -ge 1 -and ($g5 -match "decyzja")) "bramka decyzja+instalacja blokuje" ($g5 -join ";"))

    Write-Host "3) Wybór zadania (statusy, zależności)"
    $reasonsTodo = Get-TaskBlockingReasons -Task $t01 -AllTasks $parsed
    $allOk = $allOk -and (Assert-True ($reasonsTodo.Count -eq 0) "TODO autonomiczny wybieralny" ($reasonsTodo -join ";"))
    $reasonsWaiting = Get-TaskBlockingReasons -Task $t99 -AllTasks $parsed
    $allOk = $allOk -and (Assert-True ($reasonsWaiting.Count -ge 1) "WAITING-MA3 blokowany" ($reasonsWaiting -join ";"))
    $fake = [pscustomobject]@{ Id = "ABE-T98"; Title = "x"; Status = "TODO"; Cel = ""; Zakres = ""; Kryteria = ""; Kontrole = ""; Bramka = "brak."; Deps = @("ABE-T77") }
    $reasonsFake = Get-TaskBlockingReasons -Task $fake -AllTasks $parsed
    $allOk = $allOk -and (Assert-True ($reasonsFake.Count -ge 1 -and ($reasonsFake -match "ABE-T77")) "nieznana zależność blokuje" ($reasonsFake -join ";"))
    $badStatus = [pscustomobject]@{ Id = "ABE-T97"; Title = "x"; Status = "NIEPOPRAWNY"; Cel = ""; Zakres = ""; Kryteria = ""; Kontrole = ""; Bramka = "brak."; Deps = @() }
    $reasonsBad = Get-TaskBlockingReasons -Task $badStatus -AllTasks $parsed
    $allOk = $allOk -and (Assert-True ($reasonsBad.Count -ge 1 -and ($reasonsBad -match "nierozpoznany")) "nieznany status blokuje" ($reasonsBad -join ";"))

    Write-Host "4) Odczyt wyniku JSON claude -p (defensywny)"
    $jsonOut = @(
        '{"type":"result","subtype":"success","is_error":false,"session_id":"ses_test","result":"JSON-OK"}',
        "wiersz nie-JSON (log do stderr)"
    )
    $pr = ConvertFrom-ClaudeJsonResult -Lines $jsonOut
    $allOk = $allOk -and (Assert-True ($pr.SessionId -eq "ses_test") "JSON: session_id" $pr.SessionId)
    $allOk = $allOk -and (Assert-True ($pr.Subtype -eq "success" -and -not $pr.IsError) "JSON: subtype/is_error" ($pr.Subtype + " " + $pr.IsError))
    $allOk = $allOk -and (Assert-True ($pr.LastText -eq "JSON-OK") "JSON: wynik tekstowy" $pr.LastText)
    $allOk = $allOk -and (Assert-True ($pr.NonJson.Count -eq 1) "JSON: tolerancja wierszy nie-JSON" ($pr.NonJson.Count.ToString()))

    $minimal = @('{"type":"result","subtype":"error_max_turns","is_error":true}')
    $pr2 = ConvertFrom-ClaudeJsonResult -Lines $minimal
    $allOk = $allOk -and (Assert-True ($pr2.SessionId -eq "" -and $pr2.Subtype -eq "error_max_turns" -and $pr2.IsError) "JSON: brak session_id nie psuje parsowania" ("session=" + $pr2.SessionId + " subtype=" + $pr2.Subtype))

    Write-Host "5) Nieprawidłowy format kolejki"
    $badRaw = "Tylko tekst bez nagłówków zadania."
    $fmtOk = $false
    try { Parse-TaskQueue -Raw $badRaw | Out-Null } catch { $fmtOk = $true }
    $allOk = $allOk -and (Assert-True $fmtOk "brak nagłówków -> błąd formatu" "")

    # Sekcje 6-8: testy regresyjne L1-L3. Nie używają `$allOk -and (Assert-True ...)`,
    # bo skrót logiczny pomijałby (i ukrywał) kolejne kontrole po pierwszej porażce.
    $tmp = Join-Path ([IO.Path]::GetTempPath()) ("abe-loop-selftest-" + [guid]::NewGuid().ToString("N"))
    New-Item -ItemType Directory -Path $tmp | Out-Null
    $savedExe = $Script:AgentExecutable
    try {
        Write-Host ("6) L1: job widzi katalog repozytorium (PowerShell " + $PSVersionTable.PSVersion + ")")
        $fake = Join-Path $tmp "fake-claude.cmd"
        $fakeArgs = Join-Path $tmp "fake-args.txt"
        $fakeBody = @(
            '@echo off',
            'echo %*> "%~dp0fake-args.txt"',
            'echo {"type":"result","subtype":"success","is_error":false,"session_id":"ses_fake","result":"OK"}',
            'exit /b 0'
        )
        [IO.File]::WriteAllLines($fake, $fakeBody, (New-Object Text.UTF8Encoding $false))
        $Script:AgentExecutable = $fake
        $jr = Invoke-AgentTask -Prompt "PROMPT_OK" -TimeoutSeconds 60
        $expectedRoot = (Resolve-Path -LiteralPath $Script:RepoRoot).ProviderPath
        $ok = Assert-True ($jr.Cwd -eq $expectedRoot) "job: katalog roboczy = repozytorium" ("cwd='" + $jr.Cwd + "' oczekiwano='" + $expectedRoot + "'")
        $allOk = $allOk -and $ok
        $ok = Assert-True ($jr.ExitCode -eq 0 -and $jr.SessionId -eq "ses_fake" -and $jr.Subtype -eq "success") "job: atrapa agenta uruchomiona (exit 0, session_id, subtype)" ("exit=" + $jr.ExitCode + " session=" + $jr.SessionId + " subtype=" + $jr.Subtype)
        $allOk = $allOk -and $ok
        $argsNow = if (Test-Path -LiteralPath $fakeArgs) { [IO.File]::ReadAllText($fakeArgs) } else { "" }
        $ok = Assert-True ($argsNow -match "-p" -and $argsNow -match "--output-format json" -and $argsNow -match "PROMPT_OK" -and $argsNow -notmatch "--resume") "job: bez sesji brak --resume, jest -p i --output-format json" $argsNow
        $allOk = $allOk -and $ok
        $null = Invoke-AgentTask -Prompt "PROMPT_OK" -TimeoutSeconds 60 -SessionId "ses_prev"
        $argsNow2 = if (Test-Path -LiteralPath $fakeArgs) { [IO.File]::ReadAllText($fakeArgs) } else { "" }
        $ok = Assert-True ($argsNow2 -match "--resume ses_prev") "job: z sesją przekazuje --resume <id>" $argsNow2
        $allOk = $allOk -and $ok
        $badDir = Join-Path $tmp "nie-istnieje"
        $jr3 = Invoke-AgentTask -Prompt "x" -TimeoutSeconds 60 -WorkingDirectory $badDir
        $ok = Assert-True ($jr3.ExitCode -ne 0 -and $jr3.Cwd -eq "") "job: nieistniejący katalog -> błąd, agent nie startuje" ("exit=" + $jr3.ExitCode)
        $allOk = $allOk -and $ok

        Write-Host "7) L2: bramka z błędem i stderr nie rzuca wyjątku (EAP=Stop)"
        $failGate = Join-Path $tmp "gate-fail.cmd"
        [IO.File]::WriteAllLines($failGate, @('@echo off', 'echo STDOUT_MARK', 'echo STDERR_MARK 1>&2', 'exit /b 3'), (New-Object Text.UTF8Encoding $false))
        $threw = $false
        $gr = $null
        $prevEap = $ErrorActionPreference
        $ErrorActionPreference = "Stop"
        try { $gr = Invoke-GateCommand -FilePath $failGate } catch { $threw = $true }
        finally { $ErrorActionPreference = $prevEap }
        $ok = Assert-True (-not $threw) "bramka: brak wyjątku mimo stderr i exit != 0" ""
        $allOk = $allOk -and $ok
        $ok = Assert-True ($gr -ne $null -and $gr.ExitCode -eq 3) "bramka: zachowany kod wyjścia (3)" ("exit=" + $gr.ExitCode)
        $allOk = $allOk -and $ok
        $ok = Assert-True ($gr -ne $null -and $gr.Output -match "STDOUT_MARK" -and $gr.Output -match "STDERR_MARK") "bramka: output zawiera stdout i stderr" ([string]$gr.Output)
        $allOk = $allOk -and $ok
        $okGate = Join-Path $tmp "gate-ok.cmd"
        [IO.File]::WriteAllLines($okGate, @('@echo off', 'echo warn 1>&2', 'exit /b 0'), (New-Object Text.UTF8Encoding $false))
        $okr = Invoke-GateCommand -FilePath $okGate
        $ok = Assert-True ($okr.ExitCode -eq 0) "bramka: stderr przy exit 0 nie jest porażką" ("exit=" + $okr.ExitCode)
        $allOk = $allOk -and $ok
        $missing = Invoke-GateCommand -FilePath (Join-Path $tmp "brak.cmd")
        $ok = Assert-True ($missing.ExitCode -ne 0 -and $missing.Output -match "nie mozna uruchomic") "bramka: brak pliku -> kod != 0, bez wyjątku" ("exit=" + $missing.ExitCode)
        $allOk = $allOk -and $ok

        Write-Host "8) L2+L3: retry wykonuje się, a prompt poprawki zawiera realny błąd"
        $flag = Join-Path $tmp "ok.flag"
        $flagGate = Join-Path $tmp "gate-flag.cmd"
        [IO.File]::WriteAllLines($flagGate, @('@echo off', 'if exist "%~dp0ok.flag" exit /b 0', 'echo REAL_ERR_TS2322 1>&2', 'exit /b 1'), (New-Object Text.UTF8Encoding $false))
        $fixState = @{ Calls = 0; Prompt = "" }
        $gateBlock = { Invoke-GateCommand -FilePath $flagGate }
        $fixBlock = {
            param($out)
            $fixState.Calls++
            $fixState.Prompt = New-FixPrompt -GateName "typecheck" -Output $out -Task $null -ContinuesSession $true
            [IO.File]::WriteAllText($flag, "ok")
            return $true
        }
        $threw = $false
        $rr = $null
        $prevEap = $ErrorActionPreference
        $ErrorActionPreference = "Stop"
        try { $rr = Invoke-GateWithRetry -Gate $gateBlock -Fix $fixBlock -MaxFix 2 } catch { $threw = $true }
        finally { $ErrorActionPreference = $prevEap }
        $ok = Assert-True (-not $threw) "retry: pętla nie przerwana wyjątkiem" ""
        $allOk = $allOk -and $ok
        $ok = Assert-True ($rr -ne $null -and $rr.Ok -and $rr.Fixes -eq 1 -and $rr.Runs -eq 2 -and $fixState.Calls -eq 1) "retry: 1 poprawka, bramka zaliczona w 2. biegu" ("ok=" + $rr.Ok + " fixes=" + $rr.Fixes + " runs=" + $rr.Runs)
        $allOk = $allOk -and $ok
        $ok = Assert-True ($fixState.Prompt -match "REAL_ERR_TS2322" -and $fixState.Prompt -notmatch "powyzej") "prompt poprawki zawiera realny komunikat błędu" $fixState.Prompt
        $allOk = $allOk -and $ok

        $always = { [pscustomobject]@{ ExitCode = 1; Output = "ZAWSZE_BLAD" } }
        $cnt = @{ Calls = 0 }
        $fixCount = { param($out) $cnt.Calls++; return $true }
        $ex = Invoke-GateWithRetry -Gate $always -Fix $fixCount -MaxFix 2
        $ok = Assert-True (-not $ex.Ok -and $ex.Fixes -eq 2 -and $ex.Runs -eq 3 -and $cnt.Calls -eq 2 -and $ex.Reason -eq "limit-poprawek") "retry: limit poprawek respektowany (2 poprawki, 3 biegi)" ("fixes=" + $ex.Fixes + " runs=" + $ex.Runs)
        $allOk = $allOk -and $ok
        $failFix = { param($out) return $false }
        $ff = Invoke-GateWithRetry -Gate $always -Fix $failFix -MaxFix 2
        $ok = Assert-True (-not $ff.Ok -and $ff.Reason -eq "poprawka-nieudana" -and $ff.Runs -eq 1) "retry: nieudana poprawka zatrzymuje pętlę" ("reason=" + $ff.Reason)
        $allOk = $allOk -and $ok

        $fakeTask = [pscustomobject]@{ Id = "ABE-T00"; Title = "Tytul testowy"; Cel = "cel"; Zakres = "zakres" }
        $pNew = New-FixPrompt -GateName "build" -Output "BUILD_ERR" -Task $fakeTask -ContinuesSession $false
        $ok = Assert-True ($pNew -match "NOWA sesja" -and $pNew -match "ABE-T00" -and $pNew -match "BUILD_ERR") "prompt nowej sesji: kontekst zadania + błąd, bez udawania kontynuacji" ""
        $allOk = $allOk -and $ok
        $pCont = New-FixPrompt -GateName "build" -Output "BUILD_ERR" -Task $fakeTask -ContinuesSession $true
        $ok = Assert-True ($pCont -notmatch "NOWA sesja" -and $pCont -match "BUILD_ERR") "prompt kontynuacji: bez bloku nowej sesji" ""
        $allOk = $allOk -and $ok

        Write-Host "9) L9: ocena wyniku agenta (kod wyjścia 0 nie wystarcza)"
        $cases = @(
            @{ N = "exit0 + success + session_id = OK"; Code = 0; Sub = "success"; Err = $false; Sid = "s1"; Expect = $true },
            @{ N = "exit0 bez session_id = porażka"; Code = 0; Sub = "success"; Err = $false; Sid = ""; Expect = $false },
            @{ N = "exit!=0 = porażka"; Code = 1; Sub = "success"; Err = $false; Sid = "s1"; Expect = $false },
            @{ N = "is_error=true = porażka"; Code = 0; Sub = "success"; Err = $true; Sid = "s1"; Expect = $false },
            @{ N = "subtype=error_max_turns = porażka"; Code = 0; Sub = "error_max_turns"; Err = $false; Sid = "s1"; Expect = $false },
            @{ N = "brak subtype = porażka"; Code = 0; Sub = ""; Err = $false; Sid = "s1"; Expect = $false }
        )
        foreach ($c in $cases) {
            $got = Test-AgentResultOk -ExitCode $c.Code -Subtype $c.Sub -IsError $c.Err -SessionId $c.Sid
            $ok = Assert-True ($got -eq $c.Expect) ("wynik agenta: " + $c.N) ("got=" + $got)
            $allOk = $allOk -and $ok
        }
        $pe = ConvertFrom-ClaudeJsonResult -Lines @('{"type":"result","subtype":"success","is_error":true,"session_id":"s","result":"x"}')
        $ok = Assert-True ($pe.IsError -eq $true) "JSON: is_error=true wykryte" ""
        $allOk = $allOk -and $ok

        Write-Host "10) L9: timeout agenta zabija drzewo procesów (brak sieroty zmieniającej repo)"
        $slow = Join-Path $tmp "slow-agent.cmd"
        $lateFlag = Join-Path $tmp "late.flag"
        [IO.File]::WriteAllLines($slow, @('@echo off', 'ping -n 9 127.0.0.1 >nul', 'echo late> "%~dp0late.flag"', 'exit /b 0'), (New-Object Text.UTF8Encoding $false))
        $Script:AgentExecutable = $slow
        $sw = [Diagnostics.Stopwatch]::StartNew()
        $to = Invoke-AgentTask -Prompt "x" -TimeoutSeconds 4
        $sw.Stop()
        $ok = Assert-True ($to.ExitCode -ne 0 -and $to.Subtype -eq "timeout" -and -not (Test-AgentResultOk -ExitCode $to.ExitCode -Subtype $to.Subtype -IsError $to.IsError -SessionId $to.SessionId)) "timeout: wynik = porażka (subtype=timeout)" ("exit=" + $to.ExitCode + " subtype=" + $to.Subtype)
        $allOk = $allOk -and $ok
        Start-Sleep -Seconds 8
        $ok = Assert-True (-not (Test-Path -LiteralPath $lateFlag)) "timeout: proces agenta nie dokończył pracy po zabiciu" ""
        $allOk = $allOk -and $ok
        $Script:AgentExecutable = $savedExe

        Write-Host "11) L9: wieloliniowy prompt dociera do agenta w całości (shim .cmd)"
        $echoCmd = Join-Path $tmp "echo-agent.cmd"
        $argsFile = Join-Path $tmp "args.txt"
        [IO.File]::WriteAllLines($echoCmd, @('@echo off', 'echo %*> "%~dp0args.txt"', 'echo {"type":"result","subtype":"success","is_error":false,"session_id":"s","result":"ok"}', 'exit /b 0'), (New-Object Text.UTF8Encoding $false))
        $Script:AgentExecutable = $echoCmd
        $mr = Invoke-AgentTask -Prompt ("LINIA_PIERWSZA`r`nLINIA_DRUGA_MARK") -TimeoutSeconds 60
        $Script:AgentExecutable = $savedExe
        $received = if (Test-Path -LiteralPath $argsFile) { [IO.File]::ReadAllText($argsFile) } else { "" }
        $ok = Assert-True ($received -match "LINIA_PIERWSZA" -and $received -match "LINIA_DRUGA_MARK") "prompt: druga linia nie jest obcinana przez shim .cmd" ("odebrano: [" + $received.Trim() + "] exit=" + $mr.ExitCode)
        $allOk = $allOk -and $ok

        Write-Host "12) L4-L7: reguły ochrony na migawkach (bez Git)"
        function E([string]$p, [string]$x, [string]$y, [string]$h) { [pscustomobject]@{ Path = $p; X = $x; Y = $y; Hash = $h } }
        $base = New-FakeSnapshot -Entries @((E ".gitignore" " " "M" "H_A"), (E "src/user.ts" " " "M" "H_U"))
        $same = New-FakeSnapshot -Entries @((E ".gitignore" " " "M" "H_A"), (E "src/user.ts" " " "M" "H_U"))
        $v = Test-ProtectionViolation -Before $base -After $same -QueueRelPath "docs/TASKS.md"
        $ok = Assert-True ($v.Count -eq 0) "ochrona: brak zmian = brak naruszeń" ($v -join " | ")
        $allOk = $allOk -and $ok
        $v = Test-ProtectionViolation -Before $base -After (New-FakeSnapshot -Entries @((E ".gitignore" " " "M" "H_B"), (E "src/user.ts" " " "M" "H_U"))) -QueueRelPath "docs/TASKS.md"
        $ok = Assert-True ($v.Count -ge 1 -and ($v -match "gitignore")) "ochrona: dalsza zmiana już zmodyfikowanego .gitignore (ten sam wiersz statusu)" ($v -join " | ")
        $allOk = $allOk -and $ok
        $v = Test-ProtectionViolation -Before $base -After (New-FakeSnapshot -Entries @((E ".gitignore" " " "M" "H_A"), (E "src/user.ts" " " "M" "H_X"))) -QueueRelPath "docs/TASKS.md"
        $ok = Assert-True ($v.Count -ge 1 -and ($v -match "user.ts")) "ochrona: zmiana niechronionego pliku z zmianami użytkownika" ($v -join " | ")
        $allOk = $allOk -and $ok
        $v = Test-ProtectionViolation -Before (New-FakeSnapshot -Entries @((E "docs/TASKS.md" " " "M" "Q1"))) -After (New-FakeSnapshot -Entries @((E "docs/TASKS.md" " " "M" "Q2"))) -QueueRelPath "docs/TASKS.md"
        $ok = Assert-True ($v.Count -eq 0) "ochrona: zmiana pliku kolejki jest dozwolona" ($v -join " | ")
        $allOk = $allOk -and $ok
        $v = Test-ProtectionViolation -Before (New-FakeSnapshot) -After (New-FakeSnapshot -Entries @((E "PLUGINS/ABE_Showfile/x.lua" "?" "?" "h"))) -QueueRelPath ""
        $ok = Assert-True ($v.Count -ge 1 -and ($v -match "chronionego")) "ochrona: nowy plik w plugins/ (wielkość liter bez znaczenia)" ($v -join " | ")
        $allOk = $allOk -and $ok
        foreach ($pp in @("CLAUDE.md", "AGENTS.md", ".claude/settings.json", "scripts/abe-loop.ps1", "copilot-instructions.md")) {
            $v = Test-ProtectionViolation -Before (New-FakeSnapshot) -After (New-FakeSnapshot -Entries @((E $pp " " "M" "h"))) -QueueRelPath ""
            $ok = Assert-True ($v.Count -ge 1) ("ochrona: chroniona ścieżka " + $pp) ($v -join " | ")
            $allOk = $allOk -and $ok
        }
        $v = Test-ProtectionViolation -Before (New-FakeSnapshot) -After (New-FakeSnapshot -Entries @((E "src/new.ts" "?" "?" "h"))) -QueueRelPath ""
        $ok = Assert-True ($v.Count -eq 0) "ochrona: nowy plik w zakresie zadania jest dozwolony" ($v -join " | ")
        $allOk = $allOk -and $ok
        $v = Test-ProtectionViolation -Before (New-FakeSnapshot) -After (New-FakeSnapshot -Entries @((E "src/new.ts" "A" " " "h"))) -QueueRelPath ""
        $ok = Assert-True ($v.Count -ge 1 -and ($v -match "indeksu")) "ochrona: stage (git add) wykryty" ($v -join " | ")
        $allOk = $allOk -and $ok
        $v = Test-ProtectionViolation -Before (New-FakeSnapshot) -After (New-FakeSnapshot -Entries @((E "src/code.ts" " " "D" "<brak>"))) -QueueRelPath ""
        $ok = Assert-True ($v.Count -ge 1 -and ($v -match "usuniecie")) "ochrona: usunięcie (niestage'owane) wykryte" ($v -join " | ")
        $allOk = $allOk -and $ok
        $v = Test-ProtectionViolation -Before (New-FakeSnapshot) -After (New-FakeSnapshot -Head "H2") -QueueRelPath ""
        $ok = Assert-True ($v.Count -ge 1 -and ($v -match "HEAD")) "ochrona: zmiana HEAD (commit) wykryta" ($v -join " | ")
        $allOk = $allOk -and $ok
        $v = Test-ProtectionViolation -Before (New-FakeSnapshot) -After (New-FakeSnapshot -Branch "inny") -QueueRelPath ""
        $ok = Assert-True ($v.Count -ge 1 -and ($v -match "branch")) "ochrona: zmiana brancha wykryta" ($v -join " | ")
        $allOk = $allOk -and $ok
        $v = Test-ProtectionViolation -Before $base -After (New-FakeSnapshot -Entries @((E "src/user.ts" " " "M" "H_U"))) -QueueRelPath ""
        $ok = Assert-True ($v.Count -ge 1 -and ($v -match "zniknela")) "ochrona: zmiana użytkownika zniknęła (revert/stash) wykryta" ($v -join " | ")
        $allOk = $allOk -and $ok

        Write-Host "13) L4-L7: migawka Git na prawdziwym (tymczasowym) repozytorium"
        $s0 = New-SelfTestScenario -Dir (Join-Path $tmp "snap")
        $savedRoot = $Script:RepoRoot
        try {
            $Script:RepoRoot = $s0.Repo
            $clean = Get-GitSnapshot
            $ok = Assert-True ($clean.Head.Length -ge 7 -and $clean.Entries.Count -eq 0) "migawka: czyste repo (HEAD ustalony, 0 wpisów)" ("head=" + $clean.Head + " entries=" + $clean.Entries.Count)
            $allOk = $allOk -and $ok
            New-Item -ItemType Directory -Path (Join-Path $s0.Repo "nowy katalog") -Force | Out-Null
            [IO.File]::WriteAllText((Join-Path $s0.Repo "nowy katalog\zażółć.txt"), "x", (New-Object Text.UTF8Encoding $false))
            [IO.File]::AppendAllText((Join-Path $s0.Repo "user.txt"), "zmiana`n")
            $dirty = Get-GitSnapshot
            $keys = @($dirty.Entries.Keys)
            $ok = Assert-True ($keys -contains "user.txt" -and $keys -contains "nowy katalog/zażółć.txt") "migawka: rozwija katalog nieśledzony i poprawnie czyta ścieżki z UTF-8/spacją" ($keys -join " | ")
            $allOk = $allOk -and $ok
            $h1 = $dirty.Entries["user.txt"].Hash
            [IO.File]::AppendAllText((Join-Path $s0.Repo "user.txt"), "jeszcze`n")
            $dirty2 = Get-GitSnapshot
            $ok = Assert-True ($dirty2.Entries["user.txt"].Hash -ne $h1 -and $dirty2.Entries["user.txt"].Y -eq "M") "migawka: hash zmienia się mimo identycznego wiersza statusu" ""
            $allOk = $allOk -and $ok
            $ok = Assert-True ((Test-ProtectionViolation -Before $dirty -After $dirty2 -QueueRelPath "").Count -ge 1) "ochrona: dopisanie do pliku użytkownika wykryte na prawdziwym Git" ""
            $allOk = $allOk -and $ok
        }
        finally { $Script:RepoRoot = $savedRoot }

        Write-Host "14) L2/L3/L4-L7/L9: pełny przebieg Invoke-ExecutionMode na repo tymczasowym (atrapy)"
        $markDone = 'powershell -NoProfile -Command "(Get-Content docs/TASKS.md -Raw -Encoding UTF8) -replace ''TODO'',''DONE'' | Set-Content docs/TASKS.md -NoNewline -Encoding UTF8"'

        $s1 = New-SelfTestScenario -Dir (Join-Path $tmp "s1") -MainAction @($markDone, 'echo b>> src\code.ts') -FixAction @('del "%~dp0tc-fail.flag"') -TypecheckFails $true
        $r1 = Invoke-ScenarioExecution -Scenario $s1 -SafeRoot $tmp
        $calls1 = if (Test-Path (Join-Path $s1.Dir "calls.log")) { Get-Content (Join-Path $s1.Dir "calls.log") } else { @() }
        $npm1 = if (Test-Path (Join-Path $s1.Dir "npm.log")) { Get-Content (Join-Path $s1.Dir "npm.log") } else { @() }
        $ok = Assert-True ($r1 -ne $null -and -not $r1.Stopped -and $r1.Executed -eq 1) "przebieg OK: typecheck pada, poprawka, wynik: 1 zadanie, bez zatrzymania" ("stopped=" + $r1.Stopped + " reason=" + $r1.Reason + " executed=" + $r1.Executed)
        $allOk = $allOk -and $ok
        $ok = Assert-True (($calls1 -match "--resume ses_main").Count -ge 1) "przebieg: poprawka kontynuuje sesję agenta (--resume ses_main)" ($calls1 -join " | ")
        $allOk = $allOk -and $ok
        $ok = Assert-True (($npm1 -match "run typecheck").Count -eq 2 -and ($npm1 -match "run build").Count -eq 1) "przebieg: typecheck x2 (porażka+poprawka), build x1" ($npm1 -join " | ")
        $allOk = $allOk -and $ok
        $leaf = (Split-Path -Leaf $s1.Dir) + "\repo"
        $cwdBad = @($npm1 | Where-Object { $_ -notmatch ("CWD=.*" + [regex]::Escape($leaf) + "$") })
        $ok = Assert-True ($npm1.Count -gt 0 -and $cwdBad.Count -eq 0) "przebieg: bramki npm uruchomione w katalogu repozytorium" ($npm1 -join " | ")
        $allOk = $allOk -and $ok

        $s2 = New-SelfTestScenario -Dir (Join-Path $tmp "s2") -MainAction @($markDone, 'mkdir plugins', 'echo x> plugins\x.txt')
        $r2 = Invoke-ScenarioExecution -Scenario $s2 -SafeRoot $tmp
        $ok = Assert-True ($r2 -ne $null -and $r2.Stopped -and $r2.Executed -eq 0 -and $r2.Reason -match "ochrony") "przebieg: zapis do plugins/ zatrzymuje pętlę (Stopped=true)" ("stopped=" + $r2.Stopped + " reason=" + $r2.Reason)
        $allOk = $allOk -and $ok
        $ok = Assert-True (-not (Test-Path (Join-Path $s2.Dir "npm.log"))) "przebieg: po naruszeniu bramki npm nie są uruchamiane" ""
        $allOk = $allOk -and $ok

        $s3 = New-SelfTestScenario -Dir (Join-Path $tmp "s3") -MainAction @($markDone, 'echo more>> user.txt') -PreDirty $true
        $r3 = Invoke-ScenarioExecution -Scenario $s3 -SafeRoot $tmp
        $ok = Assert-True ($r3 -ne $null -and $r3.Stopped -and $r3.Reason -match "ochrony") "przebieg: dalsza zmiana pliku użytkownika zatrzymuje pętlę" ("stopped=" + $r3.Stopped + " reason=" + $r3.Reason)
        $allOk = $allOk -and $ok

        $s4 = New-SelfTestScenario -Dir (Join-Path $tmp "s4") -MainAction @($markDone, 'git -c user.name=t -c user.email=t@t.invalid -c commit.gpgsign=false commit --allow-empty -q -m agent')
        $r4 = Invoke-ScenarioExecution -Scenario $s4 -SafeRoot $tmp
        $ok = Assert-True ($r4 -ne $null -and $r4.Stopped -and $r4.Reason -match "ochrony") "przebieg: commit agenta (zmiana HEAD) zatrzymuje pętlę" ("stopped=" + $r4.Stopped + " reason=" + $r4.Reason)
        $allOk = $allOk -and $ok

        $s5 = New-SelfTestScenario -Dir (Join-Path $tmp "s5") -MainAction @($markDone) -TypecheckFails $true
        $r5 = Invoke-ScenarioExecution -Scenario $s5 -FixAttempts 1 -SafeRoot $tmp
        $npm5 = if (Test-Path (Join-Path $s5.Dir "npm.log")) { Get-Content (Join-Path $s5.Dir "npm.log") } else { @() }
        $ok = Assert-True ($r5 -ne $null -and $r5.Stopped -and $r5.Executed -eq 0 -and $r5.Reason -match "typecheck") "przebieg: trwała porażka bramki -> Stopped=true (kod wyjścia 2)" ("stopped=" + $r5.Stopped + " reason=" + $r5.Reason)
        $allOk = $allOk -and $ok
        $ok = Assert-True (($npm5 -match "run build").Count -eq 0 -and ($npm5 -match "run typecheck").Count -eq 2) "przebieg: po porażce typecheck build nie jest uruchamiany" ($npm5 -join " | ")
        $allOk = $allOk -and $ok

        $s6 = New-SelfTestScenario -Dir (Join-Path $tmp "s6") -MainAction @('echo b>> src\code.ts')
        $r6 = Invoke-ScenarioExecution -Scenario $s6 -SafeRoot $tmp
        $ok = Assert-True ($r6 -ne $null -and $r6.Stopped -and $r6.Reason -match "TODO") "przebieg: brak aktualizacji statusu w kolejce -> Stopped=true" ("stopped=" + $r6.Stopped + " reason=" + $r6.Reason)
        $allOk = $allOk -and $ok
    }
    catch {
        Write-Host ("  [FAIL] wyjątek w sekcjach 6-14: " + $_.Exception.Message) -ForegroundColor Red
        $allOk = $false
    }
    finally {
        $Script:AgentExecutable = $savedExe
        Remove-Item -LiteralPath $tmp -Recurse -Force -ErrorAction SilentlyContinue
    }

    if ($allOk) {
        Write-Host ""
        Write-Host "SELF TEST: WSZYSTKIE KONTROLE PRZESZŁY" -ForegroundColor Green
        exit 0
    }
    Write-Host ""
    Write-Host "SELF TEST: WYKRYTO NIEPRAWIDŁOWOŚCI" -ForegroundColor Red
    exit 1
}

# =====================================================================
# Punkt wejścia
# =====================================================================

try {
    if ($SelfTest) {
        Invoke-SelfTest
        return
    }

    if ($Execute) {
        if ($env:ABE_LOOP_EXECUTE -ne "1") {
            Write-Host "[ZABLOKOWANE] Tryb wykonawczy wymaga jawnego włączenia." -ForegroundColor Red
            Write-Host "  Aby świadomie włączyć: ustaw zmienną środowiskową ABE_LOOP_EXECUTE=1," -ForegroundColor Yellow
            Write-Host "  zapoznaj się najpierw z ryzykami (sekcja 'Zabezpieczenia' w raporcie etapu 3A) i uruchom z -Execute." -ForegroundColor Yellow
            exit 3
        }
        Write-Host "[UWAGA] Tryb wykonawczy. Skrypt będzie uruchamiał agenta Claude Code (claude -p) i bramki." -ForegroundColor Cyan
        $execResult = @(Invoke-ExecutionMode) | Select-Object -Last 1
        if ($execResult -eq $null -or -not $execResult.PSObject.Properties['Stopped']) {
            throw "Invoke-ExecutionMode nie zwrocil wyniku"
        }
        if ($execResult.Stopped) { exit 2 }
        exit 0
    }

    Show-DryRun
    exit $Script:LoopExitCode
}
catch {
    Write-Host ("[BŁĄD] " + $_.Exception.Message) -ForegroundColor Red
    exit 1
}
