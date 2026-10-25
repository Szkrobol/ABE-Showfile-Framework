# TASKS — kolejka zadań ABE Showfile Framework

> Kolejka zadań dla automatycznej pętli rozwoju. Stan na 2026-10-15, branch `review/opencode-full-state`.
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

### ABE-T10 — Warstwa sekcji (Build All / Verify All / sekcja pojedyncza)
- **Status:** DONE
- **Uwagi:** silnik; GUI na tej warstwie = ABE-T11.
- **Cel:** wspólny interfejs sekcji (`plan`/`run`/`verify`, parametry w GlobalVars), na którym oprze się wielopoziomowe
  GUI oraz kolejne silniki (efekty, layouty, makra).
- **Zakres:** `Sections/{Types,Registry,Params,Checks,Builtin,Commands}.ts`, `Presets/Registration.ts`,
  `Core/PoolRead.ts`, `plugin.ts` (tryby 40–43), most (zakres trybów 1–43, TTL hooka, czas odpytywania trybu 40).
- **Wynik (2026-10-12) [FAKT]:** 11 sekcji; Build All `sections=11 executed=585 failed=0`; ponowny Build All = diff
  snapshotów pusty (idempotentny; pierwszy przebieg dopisał 4 brakujące grupy `FIX ODD/EVEN` BMFL i POINTE);
  `VERIFY: PASS passed=432 failed=0` (pule, nazwy, odczyt Dimmer 0/50/100 na 7 strefach, Color Red/Blue, 161 wpisów
  rejestru). Kontrola negatywna: po usunięciu `1.6` `VERIFY: FAIL` (8 niepowodzeń z numerami); `ABE_Section=dimmer` +
  tryb 43 odtworzył preset, `VERIFY: PASS`.
- **Uwaga:** weryfikacja grup, makra pozycji i wyglądów Color jest uproszczona (istnienie / brak kontroli).

### ABE-T11 — GUI wielopoziomowe na sekcjach
- **Status:** WAITING-MA3
- **Uwagi:** poziom 1 zaimplementowany i uruchamia się bez błędów; poziom 2 (UX) zaimplementowany 2026-10-15
  i wdrożony; wygląd i kliknięcia do potwierdzenia na konsoli.
- **Poziom 2 (2026-10-15) [FAKT]:** podgląd planu na stronie sekcji (PLAN), ostatni wynik przy każdej sekcji (RUN/VERIFY),
  zapis parametrów przy każdej akcji, walidacja `int` (niepoprawna liczba blokuje RUN). Regresja po wdrożeniu:
  `VERIFY: PASS passed=432 failed=0`. Sonda `UI probe: Timer=function coroutine=object` w logu MA3.
  `[TEST]` nieblokujące wykonanie przebiegów (brak potwierdzenia API) — poza zakresem, bez zmian.
- **Zrobione (2026-10-12) [FAKT]:** `UI/Shell.ts` — strona główna (Build everything / Verify everything / Sections /
  Zones & groups / Close), lista sekcji (RUN / VERIFY / DETAILS), strona sekcji (parametry bool/tekst + PLAN / RUN /
  VERIFY, status). Domyślne wejście pluginu (ABE_Debug puste lub „0”). Uruchomienie `Plugin` z linii komend: brak błędów
  Lua; `GetFocusDisplay()` bywa `nil` (start z OSC) — zapasowo `GetDisplayByIndex(1)`.
- **Niezweryfikowane:** układ i czytelność okna 1100×800, działanie przycisków (callbacki wywołują te same
  `RunSection/VerifySection/RunAll`, zweryfikowane trybami 40–43); długie przebiegi blokują UI do końca (brak
  repaintu statusu w trakcie).
- **Cel:** powłoka (stos stron) z „Zbuduj wszystko”, listą sekcji (Uruchom / Weryfikuj / Podgląd planu) i stronami
  parametrów generowanymi z `ParamDef`; domyślne wejście pluginu.
- **Zależności:** ABE-T10.

### ABE-T13 — Analiza starego showfile'a (`Show_do_inspiracji`) → `docs/OLD_SHOWFILE_ANALYSIS.md`
- **Status:** IN_PROGRESS
- **Cel:** pełny obraz tego, co i jak zbudowano w starym showfile'u, jako podstawa do odtworzenia i ulepszenia
  funkcji w ABE (katalog funkcji, status: odtworzone / częściowo / brak / do poprawy; ranking kandydatów na sekcje).
- **Zakres (tylko odczyt):** `wiedza referencyjna z programowania ma3/**` (statyczna analiza makr/pluginów) oraz
  show w MA3 przez most (`ma3_snapshot`, `ma3_inspect`, `ma3_list_plugins`). Bez zapisu do showfile'a.
- **Kryteria akceptacji:** każdy kontener z `DataPool` ma liczność w analizie; każdy plik makra/pluginu sklasyfikowany;
  `ma3_diff` przed/po identyczny; nowe wymagania oznaczone `OTWARTE` do zatwierdzenia.
- **Bramka:** włączony OSC input na porcie 9000 w załadowanym show (zgoda użytkownika na odczyt na żywo).
- **Zależności:** brak.

### ABE-T14 — Sekcja efektów (phasery per grupa × kategoria) — propozycja `docs/EFFECTS_DESIGN.md`
- **Status:** WAITING-DECISION
- **Uwagi:** propozycja bez zatwierdzeń. Test T14a wykonany 2026-10-15 (showfile ABE, sekwencja 9990 usunięta, diff
  identyczny): `Store`, `Assign Group … At <linia>`, `Cook Sequence … /Overwrite` — OK; `Set "Phase"` i `Assign Fixture`
  odrzucone; tworzenie phaser recipe NIEpotwierdzone. Szczegóły: `docs/GRANDMA3_REFERENCE.md` §9. Czeka na decyzje
  O1–O5 w `docs/EFFECTS_DESIGN.md`.
- **Implementacja na MA3 2.5.1.1 (2026-10-25) [FAKT]:** efekty jako **phaser recipes** (grupa + Shape z puli Shapes + kroki
  z presetów + faza/prędkość). Jedna sekcja `fx_dimmer` (7 stref × 6 kształtów = 42 sekwencje `strefa+200+nr kształtu`).
  Poprzednie podejście (sekcja `fx_shapes`, pula 21 `FX Generic`, sekwencje z phaserami per fixtura) wycofane: kod usunięty,
  pula 21 i 42 stare sekwencje skasowane ze showfile'a, pula 21 przywrócona do `All 1`/Selective.
  Dowody: `fx_dimmer` run 42/0, verify 294/0 (`CheckEffectRecipes`: sekwencja, nazwa, `SELECTION`, `SHAPE`, `SPEEDFROMX`,
  `PHASETOX`), trzy przebiegi = identyczny snapshot; eksport 1201: 1 `PhaserRecipe`, 15 phaserów z fazą 0…−336; Build All
  `sections=12 executed=603 failed=0`; Verify All `PASS passed=751 failed=0`; testy jednostkowe 37/37. Pliki:
  `Presets/EffectRecipes.ts` (nowy), `Sections/Effects.ts`, `Sections/Checks.ts`, `Core/Registry.ts`
  (`UnregisterObjectsByNumberPrefix`), `tests/unit/effect-recipes.test.ts`. Fakty: `GRANDMA3_REFERENCE.md` §10.6, opis: `EFFECTS_DESIGN.md` §14.
- **Niezweryfikowane:** wygląd na świetle; rodziny Pan/Color/Pozycja (kroki z `2.23/2.24`, `4.x`); GUI "szybkie efekty" (osobne zadanie).
  **Niewykonane do DONE:** decyzje O1–O7 (propozycje w `EFFECTS_DESIGN.md` §14), oględziny wizualne efektów, rodziny
  Pozycja/Zoom/Kolor.
- **Cel:** odtworzyć warstwę efektów starego show, bez jego błędów (szum float, duplikaty kroków, mieszanie wartości).
- **Kryteria akceptacji:** decyzje O1–O5 zapisane w `docs/DECISIONS.md`; wynik testu T14a w `docs/GRANDMA3_REFERENCE.md`.
- **Bramka:** decyzja użytkownika + zgoda na zapis testowy w showfile ABE.
- **Zależności:** brak (implementacja po decyzjach).

### ABE-T15 — Regresja MA3 2.5: `position_derived` zawiesza Build All
- **Status:** DONE (silnik); przycisk „Build everything” w GUI i ustawienie referencji 2.23/2.24 dla stref Z02–Z07 czeka na użytkownika
- **Wynik (2026-10-25) [FAKT]:** zakres Pan do wachlarzy (FAN IN/OUT, X, 3 FAN) pochodzi teraz z dwóch ręcznych presetów
  referencyjnych `2.23 PAN MAX REF` i `2.24 PAN MIN REF` (operator ustawia je na master grupie strefy, `/Merge`; ABE ich nie
  zapisuje). ABE przywołuje je, odczytuje Pan z programmera w stopniach (`Presets/PanReference.ts`,
  `Core/ProgrammerRead.ts` `ReadSelectionPhysical`) i buduje `Attribute "Pan" At <max> Thru <min>`; strefa bez referencji jest
  pomijana z komunikatem. Bez liczb w kodzie, bez `(Max Pan)`. Build All 2.5.1.1: `sections=13 executed=579 failed=0`;
  Verify All `PASS passed=666 failed=0` (w tym kontrola `CheckPanFan`: pierwsza fixtura FAN IN = max, ostatnia = min, FAN OUT
  odwrotnie); drugi Build All = identyczny snapshot. Testy jednostkowe 29/29.
- **Niezweryfikowane:** referencje ustawione tylko dla Z01 (testowo 100°/0° na 1001–1003 — do nadpisania wartościami eventu);
  X i 3 FAN zbudowane, ale bez odczytu wartości po przywołaniu; GUI nieklikane po zmianie.
- **Uwagi:** odkryte 2026-10-25 na MA3 2.5.1.1. Komenda `Attribute "Pan" At Absolute Physical (Max Pan) Thru (Min Pan)`
  (FAN IN/OUT, `X_*` w `Presets/Position.ts`) nie kończy się; Build All (tryb 40) i „Build everything” w GUI stają na
  `PRESET BUILD -> FAN IN LOW`, sekcje po `position_derived` nie są wykonywane (wcześniejszy „Build All = pusty diff”
  nie dowodził pełnego przebiegu). Szczegóły: `docs/GRANDMA3_REFERENCE.md` §10.4.
- **Cel:** znaleźć składnię 2.5 dającą ten sam zakres Pan (`Max Pan`→`Min Pan` rozłożone po selekcji) albo wyliczać wartości w
  kodzie; Build All ma przechodzić całość.
- **Kryteria akceptacji:** Build All (tryb 40) kończy się `sections=13 … failed=0`, Verify All PASS, drugi Build All = pusty
  `ma3_diff`.
- **Bramka:** próby komend, które mogą zawiesić konsolę — tylko z kimś przy MA3 (ewentualny dialog do zamknięcia).
- **Zależności:** brak.

### ABE-T16 — Color picker (presety Color per strefa + makra klikania)
- **Status:** WAITING-MA3 (silnik gotowy; layout i efekty koloru dalej)
- **Cel:** dla każdej strefy dedykowane presety Color (`4.<id*100+1>` wybrany, `+2` fx; bump/flash później), do których
  makra klikania kopiują globalny kolor (`Copy Preset` + Label + Assign Appearance). Efekty koloru mają być relatywne
  (odwołują się do presetów strefy), nie osobne na każde combo.
- **Wynik (2026-10-25) [FAKT]:** sekcja `color_picker`: run `executed=295 failed=0` (7 stref + 288 makr), `ma3_diff`: Color 18->32,
  Macros 8->296; verify `344/0` (istnienie, nazwy, RGB, zgodność RGB z kolorem z appearance); kontrola negatywna (zły appearance)
  daje FAIL; drugi przebieg = identyczny snapshot; Verify All `PASS passed=1095 failed=0`; testy jednostkowe 44/44.
  Pliki: `Presets/ColorPicker.ts`, `Sections/ColorPicker.ts`, `Sections/Checks.ts`, `Presets/Numbers.ts`, `tests/unit/color-picker.test.ts`.
- **Zmiana (2026-10-25, po uwagach użytkownika):** FX Color jest globalny: makra FX tylko „wszystkie strefy” (18); makra koloru
  wybranego per strefa + wszystkie (144); razem 162 makra, 126 dawnych makr FX per strefa usunięto (`Macros` 296 -> 170).
- **Przebudowa wg starego TSZ Color Picker (2026-10-25) [FAKT]:** kolor wybrany per strefa to sekwencje `zone.start+400+kolor`
  (126; stan aktywny/nieaktywny z appearance sekwencji i cue, CueFade 1 s, kolejny kolor wyłącza poprzedni), „wszystkie strefy” =
  18 makr `Go Sequence`, FX Color = 18 makr globalnych zmieniających własny appearance. Dawne makra per strefa (126) i sekwencje
  bazowe `zone.start+300` (7) usunięte; `Macros` 44, `Sequences` 215; appearance nieaktywne 201–218 (`color_appearance`).
  Run `color_picker` `169/0`, verify `776/0`, `fx_color` run `42/0`; Verify All `PASS passed=1881 failed=0`; testy 52/52.
  Test na żywo: `Go Sequence 1403` wykonał Copy/Label/Assign Appearance, `Go Sequence 1412` wyłączył 1403, makro 73 poprawnie zamieniło appearance.
- **Efekty koloru, sekcja `fx_color` (2026-10-25) [FAKT]:** grupa GRID strefy (Z06: dwie linie na `DOMAIN 1/2 GRID` 6011 + 6014), kroki
  `4.<id>01 -> 4.<id>02`, 6 kształtów jak w Dimmer + sekwencja koloru bazowego per strefa (`zone.start+300`): run `executed=49 failed=0`,
  verify `362/0`, drugi przebieg = pusty `ma3_diff`, Sequences 47 -> 96; eksport XML: kroki wskazują obiekty presetów (referencje).
  Verify All `PASS passed=1331 failed=0`; testy jednostkowe 50/50. Pliki: `Presets/ColorEffects.ts`, `Groups/GridGroups.ts`,
  `Presets/EffectRecipes.ts` (wiele linii receptury), `Sections/ColorPicker.ts`, `Sections/Checks.ts`, `tests/unit/color-effects.test.ts`.
- **Layout koloru (2026-10-25) [FAKT]:** sekcja `color_layout` wypełniła pusty layout 10 „COLOR PICKER”: run `171/0`, brak odmów w System
  Monitor, eksport XML: 162 x `Go+` + 9 etykiet, 36 makr + 126 sekwencji; verify `2/0`; Verify All `PASS passed=1883 failed=0`; testy 56/56.
  Parametr `rebuild` chroni ręcznie ułożony layout przed nadpisaniem (domyślnie 0). Pliki: `Presets/ColorLayout.ts`, `Sections/ColorPicker.ts`,
  `Sections/Checks.ts`, `tests/unit/color-layout.test.ts`.
- **Obrazy przycisków (2026-10-25) [FAKT]:** appearance przycisków używają grafik ze starego pickera z biblioteki MA3 (okrąg, okrąg z gwiazdką,
  okrąg „FX”, strzałka „ALL”), tintowanych kolorem: `200+n`/`300+n`/`400+n`/`500+n`; import do puli Images 3.901–3.904 w `color_appearance`
  (4 importy OK, 72 `Assign Image` OK); sekwencja 1403 ma wygląd „ABE Red off” i cue „ABE Red selected” (eksport XML). Verify All
  `PASS passed=1883 failed=0`; testy 58/58. Pliki: `Presets/ColorImages.ts`, `Presets/ColorAppearance.ts`, `Presets/Numbers.ts`.
- **Niezweryfikowane:** wygląd efektów koloru na świetle po kliknięciu koloru, wygląd i działanie przycisków na layoucie (okiem), Build All (tryb 40) z nowymi
  sekcjami, bump/flash.
- **Dimmer też na GRID (2026-10-25) [FAKT]:** `fx_dimmer` run `42/0`, verify `324/0`; Verify All `PASS passed=1361 failed=0`; testy 51/51.
  Przełączanie linii GRID <-> LINEAR komendą `Assign Group <linear> At Sequence N Cue 1 Part 0.k` sprawdzone (kroki zostają, verify
  akceptuje oba warianty, `GRANDMA3_REFERENCE.md` §10.7).
- **Później (zgłoszone przez użytkownika):** nakładka edycji MAtricks efektów z przyciskiem przełączającym selekcję GRID <-> LINEAR
  (bez zajmowania miejsca w colorpickerze i efektach). Mechanizm przełączania jest gotowy do użycia w tej nakładce.
- **Bramka:** layouty (osobne zadanie) i zgoda na kolejne zapisy w showfile.

## Backlog (wstrzymane — wymagają decyzji użytkownika, nie są wymaganiami)

- **Color:** nie jest zatwierdzonym wymaganiem (brak w R1–R4); do planowania dopiero po decyzji użytkownika.
- **O1 (`docs/REQUIREMENTS.md`):** przeznaczenie nieużywanego poolu presetów 4.x.
- **O2 (`docs/REQUIREMENTS.md`):** schemat nazw presetów a typ fixture (`GetFixtureLabel` używa nazwy strefy).
- **ABE_Debug 19–31:** strefy/fixtury zakodowane na stałe w funkcjach testowych — parametryzacja do rozważenia.
### ABE-T12 — Szerokości kolumn w oknie SECTIONS (backlog, nie pilne)
- **Status:** WAITING-MA3
- **Uwagi:** wybrano wariant 1 (zagnieżdżony grid na wiersz); do sprawdzenia na MA3.
- **Cel:** kolumny (wynik, RUN, VERIFY, DETAILS) dopasowane do treści; nazwa sekcji zajmuje resztę szerokości.
- **Stan (2026-10-15) [FAKT]:** teraz wszystkie kolumny mają równą szerokość (działa). Próby ustawienia `SizePolicy` na
  komórkach gridu (`grid[c][r]`) dwa razy zostawiły okno SECTIONS czarne (bez błędu w logu); po cofnięciu działa.
  Sonda: `grid[c][r]` zwraca komórki tylko dla kolumny 1 (14 wierszy) i kolumny 2 (wiersze 1–5); kolumny 3–5 nie są
  dostępne przez `grid[c][r]`, mimo że przyciski są widoczne. Zapis `SizePolicy` na istniejącej komórce czyta się
  poprawnie (`Stretch`), ale całe okno się wtedy nie renderuje.
- **Wariant 1 (do zrobienia):** RUN/VERIFY/DETAILS w jednej komórce zewnętrznego gridu jako osobny, zagnieżdżony grid
  na wiersz; jego kolumny ustawiane `SizePolicy`. Najpierw sonda read-only zagnieżdżonego gridu na MA3.
- **Bramka:** zgoda na każdy deploy; test przez okno SECTIONS (potwierdza użytkownik).
