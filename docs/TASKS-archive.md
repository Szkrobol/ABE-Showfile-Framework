# TASKS — archiwum zakończonych zadań

Przeniesione z [TASKS.md](TASKS.md) 2026-10-30 bez zmian treści.

### ABE-T01 — Wydzielenie trybów testowych z `plugin.ts` (refaktor)
- **Status:** DONE
- **Cel:** przenieść funkcje `Test*`/`Debug*` z `src/ABE_Showfile/plugin.ts` do osobnego modułu
  (np. `src/ABE_Showfile/Debug/Modes.ts` — podział do decyzji wykonawcy), **bez zmiany zachowania**;
  `plugin.ts` ma pozostać cienkim dispatcherem trybów + `Main`.
- **Zakres:** `src/ABE_Showfile/plugin.ts`, nowy plik(‑i) w `src/ABE_Showfile/Debug/`.
- **Kryteria akceptacji:**
  - mapa `ABE_Debug` 1–31 bez zmian (te same funkcje, te same wywołania — porównaj z `docs/BUILD_AND_TEST.md`);
  - `npm run typecheck` i `npm run build` przechodzą;
  - brak zmian w logice generatorów (`Presets/*`, `Groups/*`, `Fixtures/*`);
  - w `plugin.ts` zostają wyłącznie: `Main`, dispatch trybów `ABE_Debug`, `export = [Main]` oraz importy potrzebne przez `Main`;
    pozostałe funkcje — `Test*`/`Debug*` oraz helpery używane przez przenoszone funkcje (`GetPresetNumberFromStoreCommand`,
    `RegisterGoboPresetPlan`, `RegisterGoboRotationPresetPlan`) — są przeniesione dosłownie; nieużywane `ReportDiscovery`
    i `RegisterBeamPresetPlan` również są przenoszone dosłownie (kod nieużywany nie jest usuwany ani zmieniany).
- **Kontrole:** `npm run typecheck`, `npm run build`; zalecany (nieblokujący) smoke na MA3:
  tryby read-only wykonujące przenoszony kod, np. 2 (`TestDimmerPresetBuild`), 12 (`TestBeamPresetBuild`),
  15 (`TestFocusPresetBuild`), 22 (`TestStrobePlan`) oraz 19, 20, 21, 24 (`TestShutterDiscoveryDebug`,
  `TestShutterHierarchyDebug`, `TestNativeStrobeDiscoveryDebug`, `TestStrobeHierarchyDebug`; wymagają stref Z04–Z07);
  mapa trybów: `docs/BUILD_AND_TEST.md` §4.2.
- **Bramka:** brak — zadanie autonomiczne. Test MA3: zalecany, nie wymagany.
- **Zależności:** brak.
- **Wynik (2026-10-11):**
  - Funkcje `Test*`/`Debug*` i helpery przeniesione dosłownie do `src/ABE_Showfile/Debug/`:
    `PresetPlanTests.ts` (7 funkcji), `PresetBuildExecute.ts` (10, w tym `GetPresetNumberFromStoreCommand`,
    `RegisterBeamPresetPlan`, `RegisterGoboPresetPlan`, `RegisterGoboRotationPresetPlan`), `PositionTests.ts` (3),
    `CapabilityDebug.ts` (7), `ShutterStrobeDebug.ts` (4, przeniesione wcześniej), `Reports.ts` (`ReportDiscovery`).
    `plugin.ts` (60 linii): importy, `Main`, dispatch `ABE_Debug` 1–31, `export = [Main]`.
  - Kontrole: `npm run typecheck` — exit 0; `npm run build` — exit 0. Weryfikacja przeniesienia: 32 z 33 funkcji
    z `HEAD:plugin.ts` bajt w bajt (po normalizacji końców linii) w nowych modułach, `Main` identyczny, 31 wpisów dispatchu
    identycznych. Wygenerowany Lua porównany z buildem z `HEAD`: różnice wyłącznie strukturalne (moduły `Debug.*`,
    `require`, eksport zamiast `local function`, numeracja zmiennych tymczasowych); ciała funkcji bez zmian.
  - **Niewykonane:** smoke na grandMA3 (tryby 2, 12, 15, 22, 19–21, 24) — wymaga konsoli; weryfikacja ładowania
    `require("ABE_Showfile.Debug.*")` w środowisku MA3 pozostaje `[TEST]`.
  - Ryzyko: bundle zawiera teraz 6 dodatkowych modułów; kolejność inicjalizacji `require` zmieniła się
    (moduły Debug ładują się przy starcie `plugin`, tak jak wcześniej ładowały się ich zależności).
  - **Smoke na grandMA3 (2026-10-12) [FAKT]:** build po refaktorze wdrożony do `datapools/plugins` i przeładowany
    (`ReloadUI All`); moduły `Debug.*` ładują się w MA3. Tryby read-only 1, 2, 12, 15, 19, 20, 21, 22, 24 wykonały się
    do końca, bez linii z błędem; tryb 1 daje wynik identyczny z buildem z 2026-10-06. Tryb 2 wypisuje wyłącznie plan
    (`STORE:`) — w System Monitor brak `OK:Store`, czyli nic nie zapisano. Zapisujące tryby (4, 5, 6, 9, 10, 13, 17, 18)
    nie były uruchamiane. Wykonano przez most `tools/ma3-bridge/` (osobny artefakt, poza kolejką ABE).

### ABE-T02 — Decyzja: martwe stałe `PRESET_BEAM_*` (100–116)
- **Status:** DONE
- **Uwagi:** 2026-10-15 — decyzja: usunąć (D24). Stałe usunięte, grep czysty, `typecheck` i `build` przechodzą;
  wygenerowany Lua bez usuniętych symboli.
- **Cel:** rozstrzygnąć los stałych `PRESET_BEAM_ZOOM_NARROW`..`PRESET_BEAM_STROBE_FULL`
  w `Presets/Numbers.ts:58-74` (nieużywane nigdzie poza definicją — fakt z `docs/CURRENT_STATUS.md` pkt 4.1):
  usunięcie albo udokumentowane pozostawienie. Wynik decyzji zapisz w `docs/DECISIONS.md`.
- **Kryteria akceptacji:** decyzja użytkownika zapisana w `docs/DECISIONS.md`; w przypadku usunięcia —
  stałe usunięte, `typecheck`/`build` przechodzą, grep na `PRESET_BEAM_` nie wykrywa odwołań.
- **Bramka:** decyzja użytkownika.
- **Zależności:** brak.

### ABE-T05 — Test runner + testy jednostkowe czystej logiki
- **Status:** DONE
- **Uwagi:** 2026-10-15 — `npm run test` = `tsc -p tsconfig.test.json` + `scripts/run-unit-tests.mjs`
  (`node:test`, bez nowych zależności), 16/16 OK; testy w `tests/unit/` (PositionGeometry/Calibration, Core/Numbers,
  Presets/Numbers). Kompilacja testów idzie do `node_modules/.cache/`; `typecheck` i `build` bez regresji.
- **Cel:** wybrać narzędzie testowe (decyzja użytkownika; np. vitest lub `node:test` + osobny `tsconfig`
  — wymaga zgody na ewentualną nową zależność) i pokryć funkcje niezależne od MA3:
  `AnalyzePositionGeometry` (`Presets/PositionGeometry.ts`), interpolacja `PositionCalibration.ts`,
  helpery `Presets/Numbers.ts` i `Core/Numbers.ts`, `SanitizeKey` po ewentualnym eksporcie.
- **Kryteria akceptacji:** skrypt `test` w `package.json`; `npm run test` zielony;
  `typecheck`/`build` bez zmian; brak zmian logiki ABE.
- **Bramka:** decyzja użytkownika (wybór narzędzia + zgoda na instalację zależności).
- **Zależności:** brak.

### ABE-T06 — Weryfikacja integracji MA3 MCP
- **Status:** DONE
- **Uwagi:** 2026-10-15 — zadanie nieaktualne: `grandma3-mcp.js` został zastąpiony przez most w `tools/ma3-bridge/`
  (MCP Claude Code, zweryfikowany na MA3 2.4.2.2). Plik `grandma3-mcp.js` NIE został usunięty (osobna zgoda).
- **Cel:** potwierdzić faktyczną komunikację `grandma3-mcp.js` z grandMA3 (obecność i działanie pluginu
  towarzyszącego po stronie MA3, wymiana przez pliki IPC `mcp_command.txt`/`mcp_response.txt`);
  wynik zapisać w `docs/GRANDMA3_REFERENCE.md`. Decyzja o podpięciu MCP do konfiguracji Claude Code
  to osobny temat — poza tym zadaniem.
- **Kryteria akceptacji:** udokumentowany wynik testu na konsoli (status + jedna komenda read-only
  za zgodą użytkownika); notatka w `docs/GRANDMA3_REFERENCE.md`.
- **Bramka:** człowiek + konsola MA3.
- **Zależności:** brak.

### ABE-T07 — Globalny, uniwersalny Dimmer (1.1 OFF … 1.11 FULL)
- **Status:** DONE
- **Uwagi:** generowanie, rejestr i odczyt wartości po przywołaniu zweryfikowane na MA3; brak obserwacji
  wizualnej samego światła, którą zastępuje odczyt programmera.
- **Weryfikacja wartości (2026-10-12) [FAKT]:** tryb 36, 7 stref, preset 1.1 → 0.0, 1.6 → 49.8 (8-bit; 50.0 na
  16-bit), 1.11 → 99.6 (100.0 na 16-bit).
- **Cel:** presety Dimmer OFF…FULL co 10% jako globalne, na początku puli (jak Position), scalone ze wszystkich stref.
- **Zakres:** `Presets/Numbers.ts`, `Presets/Dimmer.ts`, `Presets/Manager.ts`, `Debug/DimmerTests.ts`, `plugin.ts`
  (tryby 2, 35, 36).
- **Wynik (2026-10-12) [FAKT]:** tryb 35 `created=77 failed=0`; `ma3_diff` = dokładnie 1.1–1.11 (`OFF`, `10%`…`90%`, `FULL`);
  `Dump()` presetu: `PRESETMODE=Universal`; stare strefowe `1.4010–1.4020` usunięte (MA3 unikalizuje nazwy, wcześniej
  `10%#2`); ponowny przebieg = diff pusty; rejestr v4 zgodny (11/11).
- **Niezweryfikowane:** wyłącznie obserwacja wizualna światła (poza zakresem automatu).

### ABE-T08 — Color, etap 1 (port z `origin/main`)
- **Status:** DONE
- **Uwagi:** etap 1 (presety, rejestr, odczyt wartości po przywołaniu na 7 strefach); etap 2 poniżej (DONE, 2026-10-12).
- **Weryfikacja wartości (2026-10-12) [FAKT]:** tryb 38: `4.3 Red` → R=100, G≈0, B=0 oraz `4.12 Blue` → B=100 na
  Z01–Z07, w tym na instancjach pikseli (Z04 `4001.1`, Z05 `5001.1`, Z06 `6001.1.1`, Z07 `7001.1`).
- **Cel:** globalne presety Color 4.1–4.18 z gelów MA/Lee scalane `/Merge` ze wszystkich stref z kolorem.
- **Zakres:** `Presets/Color.ts` (nowy), `Presets/Definitions.ts`, `Presets/Numbers.ts`, `Fixtures/Discovery.ts`
  (kolor z instancji pikseli), `Debug/ColorTests.ts`, `plugin.ts` (tryby 32, 33).
- **Wynik (2026-10-12) [FAKT]:** 7 stref (Z01–Z07, po dodaniu wykrywania koloru na instancjach), 126 kroków,
  `created=126 failed=0`, brak odmów w System Monitor; pula Color = 18 presetów, `FEATUREGROUP=Color`, `Universal`;
  ponowny przebieg = diff pusty; rejestr v4 zgodny (18/18).
- **Niezweryfikowane:** obserwacja wizualna; pozostałe 16 kolorów (sprawdzono Red i Blue).
- **Etap 2 (DONE, 2026-10-12) [FAKT]:** `Presets/ColorAppearance.ts` + tryb 34: RGB każdego koloru jest odczytywany
  z programmera (`At Preset 4.n` na fixturze referencyjnej, `ColorRGB_R/G/B`), tworzony jest Appearance
  `100 + n` (101–118, nazwa `ABE <kolor>`, `ImageMode=Bar`) i przypisywany do presetu. `applied=18 unavailable=0`;
  `Store/Label/Set/Assign Appearance` = 18/18/90/18 przyjętych, zero odmów; `Dump()` presetu 4.3:
  `APPEARANCE = "103 'ABE Red'"`. Referencja = AUTO (pierwsza strefa z pełnym RGB); wybór referencji w Config UI
  pominięty (nie jest potrzebny do działania). Numeracja 101–118 zamiast 1–18 z `origin/main`, bo 1–15 to wbudowane
  wyglądy systemowe.
- **Do zrobienia (poza zakresem):** fallback CMY → koło → makro; warstwa busking.

### ABE-T09 — Rejestr obiektów w wersji 4
- **Status:** DONE
- **Cel:** usunąć dryf rejestru (wpisy Beam ze starego buildu) i podpiąć rejestrację Dimmer, Color, Beam.
- **Zakres:** `Core/Registry.ts` (`ABE_REGISTRY_VERSION = "4"`), `Debug/DimmerTests.ts`, `Debug/ColorTests.ts`,
  `Debug/PresetBuildExecute.ts` (`RegisterBeamPresetPlan` wywołany w trybie 13).
- **Kryteria akceptacji (spełnione):** zgodność wpisów z pulami = 100% dla Dimmer (11), Color (18), Gobo (87), Beam (45);
  brak liczb z więcej niż jednym ID; `typecheck` i `build` przechodzą.
- **Wynik (2026-10-12):** ENTRIES=161, VERSION=4. Focus (41) i Position nie są rejestrowane (poza zakresem).
  Osierocone zmienne `ABE_Registry_*` z wersji 3 pozostają (komenda kasowania zmiennej nieznana `[TEST]`).

