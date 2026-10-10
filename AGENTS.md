# AGENTS.md — instrukcje dla agentów ABE Showfile Framework

Punkt wejścia dla każdego agenta pracującego w tym repozytorium. Przeczytaj go w całości przed pierwszą zmianą.

## Zanim zaczniesz

1. `copilot-instructions.md` (katalog główny) — aktualne zasady pracy; **ma pierwszeństwo nad tym plikiem**. Nie modyfikuj go.
2. `docs/PROJECT_OVERVIEW.md` — cel, architektura pipeline, numeracja stref/grup/presetów.
3. `docs/CURRENT_STATUS.md` — co działa, co niedokończone, znane problemy i hipotezy.
4. `docs/DECISIONS.md` — tylko potwierdzone decyzje projektowe. Nie zakładaj nowych decyzji.
5. `docs/BUILD_AND_TEST.md` — build, packaging, tryby `ABE_Debug` (co jest read-only, co pisze do showfile).
6. `docs/GRANDMA3_REFERENCE.md` — zweryfikowane API grandMA3 i pułapki Lua/TSTL.
7. `docs/REQUIREMENTS.md` — zatwierdzone wymagania projektu i kwestie otwarte; nie dopisuj własnych wymagań.
8. `docs/TASKS.md` — kolejka zadań ABE; statusy i bramki; nie oznaczaj zadań jako `DONE` bez spełnienia kryteriów akceptacji.

## Zasady obowiązkowe

1. **Nie uruchamiaj bez wyraźnej zgody użytkownika**: `npm run build`, `npm run package`, `npm run dev`, wdrożeń, poleceń MA3 ani operacji Git zmieniających stan (stage, commit, checkout, rebase, push).
2. `npm run package` **usuwa i odtwarza** `plugins/ABE_Showfile/` — to operacja destrukcyjna.
3. Nie nadpisuj, nie cofaj, nie staguJ ani nie commituj zmian użytkownika.
4. Ręcznie patchowany showfile grandMA3 jest **źródłem prawdy** dla patchu. Odkrywaj i waliduj istniejący patch; nie twórz go od nowa.
5. Kod źródłowy: `src/ABE_Showfile/`. Wygenerowany Lua w `dist/` i `plugins/` to **output** — błędy naprawia się w TypeScript.
6. Zachowaj kontrakt entry point: `export = [Main]` w `src/ABE_Showfile/plugin.ts` + wrapper w `scripts/package.mjs`. Złamanie go powodowało w przeszłości "no reference to main function found".
7. **Nie wymyślaj API grandMA3.** Oznaczaj ustalenia: `[FAKT]` (potwierdzone w kodzie/dokumentacji MA3), `[HIPOTEZA]` (niezweryfikowane), `[TEST]` (wymaga sprawdzenia na konsoli MA3). Ten sam konwencja obowiązuje w `docs/`.
8. **Nie wykonuj poleceń zapisujących do showfile'a** (Store, Label, Delete, SetGlobalVar itd.) bez wyraźnej zgody. Mapa trybów bezpiecznych/zapisujących: `docs/BUILD_AND_TEST.md`.
9. Pracuj **inkrementalnie**: jedna zmiana naraz, przeglądaj diff, raportuj zmienione pliki, wykonane sprawdzenia i pozostałe ryzyka.
10. Nowe decyzje projektowe trafiają do `docs/DECISIONS.md` dopiero po akceptacji użytkownika.

## Mapa modułów (szczegóły w `docs/PROJECT_OVERVIEW.md`)

| Katalog | Odpowiedzialność |
|---|---|
| `src/ABE_Showfile/Core/` | strefy (Zones), registry (GlobalVars), konfiguracja/UI, numeracja |
| `src/ABE_Showfile/Fixtures/` | patch, discovery, capability model, walidacja |
| `src/ABE_Showfile/Groups/` | generowanie grup (w tym pixel/domain), konfiguracja i UI grup |
| `src/ABE_Showfile/Presets/` | generatory presetów: Dimmer, Position (+kalibracja/geometria/makro), Gobo, Beam, Focus/Zoom, Strobe |
| `src/ABE_Showfile/plugin.ts` | entry point `Main` + tryby debug `ABE_Debug` |
| `scripts/package.mjs` | pakowanie `dist/` → `plugins/` |

## Konwencje oznaczeń w kodzie

- `[ABE]` — prefiks logów (Echo).
- `ABE_Debug` — global var wybierający tryb testowy (1–31).
- `ABE_ZoneCount`, `ABE_ZoneNameOverride_Zxx`, `ABE_Registry_*`, `ABE_Pos_*` — globalne/user zmienne konfiguracyjne.