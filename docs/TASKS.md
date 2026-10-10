# TASKS — kolejka zadań ABE Showfile Framework

> Kolejka zadań dla automatycznej pętli rozwoju. Stan na 2026-10-10, branch `fix/beam-preset-generator`.
> Statusy: `TODO` / `IN_PROGRESS` / `BLOCKED` / `WAITING-DECISION` / `WAITING-MA3` / `DONE`.
> Bramka obowiązkowa po każdej zmianie kodu: `npm run typecheck` → `npm run build` (patrz `docs/BUILD_AND_TEST.md`).

## Jak korzystać z kolejki (agent / pętla)

1. Wykonuj pierwsze zadanie o statusie `TODO`, które nie ma bramki blokującej i którego zależności są `DONE`.
2. Zadania ze statusem `WAITING-DECISION` / `WAITING-MA3` **zatrzymują pętlę** — wymagają człowieka
   (decyzji użytkownika lub testu na konsoli grandMA3). Nie oznaczaj ich jako `DONE`.
3. Po zakończeniu zadania uzupełnij wpis o wynik (pliki, kontrole, ryzyka) i zmień status.
4. **Nie oznaczaj `DONE` bez spełnienia kryteriów akceptacji zadania.**
5. Nie zmieniaj logiki ABE poza zakresem zadania; nie nadpisuj zmian użytkownika
   (`.gitignore`, `plugins/ABE_Showfile/*`, `copilot-instructions.md`).

## Kontekst (stan na 2026-10-10)

- `typecheck` i `build` przechodzą; `package` wymaga zgody użytkownika (operacja destrukcyjna).
- Generatory presetów rozwijane modułowo (`Presets/*.ts`); wymagania: R1–R4 (`docs/REQUIREMENTS.md`).
- Generator Color **nie istnieje** i nie jest zatwierdzonym wymaganiem (backlog, patrz niżej).
- Strobe ma plan generowania (`BuildStrobePlan`), ale brak ukończonego `execute` (R4, odłożone).
- Testy zachowań wymagają grandMA3 (tryby `ABE_Debug`, mapa w `docs/BUILD_AND_TEST.md`).
- Integracja grandMA3 MCP (`grandma3-mcp.js`) nie jest zweryfikowana (patrz ABE-T06).

## Kolejka

### ABE-T01 — Wydzielenie trybów testowych z `plugin.ts` (refaktor)
- **Status:** TODO
- **Cel:** przenieść funkcje `Test*`/`Debug*` z `src/ABE_Showfile/plugin.ts` do osobnego modułu
  (np. `src/ABE_Showfile/Debug/Modes.ts` — podział do decyzji wykonawcy), **bez zmiany zachowania**;
  `plugin.ts` ma pozostać cienkim dispatcherem trybów + `Main`.
- **Zakres:** `src/ABE_Showfile/plugin.ts`, nowy plik(‑i) w `src/ABE_Showfile/Debug/`.
- **Kryteria akceptacji:**
  - mapa `ABE_Debug` 1–31 bez zmian (te same funkcje, te same wywołania — porównaj z `docs/BUILD_AND_TEST.md`);
  - `npm run typecheck` i `npm run build` przechodzą;
  - brak zmian w logice generatorów (`Presets/*`, `Groups/*`, `Fixtures/*`);
  - w `plugin.ts` zostają `Main`, dispatch i helpery używane wyłącznie przez `Main`.
- **Kontrole:** `npm run typecheck`, `npm run build`; zalecany (nieblokujący) smoke na MA3:
  tryby read-only 1 i 11 (`ABE_Debug`).
- **Bramka:** brak — zadanie autonomiczne. Test MA3: zalecany, nie wymagany.
- **Zależności:** brak.

### ABE-T02 — Decyzja: martwe stałe `PRESET_BEAM_*` (100–116)
- **Status:** WAITING-DECISION
- **Cel:** rozstrzygnąć los stałych `PRESET_BEAM_ZOOM_NARROW`..`PRESET_BEAM_STROBE_FULL`
  w `Presets/Numbers.ts:58-74` (nieużywane nigdzie poza definicją — fakt z `docs/CURRENT_STATUS.md` pkt 4.1):
  usunięcie albo udokumentowane pozostawienie. Wynik decyzji zapisz w `docs/DECISIONS.md`.
- **Kryteria akceptacji:** decyzja użytkownika zapisana w `docs/DECISIONS.md`; w przypadku usunięcia —
  stałe usunięte, `typecheck`/`build` przechodzą, grep na `PRESET_BEAM_` nie wykrywa odwołań.
- **Bramka:** decyzja użytkownika.
- **Zależności:** brak.

### ABE-T03 — Strobe (R4): specyfikacja zachowania `execute`
- **Status:** WAITING-DECISION
- **Cel:** ustalić zachowanie `execute` generatora Strobe: pool i numeracja presetów, nazwy,
  wartości z rzeczywistych ChannelSetów (R3), obsługa braku ChannelSetów, rola fallbacku phaser
  („TO BE CALIBRATED") i rejestracja w `Core/Registry.ts`. R4 wymaga `execute`, ale **nie**
  specyfikuje zachowania — to musi zatwierdzić użytkownik.
- **Kryteria akceptacji:** zatwierdzona specyfikacja; aktualizacja `docs/REQUIREMENTS.md` (R4) i/lub `docs/DECISIONS.md`.
- **Bramka:** decyzja użytkownika.
- **Zależności:** brak (implementacja to ABE-T04).

### ABE-T04 — Strobe `execute`: implementacja wg specyfikacji
- **Status:** WAITING-MA3
- **Cel:** zaimplementować `execute` Strobe zgodnie ze specyfikacją z ABE-T03.
- **Zakres:** `Presets/Strobe.ts`, ewentualnie `Presets/Manager.ts`, `plugin.ts` (dispatch trybów), `Presets/Numbers.ts`.
- **Kryteria akceptacji:** zachowanie zgodne ze specyfikacją (ABE-T03); `typecheck`/`build` przechodzą;
  test na MA3: najpierw tryb read-only (22), po akceptacji użytkownika — zapis na pierwszej fixturze strefy.
- **Bramka:** test MA3 (za zgodą użytkownika).
- **Zależności:** ABE-T03.

### ABE-T05 — Test runner + testy jednostkowe czystej logiki
- **Status:** WAITING-DECISION
- **Cel:** wybrać narzędzie testowe (decyzja użytkownika; np. vitest lub `node:test` + osobny `tsconfig`
  — wymaga zgody na ewentualną nową zależność) i pokryć funkcje niezależne od MA3:
  `AnalyzePositionGeometry` (`Presets/PositionGeometry.ts`), interpolacja `PositionCalibration.ts`,
  helpery `Presets/Numbers.ts` i `Core/Numbers.ts`, `SanitizeKey` po ewentualnym eksporcie.
- **Kryteria akceptacji:** skrypt `test` w `package.json`; `npm run test` zielony;
  `typecheck`/`build` bez zmian; brak zmian logiki ABE.
- **Bramka:** decyzja użytkownika (wybór narzędzia + zgoda na instalację zależności).
- **Zależności:** brak.

### ABE-T06 — Weryfikacja integracji MA3 MCP
- **Status:** WAITING-MA3
- **Cel:** potwierdzić faktyczną komunikację `grandma3-mcp.js` z grandMA3 (obecność i działanie pluginu
  towarzyszącego po stronie MA3, wymiana przez pliki IPC `mcp_command.txt`/`mcp_response.txt`);
  wynik zapisać w `docs/GRANDMA3_REFERENCE.md`. Decyzja o podpięciu MCP do konfiguracji opencode
  to osobny temat — poza tym zadaniem.
- **Kryteria akceptacji:** udokumentowany wynik testu na konsoli (status + jedna komenda read-only
  za zgodą użytkownika); notatka w `docs/GRANDMA3_REFERENCE.md`.
- **Bramka:** człowiek + konsola MA3.
- **Zależności:** brak.

## Backlog (wstrzymane — wymagają decyzji użytkownika, nie są wymaganiami)

- **Color:** nie jest zatwierdzonym wymaganiem (brak w R1–R4); do planowania dopiero po decyzji użytkownika.
- **O1 (`docs/REQUIREMENTS.md`):** przeznaczenie nieużywanego poolu presetów 4.x.
- **O2 (`docs/REQUIREMENTS.md`):** schemat nazw presetów a typ fixture (`GetFixtureLabel` używa nazwy strefy).
- **ABE_Debug 19–31:** strefy/fixtury zakodowane na stałe w funkcjach testowych — parametryzacja do rozważenia.