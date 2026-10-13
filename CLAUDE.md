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
