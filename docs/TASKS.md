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

Zakończone zadania (7) przeniesione do [TASKS-archive.md](TASKS-archive.md).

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

### ABE-T13 — Analiza starego showfile'a (`Show_do_inspiracji`) → analiza lokalna (dokument nieopublikowany)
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

### ABE-T17 — Profil show, krok 1: konfigurowalna paleta kolorów (silnik)
- **Status:** DONE na żywo (weryfikacja 2026-11-05; błąd numeracji makr naprawiony w ABE-T18)
- **Cel:** paleta 1–36 kolorów zamiast sztywnych 18 (D22), ochrona ręcznego dostrojenia (`color` param `overwrite`, domyślnie 0).
- **Wynik (2026-11-05) [FAKT]:** deploy OK; Verify All `PASS passed=1883 failed=0` (identycznie jak przed zmianą); plan `color` z paletą
  3 kolorów = `Store Preset 4.1..4.3`, `overwrite=0` -> 0 kroków dla istniejących, `overwrite=1` -> 21 kroków; po powrocie do domyślnej
  `4.1..4.18`, 0 kroków. `npm run test` i `npm run typecheck` bez błędów. Pliki: `Presets/Palette.ts`, `Presets/Definitions.ts`,
  `Presets/Numbers.ts`, `Presets/Color.ts`, `Presets/ColorPicker.ts`, `Sections/Builtin.ts`, `Sections/Checks.ts`, `tests/unit/palette.test.ts`.
- **Weryfikacja na żywo (2026-11-05) [FAKT]:** paleta 24: `color` 42/0, `color_picker` 223/0, Verify All 2135/0. Po zmniejszeniu palety sprzątane
  są makra i sekwencje pickera (`RemoveStalePickerSequences`, po nazwie `<strefa> COL `); presety Color i Appearance zostają celowo.
- **Znany błąd (naprawiony w T18):** przejście palety przez 20 kolorów przenosiło makra FX 70+n <-> 100+n, kasowało je i kafelki layoutu 10.
- **Niezweryfikowane:** ręczne dostrojenie + `Store /Merge`, limit długości user var [TEST]; `repair` layoutu dopisuje wszystkie 36 przycisków.
- **Dalej (osobne zadania):** profile wydarzeń + wyłączanie rodzin/stref per lampa w layoutach; zwarta sekcja Color FX.

### ABE-T18 — Profil show, krok 2: edytor palety w GUI + stałe numery makr koloru
- **Status:** WAITING-USER (kod wdrożony i zweryfikowany przez most; GUI czeka na oględziny użytkownika w MA3)
- **Cel:** (1) numer makra zależy tylko od koloru, nie od rozmiaru palety; (2) strona `COLOUR PALETTE >` w `UI/Shell.ts`.
- **Numeracja [FAKT]:** ALL COLOR `50+n` (n<=20), `150+n` (n 21..36); FX zawsze `70+n`. Istniejące makra (paleta 18) się nie ruszają.
- **Wynik (2026-11-05) [FAKT]:** `npm run typecheck` czysty, testy 70/70. Na żywo: paleta 18 -> `color_picker` executed=169/0, makra 44 i sekwencje 215
  bez zmian; 18->21 (przejście przez 20): dodano 27 obiektów (makra 69,70,89,90,91,171 + 21 sekwencji), usunięto 0; 21->18: usunięto dokładnie te 27;
  Verify All `PASS passed=1886 failed=0`. Pliki: `Presets/Numbers.ts`, `Presets/ColorPicker.ts`, `Presets/Palette.ts`, `UI/Shell.ts`, `tests/unit/palette.test.ts`.
- **Niezweryfikowane [TEST]:** wygląd i działanie strony GUI (SAVE, SAVE & BUILD, APPLY COUNT, RESET), `SetGlobalVar "X" ""` jako reset; layout 10
  nie rośnie dla kolorów 19+ bez `rebuild` (kasuje ręczne poprawki; tylko za zgodą).

## Backlog (wstrzymane — wymagają decyzji użytkownika, nie są wymaganiami)

- **Color:** nie jest zatwierdzonym wymaganiem (brak w R1–R4); do planowania dopiero po decyzji użytkownika.
- **O1 (`docs/REQUIREMENTS.md`):** przeznaczenie nieużywanego poolu presetów 4.x.
- **O2 (`docs/REQUIREMENTS.md`):** schemat nazw presetów a typ fixture (`GetFixtureLabel` używa nazwy strefy).
- **ABE_Debug 19–31:** strefy/fixtury zakodowane na stałe w funkcjach testowych — parametryzacja do rozważenia.
### ABE-T19 — GUI: szybkie otwieranie, rozmiar okna, szerokości kolumn (WAITING-USER: niezacommitowane)
- **Zrobione i potwierdzone przez użytkownika na MA3:** patch czytany leniwie (okno otwiera się bez `DiscoverPatch`, odczyt przy pierwszej akcji);
  przyciski SIZE -/+ (zmienne `ABE_UI_Width/Height`, 600..1900 x 400..1000); szerokości kolumn SECTIONS/paleta/szczegóły przez `grid[2][kolumna]`
  (`SetColumnWidths`, wyłącznik `ABE_UI_ColumnSizes=0`); układ strony palety (nagłówki kolumn, etykiety na kilka kolumn).
- **Kod (2026-11-05, wdrożony `ma3_deploy` OK; Verify All `FAIL 1883/3` — 3 wpisy rejestru Color 4.19-4.21 bez presetów w puli, niezwiązane z GUI):** rozmiar okna grup z `ABE_UI_Width/Height` (nowy `UI/WindowSize.ts`, współdzielony z Shell); `EnsurePatch()` w `UI/Shell.ts`
  przerywa akcje (BUILD/VERIFY EVERYTHING, RUN/VERIFY/PLAN, budowa palety) przy niepoprawnym patchu. `npm run typecheck` czysty, testy 70/70.
- **Stały fix rejestru palety (2026-11-05) [FAKT]:** `RegisterGlobalColorPresets` wyrejestrowuje wpisy `4.<N+1>..4.36` (`Core/Registry.ts` `UnregisterObjectsByNumbers`,
  `Presets/Palette.ts` `GetStalePaletteRegistryNumbers`); presety w puli nietknięte. Na żywo: usunięto 3 wpisy, Verify All `PASS 1883/0`; testy 71/71.
  Layout 10 nie kurczy się sam przy mniejszej liczbie stref (budowany tylko w pusty layout; przebudowa = `rebuild`, kasuje ręczne zmiany).
- **Potwierdzone przez użytkownika (2026-11-05):** okno grup ma ten sam rozmiar co Shell. Niezweryfikowane [TEST]: przypadek niepoprawnego patchu (tylko przegląd kodu).
### ABE-T20 — Synchronizacja layoutów z liczbą stref i kolorów (wspólny mechanizm dla wszystkich layoutów)
- **Status:** TODO (wymaganie zgłoszone przez użytkownika 2026-11-05; plan i implementacja w osobnej sesji)
- **Wymaganie:** rozmiar layoutu ma odpowiadać temu, co realnie potrzebne: kolumny = liczba kolorów/kształtów/presetów, wiersze = liczba stref.
  Ten sam mechanizm dla layoutów COLOR (10), POS, DIM, MOVE FX, DIM FX, COLOR FX, GOBO, ZOOM itd.
- **Ustalone z użytkownikiem:** gdy znika strefa ze środka listy, wiersze się zasuwają (bez luki). Reszta niżej to propozycja do zatwierdzenia.
- **Propozycja:** wspólna warstwa „layout sync” zamiast `rebuild`: plan layoutu (wiersze × kolumny) porównywany z zawartością layoutu; dopisuje
  brakujące kafelki, usuwa kafelki bez obiektu lub poza planem, zasuwa wiersze po usuniętej strefie; nie rusza pozostałych kafelków. Do rozstrzygnięcia:
  co z ręcznie przesuniętymi kafelkami w zasuwanych wierszach; sprzątanie sekwencji/makr usuniętej strefy; kolejność wprowadzania (najpierw COLOR jako wzór).
- **Bramka:** zatwierdzenie planu (tryb plan), zgoda na zapisy w showfile.
- **Zależności:** brak (punkt wyjścia: `Presets/ColorLayout.ts`, `Sections/ColorPicker.ts`).

### ABE-T12 — Szerokości kolumn w oknie SECTIONS (ROZWIĄZANE w T19 przez `grid[2][kolumna]`)
- **Status:** DONE (zob. T19)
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
