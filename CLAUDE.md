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
