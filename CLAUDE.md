# CLAUDE.md — ABE Showfile Framework

Zasady projektu są w jednym miejscu; ten plik tylko je ładuje. Nie kopiuj ich tutaj.
Kolejność ma znaczenie: `copilot-instructions.md` ma pierwszeństwo przed `AGENTS.md`.

@copilot-instructions.md
@AGENTS.md

## Specyficzne dla Claude Code

- Środowisko: Windows, PowerShell 5.1 (bez `&&`/`||`, bez `?:`). Python/venv nie jest używany w ABE.
- Bezpieczna kontrola po zmianach w TypeScript: `npm run typecheck` (nie emituje plików). `build`, `package`, `dev`, Git zmieniający stan i polecenia MA3 — tylko za wyraźną zgodą.
- `.claude/settings.json` egzekwuje część zasad (uprawnienia: ask/deny dla build/package/Git, `dist/`, `plugins/`, sekretów). Reszta pozostaje instrukcją tekstową.
- Dokumentacja projektu żyje w `docs/`; nie zapisuj sekretów ani danych prywatnych w repozytorium.

## Start sesji (rutyna)

1. Przeczytaj pamięć projektu (`abe-project-state`), potem `docs/TASKS.md` i `git status`.
2. Zaproponuj jedno następne zadanie `TODO` (bez zależności i bramek wymagających decyzji). Nie zaczynaj bez potwierdzenia, jeśli zadanie wymaga zgody z sekcji 1.
3. Zmiany w plikach implementacji: najpierw tryb plan (`EnterPlanMode`), potem edycja.
4. Jedno zadanie na sesję; po akceptacji użytkownika — commit tylko za jego zgodą.

## Kontrola po zmianach

- `npm run typecheck` (bez zgody), `npm run test` (bez zgody, testy czystej logiki).
- `build` / `package` / `ma3_deploy` tylko za wyraźną zgodą w bieżącej sesji (zgoda z poprzednich sesji nie wystarcza).
- Odczyt stanu MA3 (`ma3_status`, `ma3_snapshot`, `ma3_diff`, `ma3_get_system_monitor`) jest bezpieczny; komendy zapisujące — nie.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- When graphify-out/graph.json exists, run `graphify query "<question>"` before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. Read raw files only for lines the graph or an earlier read already located. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.

## Oszczędzanie kontekstu

- Zanim przeczytasz plik, znajdź potrzebne miejsce przez `grep -n` (Grep). Czytaj narzędziem Read z `offset`/`limit`, tylko potrzebny fragment; cały plik tylko gdy jest krótki (do ~300 linii) albo naprawdę potrzebny w całości.
- Nie czytaj kodu przez `cat`/`Get-Content` w Bash/PowerShell i nie sklejaj wielu plików w jednym poleceniu.
- Nie czytaj ponownie pliku, który już jest w kontekście i się nie zmienił; po własnej edycji nie sprawdzaj go odczytem całości.
- Długie logi, wyniki testów i debugów ograniczaj (`tail`, `Select-Object -Last N`, `grep`). Gdy trzeba przejrzeć całość, zleć to subagentowi, który zwraca tylko wniosek (przyczyna, miejsce, następny krok).
- Wynik dłuższy niż ~100 linii (pełny Verify All, System Monitor, `full_output_file` z mostu) czyta subagent `log-reader` (model Haiku, `.claude/agents/log-reader.md`) i zwraca sam wniosek. Krótkie, przefiltrowane wyniki czytaj sam.
- Po zamknięciu zadania zaproponuj nową sesję z krótkim podsumowaniem zamiast ciągnąć długą rozmowę.
