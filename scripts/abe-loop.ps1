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
    W trybie wykonawczym skrypt uruchamia `opencode run --format json`, wykonuje
    bramki `npm run typecheck` i `npm run build` (z limitem poprawek), sprawdza
    ochronę zmian użytkownika i weryfikuje aktualizację statusu w docs/TASKS.md.

    Bezpieczeństwo:
    - skrypt nigdy nie używa flagi `--auto` w wywołaniu opencode;
    - skrypt nigdy nie uruchamia `npm run package`;
    - zadania z bramką wymagającą decyzji użytkownika, testu MA3 lub package
      NIGDY nie są wykonywane automatycznie - blokują pętlę z raportem;
    - tryb wykonawczy nie modyfikuje konfiguracji OpenCode ani nie przyznaje uprawnień.

.PARAMETER QueuePath
    Ścieżka do kolejki (domyślnie docs/TASKS.md w katalogu repozytorium).

.PARAMETER Execute
    Próbuje włączyć tryb wykonawczy. Działa tylko przy ABE_LOOP_EXECUTE=1.

.PARAMETER SelfTest
    Uruchamia wewnętrzne kontrole skryptu (parser kolejki, bramki, NDJSON)
    na danych przykładowych. Bezpieczne: brak uruchamiania agenta i brak
    modyfikacji plików.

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
    [int]$MaxTasks = 3,
    [int]$MaxFixAttempts = 2,
    [int]$TaskTimeoutSeconds = 1200
)

$ErrorActionPreference = "Stop"
$Script:RepoRoot = Split-Path -Parent $PSScriptRoot
if (-not $QueuePath) { $QueuePath = Join-Path $Script:RepoRoot "docs\TASKS.md" }

$KnownStatuses = @("TODO", "IN_PROGRESS", "BLOCKED", "WAITING-DECISION", "WAITING-MA3", "DONE")
$ProtectedPaths = @(".gitignore", "plugins/", "copilot-instructions.md")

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
        "- Nie nadpisuj zmian użytkownika (.gitignore, plugins/ABE_Showfile/*, copilot-instructions.md).",
        "- Zmieniaj wyłącznie pliki należące do zakresu zadania.",
        "- Po zmianach uruchom ``npm run typecheck``, a następnie ``npm run build``; obie komendy muszą przejść bez błędów.",
        "- Nie uruchamiaj ``npm run package`` i nie wykonuj operacji Git zmieniających stan (stage, commit, reset, checkout).",
        "- Po zakończeniu zaktualizuj status zadania w docs/TASKS.md (DONE albo BLOCKED z powodem) i dopisz sekcję 'Wynik' (pliki, kontrole, ryzyka)."
    )
    return ($lines -join "`r`n")
}

function New-ControlPlan {
    param($Task)
    $lines = @(
        "1. npm run typecheck    — bramka 1 (po zmianach)",
        "2. npm run build        — bramka 2 (po typecheck)",
        "3. Poprawki             — maks. $MaxFixAttempts ponowne próby na bramkę (opencode run --continue -s <sessionID>)",
        "4. Kontrola ochronna    — porównanie git status: tylko pliki z zakresu; brak zmian użytkownika (.gitignore, plugins/, copilot-instructions.md)",
        "5. Weryfikacja statusu  — docs/TASKS.md: status DONE lub BLOCKED z powodem + sekcja 'Wynik'",
        "Limity: max zadań na uruchomienie: $MaxTasks | timeout zadania: $TaskTimeoutSeconds s | max poprawek: $MaxFixAttempts"
    )
    return ($lines -join "`r`n")
}

# =====================================================================
# Odczyt wyniku opencode (NDJSON, defensywny)
# =====================================================================

function ConvertFrom-OpenCodeJsonLines {
    param([string[]]$Lines)
    $events = @()
    $nonJson = @()
    $sessionId = ""
    $lastText = ""
    $finishReason = ""
    foreach ($line in $Lines) {
        $s = [string]$line
        if ([string]::IsNullOrWhiteSpace($s)) { continue }
        if ($s.Trim().StartsWith("{")) {
            try {
                $e = $s | ConvertFrom-Json -ErrorAction Stop
                $events += $e
                if (-not $sessionId -and $e.PSObject.Properties['sessionID']) {
                    $sessionId = [string]$e.sessionID
                }
                if ($e.type -eq "text") {
                    if ($e.PSObject.Properties['text']) {
                        $lastText = [string]$e.text
                    }
                    elseif ($e.PSObject.Properties['part'] -and $e.part.PSObject.Properties['text']) {
                        $lastText = [string]$e.part.text
                    }
                }
                if ($e.type -eq "step_finish") {
                    if ($e.PSObject.Properties['reason']) {
                        $finishReason = [string]$e.reason
                    }
                    elseif ($e.PSObject.Properties['part'] -and $e.part.PSObject.Properties['reason']) {
                        $finishReason = [string]$e.part.reason
                    }
                }
            }
            catch {
                $nonJson += $s
            }
        }
        else {
            $nonJson += $s
        }
    }
    return [pscustomobject]@{
        Events       = $events
        NonJson      = $nonJson
        SessionId    = $sessionId
        LastText     = $lastText
        FinishReason = $finishReason
    }
}

function Test-OpenCodeResultOk {
    param([int]$ExitCode, [string]$FinishReason)
    if ($ExitCode -ne 0) { return $false }
    if ($FinishReason -eq "error") { return $false }
    return $true
}

# =====================================================================
# Tryb wykonawczy (ZABLOKOWANY domyślnie)
# =====================================================================

function Invoke-OpenCodeTask {
    param([string]$Prompt, [int]$TimeoutSeconds)
    $job = Start-Job -ScriptBlock {
        param($p)
        $out = & opencode run --format json $p 2>&1
        [pscustomobject]@{ Out = $out; Code = $LASTEXITCODE }
    } -ArgumentList $Prompt
    if (-not (Wait-Job -Job $job -Timeout $TimeoutSeconds)) {
        Stop-Job -Job $job -Force
        Remove-Job -Job $job -Force
        return [pscustomobject]@{ ExitCode = -1; SessionId = ""; LastText = ""; FinishReason = "timeout"; NonJson = @() }
    }
    $result = Receive-Job -Job $job
    Remove-Job -Job $job -Force
    if ($result -eq $null) {
        return [pscustomobject]@{ ExitCode = -1; SessionId = ""; LastText = ""; FinishReason = "no-output"; NonJson = @() }
    }
    $parsed = ConvertFrom-OpenCodeJsonLines -Lines $result.Out
    return [pscustomobject]@{
        ExitCode     = [int]$result.Code
        SessionId    = $parsed.SessionId
        LastText     = $parsed.LastText
        FinishReason = $parsed.FinishReason
        NonJson      = $parsed.NonJson
    }
}

function Get-GitPorcelain {
    $lines = & git status --porcelain 2>$null
    if ($LASTEXITCODE -ne 0) { throw "git status nie dziala" }
    return @($lines | ForEach-Object { [string]$_ })
}

function Test-ProtectionViolation {
    param([string[]]$Before, [string[]]$After)
    $violations = @()
    foreach ($line in $After) {
        if ([string]::IsNullOrWhiteSpace($line)) { continue }
        if ($Before -contains $line) { continue }
        foreach ($prefix in $ProtectedPaths) {
            if ($line -match ("^[ MADRCU?!.]{2} " + [regex]::Escape($prefix))) {
                $violations += "zmiana chronionego zasobu: $line"
            }
        }
        if ($line -match '^D ') {
            $violations += "usuniecie pliku w trybie exec: $line"
        }
    }
    return $violations
}

function Invoke-ExecutionMode {
    $before = Get-GitPorcelain
    $executed = 0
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

        $prompt = New-TaskPrompt -Task $task
        $r = Invoke-OpenCodeTask -Prompt $prompt -TimeoutSeconds $TaskTimeoutSeconds

        if (-not (Test-OpenCodeResultOk -ExitCode $r.ExitCode -FinishReason $r.FinishReason)) {
            Write-Host "[NIEPOWODZENIE] opencode: exit=$($r.ExitCode) reason=$($r.FinishReason)" -ForegroundColor Red
            Write-Host ($r.NonJson -join "`n")
            break
        }
        Write-Host "[AGENT] koniec sesji $($r.SessionId) reason=$($r.FinishReason)"

        $attempt = 0
        $gateOk = $false
        while (-not $gateOk -and $attempt -le $MaxFixAttempts) {
            $attempt++
            & npm.cmd run typecheck 2>&1 | Out-Host
            if ($LASTEXITCODE -eq 0) { $gateOk = $true; break }
            if ($attempt -gt $MaxFixAttempts) { break }
            $fix = "[POPRAWKA] Bramka typecheck nie przechodzi. Wynik komendy powyzej. Popraw wylacznie problemy konieczne do przejscia bramki, bez zmiany logiki ABE poza zakresem zadania, a nastepnie uruchom ``npm run typecheck`` ponownie."
            $r = Invoke-OpenCodeTask -Prompt $fix -TimeoutSeconds ([math]::Min(600, $TaskTimeoutSeconds))
            if (-not (Test-OpenCodeResultOk -ExitCode $r.ExitCode -FinishReason $r.FinishReason)) {
                Write-Host "[NIEPOWODZENIE] poprawka typecheck (exit=$($r.ExitCode))" -ForegroundColor Red
                break
            }
        }
        if (-not $gateOk) {
            Write-Host "[STOP] Bramka typecheck nie przechodzi po $MaxFixAttempts probach." -ForegroundColor Red
            break
        }

        $attempt = 0
        $buildOk = $false
        while (-not $buildOk -and $attempt -le $MaxFixAttempts) {
            $attempt++
            & npm.cmd run build 2>&1 | Out-Host
            if ($LASTEXITCODE -eq 0) { $buildOk = $true; break }
            if ($attempt -gt $MaxFixAttempts) { break }
            $fix = "[POPRAWKA] Bramka build nie przechodzi. Wynik komendy powyzej. Popraw wylacznie problemy konieczne do przejscia bramki, bez zmiany logiki ABE poza zakresem zadania, a nastepnie uruchom ``npm run build`` ponownie."
            $r = Invoke-OpenCodeTask -Prompt $fix -TimeoutSeconds ([math]::Min(600, $TaskTimeoutSeconds))
            if (-not (Test-OpenCodeResultOk -ExitCode $r.ExitCode -FinishReason $r.FinishReason)) {
                Write-Host "[NIEPOWODZENIE] poprawka build (exit=$($r.ExitCode))" -ForegroundColor Red
                break
            }
        }
        if (-not $buildOk) {
            Write-Host "[STOP] Bramka build nie przechodzi po $MaxFixAttempts probach." -ForegroundColor Red
            break
        }

        $after = Get-GitPorcelain
        $violations = Test-ProtectionViolation -Before $before -After $after
        if ($violations.Count -gt 0) {
            Write-Host "[STOP] Naruszenie ochrony zmian uzytkownika:" -ForegroundColor Red
            $violations | ForEach-Object { Write-Host "  $_" -ForegroundColor Red }
            break
        }

        $tasks = Parse-TaskQueue -Raw (Read-QueueFile -Path $QueuePath)
        $updated = $null
        foreach ($t in $tasks) { if ($t.Id -eq $task.Id) { $updated = $t; break } }
        if ($updated -eq $null) {
            Write-Host "[STOP] Zadanie $($task.Id) zniknelo z kolejki." -ForegroundColor Red
            break
        }
        if ($updated.Status -ne "DONE" -and $updated.Status -ne "BLOCKED") {
            Write-Host "[STOP] Zadanie $($task.Id) nie zostalo oznaczone DONE/BLOCKED (status: $($updated.Status))." -ForegroundColor Red
            break
        }

        Write-Host ("[OK] Zadanie " + $task.Id + " ukonczone (status " + $updated.Status + ").") -ForegroundColor Green
        $executed++
    }
    Write-Host ""
    Write-Host ("[RAPORT] Wykonane zadania w tym uruchomieniu: " + $executed) -ForegroundColor Cyan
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

    Write-Host "4) Odczyt NDJSON opencode (defensywny)"
    $ndjson = @(
        '{"type":"step_start","timestamp":1,"sessionID":"ses_test","part":{"type":"step-start"}}',
        '{"type":"text","timestamp":2,"sessionID":"ses_test","part":{"type":"text","text":"JSON-OK"}}',
        '{"type":"step_finish","timestamp":3,"sessionID":"ses_test","part":{"type":"step-finish","reason":"stop"}}',
        "wiersz nie-JSON (log do stderr)"
    )
    $pr = ConvertFrom-OpenCodeJsonLines -Lines $ndjson
    $allOk = $allOk -and (Assert-True ($pr.SessionId -eq "ses_test") "NDJSON: sessionID" $pr.SessionId)
    $allOk = $allOk -and (Assert-True ($pr.FinishReason -eq "stop") "NDJSON: reason" $pr.FinishReason)
    $allOk = $allOk -and (Assert-True ($pr.LastText -eq "JSON-OK") "NDJSON: ostatni tekst" $pr.LastText)
    $allOk = $allOk -and (Assert-True ($pr.NonJson.Count -eq 1) "NDJSON: tolerancja wierszy nie-JSON" ($pr.NonJson.Count.ToString()))

    $minimal = @('{"type":"step_finish","reason":"error"}')
    $pr2 = ConvertFrom-OpenCodeJsonLines -Lines $minimal
    $allOk = $allOk -and (Assert-True ($pr2.SessionId -eq "" -and $pr2.FinishReason -eq "error") "NDJSON: brak sessionID nie psuje parsowania" ("session=" + $pr2.SessionId + " reason=" + $pr2.FinishReason))

    Write-Host "5) Nieprawidłowy format kolejki"
    $badRaw = "Tylko tekst bez nagłówków zadania."
    $fmtOk = $false
    try { Parse-TaskQueue -Raw $badRaw | Out-Null } catch { $fmtOk = $true }
    $allOk = $allOk -and (Assert-True $fmtOk "brak nagłówków -> błąd formatu" "")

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
        Write-Host "[UWAGA] Tryb wykonawczy. Skrypt będzie uruchamiał agenta opencode i bramki." -ForegroundColor Cyan
        Invoke-ExecutionMode
        exit 0
    }

    Show-DryRun
    exit 0
}
catch {
    Write-Host ("[BŁĄD] " + $_.Exception.Message) -ForegroundColor Red
    exit 1
}
