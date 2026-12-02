# TASKS — kolejka zadań ABE Showfile Framework

> Kolejka zadań dla automatycznej pętli rozwoju. Przegląd 2026-12-02: kod opisanych zadań jest w `main`
> (merge `9b7e672`); dopiski „niezacommitowane” w starszych wpisach są historyczne. Statusy dotyczące konsoli
> nie były ponownie sprawdzane. `MORNING_CHECKLIST.md`, `NIGHT_LOG.md`, `PRESELECT_ANALYSIS.md` i
> `REGRESSION_LAST.md` to pliki lokalne, nieobecne w repozytorium.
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

## Kontekst (historyczny, stan na 2026-10-10; aktualny stan: `CURRENT_STATUS.md`)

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

### ABE-T26b — PRESELECT (wariant C) + impact looki
- **Status:** WAITING-USER (zbudowane i zweryfikowane na konsoli; lampy czekają na użytkownika)
- **Cel:** layouty lustrzane 110–115 (kafelki-makra wybierają bez odpalania), layout sterujący 116: TAKE, COMBINE, CLEAR, SAVE/LOOK TAKE/LOOK ADD (8 slotów). Decyzje użytkownika 2026-11-06: TAKE i COMBINE osobno; wszystkie layouty naraz; stary system może współistnieć.
- **Wynik (2026-11-06) [FAKT]:** `preselect` zbudowany, `preselect:verify` executed=33 failed=0; dispatch makro → wtyczka (`ABE_Preselect` + `Call Plugin 1`) działa (CLEAR, kafelek 5001, SAVE 1 w sysmon); testy 131/131, typecheck czysty. Przycisk `PRESELECT BUILD` w głównym oknie (`UI/Shell.ts`). Pliki: `Presets/Preselect*.ts`, `Sections/Preselect.ts`, `Debug/PreselectProbe.ts`, `docs/GRANDMA3_REFERENCE.md` §14–15.
- **Niezweryfikowane [TEST]:** TAKE/COMBINE/LOOK na lampach, CueFade przy Goto, wygląd czerwieni; looki bez masterów PB; brak CAPTURE. Lista na rano: `docs/MORNING_CHECKLIST.md`.
- **Dalej:** layout ALL-RIG „RIG Group…” (kombinacje Dim+Move, wspólny speed master 3.3).

### ABE-T27 — kolejka porządków i rozszerzeń PRESELECT (zlecone 2026-11-06, zgoda użytkownika na samodzielne rozwiązanie)
- **T27a:** mastery playbacku w looku. Status: DONE w kodzie i wdrożone (2026-11-06, WAITING-USER: recall na lampach). [FAKT] `executor:GetFader({})` czyta 0..100, zapis komendą `Fader <nr> At <wartość>` (GRANDMA3_REFERENCE §16); SAVE zapisuje mastery executorów z fader (na tym showfile: 201, 203, 208 → `masterów=3`), LOOK TAKE/ADD ustawia je (wyłącznik `ABE_PreselMasters=0`). Recall na lampach [TEST].
- **T27b:** CAPTURE. Status: DONE w kodzie i wdrożone (2026-11-06, WAITING-USER). Makro `CAPTURE` (6904, layout 116) czyta `Sequence.CurrentCue` (non-nil = działa) dla sekwencji layoutów 10-15, ustawia wybory i wygląd kafelków (opcjonalnie slot looku przez arg). `preselect:verify` executed=34 failed=0; na konsoli: capture zwrócił 15 wyborów. [HIPOTEZA/TEST] czy `CurrentCue` zeruje się po `Off Sequence` — porównać z faktycznym stanem lamp. Sonda: ABE_Debug=47 (`Debug/ExecutorProbe.ts`, read-only).
- **T27c:** MOVE FX +600 → +700 (BEAM/OPT zostaje +600). Status: DONE (2026-11-06, WAITING-USER: oględziny layoutu 14). [FAKT] `fx_move` run executed=45 failed=0, `layout_move_fx` run executed=51 failed=0, `:verify` 8/0; layout 14 zsynchronizowany (45 starych kafelków usunięte, 45 nowych dodanych, `legacySequence` w `MoveFxLayout.ts` czyści stare numery). Usunięto po snapshocie `snap-20261105-232204-pre-T27c.json` osierocone 4604..4609 i 5604..5609 (nazwy "FX Z04/Z05 Move …"); x601..x603 zostały jako OPT. Do zrobienia: PRESELECT layout 114 odbija stare sekwencje — przebuduj sekcją `preselect` z parametrem rebuild (kasuje ręczne zmiany layoutu 114).
- **T27d:** porządki: skrócenie listy kandydatów w `Debug/LayoutProbe.ts`, duplikat nazwy makra 302 „STOP ALL#2”. Status: DONE w kodzie (2026-11-06, niewdrożone)

### ABE-T29 — PRESELECT: fade przy TAKE, PREVIEW, eksport/import looków (2026-11-06)
- **Status:** DONE w kodzie (WAITING-USER: lampy). Czysta logika w `Presets/Preselect.ts` (`ABEPickFade`, `PickFadeSeconds`, `ZoneFromSequenceName`, `FormatPreview`, `FormatLookExport`/`ParseLookExport`), wykonanie w `PreselectExec.ts`; testy w `tests/unit/preselect.test.ts` (145/145).
- **Fade:** TAKE, COMBINE i LOOK TAKE/ADD przed każdym `Goto` zapisują `Set Sequence N Cue c Property "CueFade" "<s>"` z ustawień fade layoutu (`ABE_Fade_L<n>` lub default); gdy nic nie ustawiono — nic nie piszą. Wyjątek koła kolorów: layouty 10 i 12, strefa z `ABE_FadeNoCol_Zxx=1` → 0 s (strefa z numeru "Zxx" w nazwie sekwencji). Wyłącznik: `SetGlobalVar "ABE_PreselFade" "0"`. [TEST] czy `Goto` respektuje CueFade.
- **PREVIEW (makro 6905):** wypisuje wybory do Echo (`[ABE] PRESELECT PREVIEW ...`) i do `ABE_PreselPreview`. Ograniczenie: etykiety elementu layoutu nie zmieniam w locie (brak potwierdzonego API), więc nie ma żywego kafelka tekstowego.
- **EXPORT LOOKS (6906) / IMPORT LOOKS (6907):** eksport zawsze wypisuje linie `[ABE] LOOKEXPORT LOOK <slot> <tekst>` do logu; dodatkowo próbuje zapisać `C:/ProgramData/ABE_MA3_Bridge/presel_looks.txt` przez `io` w osłonie `pcall`-style (try/catch) — `io.open` w wtyczce MA3 działa [FAKT, 2026-11-06: plik zapisany i odczytany przez IMPORT]. Import czyta ten plik; bez niego import ręczny: `SetGlobalVar "ABE_PreselLook_<n>" "<tekst>"` (to jest sprawdzona droga).
  - Przyczyna [FAKT]: trzy makra STOP ALL (301 DIM, 302 COL, 303 MOVE; `FxLayout.ts`) miały tę samą nazwę „STOP ALL”, MA3 dopisał „#2”. Fix: nazwa = „STOP ALL ” + nazwa layoutu (`config.layoutName`).
  - [TEST]: istniejące makra zmienią nazwę dopiero po ponownym zbudowaniu sekcji FX (czy `Label Macro` nadpisze „STOP ALL#2”, niezweryfikowane).
  - `LayoutProbe.ts` `ProbeActionValues`: kandydaci przycięci do Go+, Go-, Off, Pause + „Load” jako kontrola negatywna.

## Backlog (wstrzymane — wymagają decyzji użytkownika, nie są wymaganiami)

- **Color:** (nieaktualne) zatwierdzony jako R5 i zaimplementowany (D22, ABE-T08, ABE-T16–T18).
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
- **Status:** IN_PROGRESS — layout COLOR (10) zrobiony i sprawdzony na MA3 (2026-11-05); zostają kolejne layouty (powstaną z tym mechanizmem), kasowanie sekwencji/makr usuniętej strefy poza pickerem, oględziny użytkownika
- **Zrobione (2026-11-05, wdrożone, niezacommitowane):** `Presets/LayoutSync.ts` (czysty `DiffLayout`: dodaj/przesuń/usuń etykiety; kafelki poza siatką 50 px i obiekty spoza planu nietknięte),
  `ExecuteColorLayoutSync` + `ReadColorLayoutElements` w `Presets/ColorLayout.ts`; zbudowany layout jest synchronizowany zamiast „nie nadpisuję”, `rebuild` zostaje, `repair` usunięty;
  paleta (Shell) zawsze synchronizuje layout. Testy 78/78, Verify All `PASS 1883/0`. Sonda `ABE_Debug=44` (`Debug/LayoutProbe.ts`, read-only).
- **Sprawdzone na żywo [FAKT]:** celowo rozjechany layout (kafelek przesunięty na siatce, usunięta etykieta, dodatkowy pusty element) wrócił do planu: add/move/remove wykonane, `failed=0`;
  `Delete Layout 10.k /NoConfirm` pojedynczego elementu działa; `Set Layout 10.k posx/posy` na istniejącym elemencie działa; pułapka: `Get(el,"POSY")` zwraca ujemne współrzędne zawinięte do 16 bitów (-300 → 65236), obsłużone w `ReadNumber`.
- **Niesprawdzone [TEST]:** zmiana liczby stref/kolorów na żywo (paleta 18→21→18 przez GUI); etykieta dodana ręcznie przez `Set … 'CustomTextText'` na pustym elemencie nie zachowała tekstu (build ustawia ją poprawnie).
- **Wymaganie:** rozmiar layoutu ma odpowiadać temu, co realnie potrzebne: kolumny = liczba kolorów/kształtów/presetów, wiersze = liczba stref.
  Ten sam mechanizm dla layoutów COLOR (10), POS, DIM, MOVE FX, DIM FX, COLOR FX, GOBO, ZOOM itd.
- **Ustalone z użytkownikiem:** gdy znika strefa ze środka listy, wiersze się zasuwają (bez luki). Reszta niżej to propozycja do zatwierdzenia.
- **Propozycja:** wspólna warstwa „layout sync” zamiast `rebuild`: plan layoutu (wiersze × kolumny) porównywany z zawartością layoutu; dopisuje
  brakujące kafelki, usuwa kafelki bez obiektu lub poza planem, zasuwa wiersze po usuniętej strefie; nie rusza pozostałych kafelków. Do rozstrzygnięcia:
  co z ręcznie przesuniętymi kafelkami w zasuwanych wierszach; sprzątanie sekwencji/makr usuniętej strefy; kolejność wprowadzania (najpierw COLOR jako wzór).
- **Bramka:** zatwierdzenie planu (tryb plan), zgoda na zapisy w showfile.
- **Zależności:** brak (punkt wyjścia: `Presets/ColorLayout.ts`, `Sections/ColorPicker.ts`).

### ABE-T21 — Macierz strefa × layout w GUI (selektor jak w starym showfile)
- **Status:** IN_PROGRESS — wdrożone, strona macierzy otwiera się (potwierdził użytkownik); działanie APPLY na MA3 (3 testy niżej) niesprawdzone
- **Zakres:** strona `LAYOUT MATRIX >` w Shell: wiersze = strefy (`LoadZones`), kolumny = DIM FX, COL, COL FX, POS, POS FX, BEAM/OPT; `[X]`/`[ ]` + APPLY / ALL ON / BACK.
  Stan w global vars `ABE_Fam_Z<id>_<KOD>` ("0" = wyłączona, brak = włączona). Działają dziś tylko COL (wiersze stref w layoucie 10) i COL FX (wiersz FX COLOR, widoczny gdy ≥1 strefa ma COLFX);
  pozostałe kolumny są zapisywane (oznaczone `*`), bo ich layouty jeszcze nie istnieją. Prawe kolumny starego layoutu (PMG, DIM DEFAULT, AUTO POS, GEN Layouts) poza zakresem.
- **Kod:** `Presets/LayoutFamilies.ts` (czysta logika), `Core/FamilyState.ts` (global vars), `DiffLayout(plan, current, retire)` usuwa kafelki wyłączonych stref wszędzie, gdzie leżą,
  `ColorLayout.ts` (`GetColorLayoutSelection`, `BuildColorLayoutRetired`, `ComputeColorLayoutDiff`), `UI/Shell.ts`. Testy: `tests/unit/layout-families.test.ts`.
- **Do sprawdzenia [TEST]:** na MA3 wyłączyć COL dla strefy → APPLY → wiersz znika i reszta się zasuwa; włączyć → wraca; wyłączenie COLFX wszystkich stref chowa wiersz FX COLOR.
- **Bramka:** zgoda na `ma3_deploy` w sesji.
- **Zależności:** T20.

### ABE-T22 — Wspólny silnik layoutów + layouty DIM FX (11) i COL FX (12)
- **Status:** IN_PROGRESS — wdrożone 2026-11-05; Verify All PASS passed=2020 failed=0; czeka na oględziny użytkownika (ikony, wygląd) i ustawienie executorów speed masterów
- **Stan 2026-11-05:** zestawy po 7 efektów. DIM (sekwencje start+200+slot): WAVE, CENTER (XWings 2), EVEN_ODD (XGroup 2), BOUNCE (PhaseTo -180), BREATHE (Sine 1/2, wolny), PUNCH (Ramp Down, szybki), CHASE. COL (start+300+slot): SINE, CENTER, PWM (Snap 1/2), SNAP, CHASE, SNAP_EO, BREATHE. Slot 8 wycofany (build kasuje stare „FX …” 8). Speed mastery `Master 3.1 "DIM FX"`, `3.2 "COL FX"` tworzone przez build; każda sekwencja dostaje `Assign Master 3.n At Sequence S "SpeedMaster"` (komenda przyjęta; **[TEST]** czy fader faktycznie zmienia tempo, executory na fader ustawia użytkownik). **[HIPOTEZA]** PWM = Snap 1/2 i Bounce = PhaseTo -180 wyglądają tak, jak zakładamy. Ikony: nowe klucze INSIDE_OUT, ODD_EVEN, LEFT_RIGHT, SNAP2 (dołączone po STOP). Uwaga: przy przebudowie ze starego zestawu `fx_color` trzeba było uruchomić dwa razy (kolizja nazw `#2` ze starymi sekwencjami).
- **Zakres:** `Presets/LayoutEngine.ts` (geometria, komendy, odczyt, build/sync — wyciągnięte z `ColorLayout.ts`, zachowanie layoutu 10 bez zmian), `Presets/FxLayout.ts` + `FxLayoutConfigs.ts` (wiersze FX),
  `Sections/FxLayouts.ts` (sekcje `layout_dim_fx`, `layout_col_fx` z parametrem `rebuild`), `CheckFxLayout` w `Checks.ts`. Numery: layout 11 DIM FX, 12 COL FX (13 POS, 14 POS FX, 15 BEAM/OPT zarezerwowane); makra `300 + id*10 + {1 bulb, 2 stop dim, 3 stop col}`, 301/302 STOP ALL.
  Wiersz: `[etykieta strefy] [FULL] [6 kształtów] [STOP]`, nagłówek `[ALL] … [STOP ALL]`. Strefy filtruje macierz T21 (kolumny DIM FX / COL FX).
- **Założenia [HIPOTEZA/TEST]:** komenda `Off Sequence a + b + c` w makrze; makro FULL = `Group …` + `At Preset 1.11`; ikony z biblioteki użytkownika (tsz_sine, sine2, saw, snap_on, step2, step4, dimmer, stop) w obrazach 3.921+ i wyglądach 601+/651+; Ramp Up ma zastępczą ikonę (trójkąt). Kalkulator (otwarcie edytora) pominięty — API niezweryfikowane.
- **Bramka:** zgoda na `ma3_deploy` i na zapis (makra 301–393, layouty 11/12).
- **Zależności:** T20, T21.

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

### T22 — dopisek 2026-11-05 (przełącznik dimmera, EDIT)
- DIM FX: kolumna 0 = sekwencja przełącznika (seq start+190, cue 1 ON = Preset 1.11, cue 2 OFF = Preset 1.1); makro BULB wycofane. COL FX nie ma przełącznika. [TEST] czy OFF faktycznie gasi lampy przy aktywnych efektach (ten sam priorytet) oraz forma `Cue 2 Part 1.g` — komendy przyjęte, efekt do oceny na świetle.
- ~~Makra EDIT per efekt~~ odrzucone (otwierały standardowy edytor MA3). Zamiast tego JEDEN przycisk **FX EDIT** w nagłówku layoutu (obok STOP ALL): makro 3390 (DIM) / 3590 (COL), linia `Call Plugin <nr> 'EDITFX:` z `AddToCmdline=Yes`, `Execute=No`. Klik efektu dopisuje `Sequence N`, Enter woła plugin, który otwiera własne okno (`UI/FxEditor.ts`): ± dla Phase from/to, Block, Group, Wings, Shuffle (X i Y) oraz Speed; zapis do linii receptury + `Cook`; "ALL ZONES" = ten sam efekt we wszystkich strefach.
- [FAKT] zweryfikowane na MA3: argument cmdline dochodzi do `Main` jako arg2 (string); Get/Set właściwości linii receptury działa (jawne self); makro zapisuje `AddToCmdline=Yes`, `Execute=No`; `Call Plugin 1 'EDITFX: Sequence 1301'` otwiera okno i loguje wartości. Plugin wołany po NUMERZE (nazwa z myślnikami jest rozbijana przez parser); numer wyznaczany przy budowie makra. W wartości `Set ... Property "Command"` apostrof w `'...'` nie jest escape'owany przez `''` — linia z apostrofem idzie w cudzysłowach.
- [TEST] (oko użytkownika): wygląd okna, faktyczne wpisanie tekstu do linii poleceń po kliknięciu makra i dopisanie "Sequence N" po kliknięciu efektu w layoucie; Group/Wings/Shuffle/Speed i ALL ZONES w oknie.
- Stare makra EDIT 3400–3499/3600–3699 usunięte; ich kafelki wycofywane z layoutów (`legacyEditBase`).
- Brak jeszcze: cue "ring" dla stref pikselowych.
- Weryfikacja: 94/94 testów, typecheck czysty, deploy, layout_dim_fx/layout_col_fx failed=0 (layout zgodny z planem), Verify All PASS 2008/0.

### ABE-T23 — Layout POS (13) — 2026-11-05
- **Zrobione:** wiersz = strefa z Pan+Tilt (filtr macierzy T21, kolumna POS), 10 przycisków: STRAIGHT, FAN IN, FAN OUT, CENTER, X, 3 FAN (po JEDNEJ sekwencji z 3 cue LOW/MID/HIGH = globalne presety 2.1–2.18) oraz BACKLIGHT, BACKLIGHT 2, SPECIAL 1, SPECIAL 2 (1 cue, presety 2.19–2.22). Sekwencje `start+500+slot` (slot 1–10), grupa GRID strefy + Preset 2.n, `OffWhenOverridden`, `PreferCueAppearance`. Kod: `Presets/PosLayout.ts`, sekcja `layout_pos` w `Sections/FxLayouts.ts`, `CheckPosLayout`, `LayoutFamilies` POS `implemented: true`.
- **[FAKT]** sonda 2026-11-05 (MA3 2.5.1.1): sekwencja 3-cue na presetach pozycji, Go+ zawija HIGH → LOW → MID; `Store Sequence N` działa tylko dla N w zakresie puli (99901 odrzucone, 9901 OK).
- **[TEST]** (oko użytkownika): wykluczanie rodzajów w strefie (`OffWhenOverridden`), faktyczne ruchy głowic, wygląd (przyciski mają nazwy; ikony dostarczy użytkownik ze starego showfile).
- Weryfikacja: 97/97 testów, typecheck, deploy, `layout_pos` 106/0, verify 52/0.
- **Ikony POS (2026-11-05):** `FxIcons.ts` (GetPosIcons, ImportPosIcons, numeracja 3.941+, appearances 700+), `PosLayout.ExecutePosAppearances`, kafelki bez nazw. Mapa ikon: `docs/ICONS.md`. Braki: ikona X i BACKLIGHT (zamienniki). [TEST] oko użytkownika; MA3: sekcja NIE zweryfikowana po poprawce (zob. raport sesji).

### ABE-T26 — Tryb PRESELECT + GO (nowe, z prośby użytkownika 2026-11-05) — TODO
- Uwaga 2026-12-02: tryb PRESELECT zbudowano jako ABE-T26b (WAITING-USER). Wpis poniżej to wcześniejsze ustalenia; zob. też „Uwagi z 2026-11-06” na końcu pliku.
- Dwa tryby globalne dla wszystkich presetów (kolor, efekty, POS): **NATYCHMIAST** (klik od razu włącza, jak teraz) albo **PRESELECT**: klik tylko zaznacza (kolejka), przycisk GO odpala wszystko naraz z FADE. Bezpośredni wybór wysokości przez `Goto Sequence N Cue c`.
- Do ustalenia: czy MA3 ma natywne „załaduj bez odpalenia” (nie zakładać); najpewniej kolejka w pluginie + jedna linia komend po GO. [TEST]
- [FAKT 2026-11-05] MA3 ma natywne `Load Sequence N Cue c` + `Go+ Loaded` (jedna komenda odpala wszystkie załadowane naraz), zob. GRANDMA3_REFERENCE 11.1. Zostaje do zaprojektowania: kafelki sekwencji w layoucie wołają Go+ bezpośrednio, więc PRESELECT wymaga przycisków-makr (`Load ...`) albo przełącznika trybu; `Goto Sequence N Cue c` dla bezpośredniego wyboru wysokości. [TEST] fade przy Go+ Loaded.
- [FAKT 2026-11-05] Akcja kafelka layoutu nie ma wartości „Load" (GRANDMA3_REFERENCE 11.2), więc przełączanie `Action` odpada. PRESELECT = osobne kafelki-makra (`Load Sequence N Cue c`) + makro GO (`Go+ Loaded`). Do sprawdzenia [TEST]: czy da się podmienić obiekt istniejącego elementu layoutu bez utraty pozycji.
- Wymagania dodane 2026-11-05: (a) czas fade ustawiany osobno w każdym layoucie, także poza PRESELECT (płynne przejścia pozycji i presetów); (b) lampy z kołem barw (color wheel) ignorują fade przy kolorze (obracające się koło wygląda źle); lista ustawiana ręcznie w konfiguracji GUI; (c) MOVE FX.
- [WYKONANE 2026-11-05, część fade] `Presets/FadeSettings.ts` (+ `Core/FadeState.ts`, `tests/unit/fade-settings.test.ts`), strona GUI `FADE >` w Shell, wpięte w budowę sekwencji layoutów 10 (kolor), 11 (przełącznik dimmera), 13 (POS). Zmienne `ABE_Fade_L<n>` i `ABE_FadeNoCol_Z<xx>`; wyjątek koła barw = CueFade 0 dla sekwencji koloru strefy. ZOSTAJE: wpięcie w sekwencje efektów (EffectRecipes, layouty 11/12 - kolor z wyjątkiem), layouty 14/15, sonda [TEST] z GRANDMA3_REFERENCE 13, uruchomienie RUN sekcji po zmianie fade.
- Stary show jako źródło MOVE FX: `reference/old-show/layouts/all_layouts.xml` (layout „PFX": per grupa wiersz [grupa][makro MATricks][10 sekwencji „Group B PFX n"][makro OFF]) i `gma3_library/datapools/sequences/ABE_TEST_all_sequences.xml`. 10 efektów (Circle, Eight, Pan Sine, Tilt Sine, Pan Snap, Tilt Snap, Tilt+ Sine, FlyIn, FlyOut + stop) to phasery Pan/Tilt z `RelPreset` z puli „FX Generic" (np. `01 Circle`, `02 Eight`, `07 Tilt+ Sine`). W MA3 2.5 FX Generic odpadł (zob. migracja 2.5), więc MOVE FX trzeba odtworzyć jako receptury phasera na GRID (jak `EffectRecipes.ts`), a nie importem.

### ABE-T25 — MOVE FX = layout 14 POS FX (2026-11-05) — kod gotowy, NIE wdrożone
- Uwaga 2026-12-02: nagłówek jest nieaktualny — ABE-T27c [FAKT] opisuje późniejsze uruchomienie `fx_move` i `layout_move_fx` na konsoli (numeracja przeniesiona na +700, nie +600). Ocena na lampach nadal otwarta.
- **Zrobione (kod + testy, bez deployu):** 9 efektów Pan/Tilt jako receptury phasera na GRID strefy (jak DIM/COL FX): Circle (Shape 14), Eight (16), Pan Sine (1), Tilt Sine (1), Pan Snap (5), Tilt Snap (5), Tilt+ Sine (18 Relative Sine), Fly In (20), Fly Out (19). Kroki: Pan = Preset 2.23 -> 2.24 (referencje Pan), Tilt = 2.1 -> 2.3 (STRAIGHT LOW/UP); Circle/Eight/Fly na referencjach Pan. Numeracja: sekwencje `start+600+slot` (601–609), makra STOP `300+id*10+4`, STOP ALL 303, Master 3.3 "MOVE FX", layout 14 "POS FX" (rodzina POSFX `implemented: true`). Wiersze = strefy z Pan+Tilt (jak POS). Fade layoutu 14 podpięty (`ResolveCueFade` / `BuildCueFadeCommands` na Cue 1). Brak makra FX EDIT i przełącznika dimmera.
- **Kod:** `Presets/MoveFx.ts` (kształty, plan, komendy, executor), `Presets/MoveFxLayout.ts` (config `MOVE_FX_LAYOUT`, plan/diff przez silnik `FxLayout`), `Sections/MoveFxLayouts.ts` (sekcje `fx_move`, `layout_move_fx`), stałe w `Numbers.ts`, klucze ikon w `FxIcons.ts`, `Builtin.ts` (rejestracja). Testy: `tests/unit/move-fx.test.ts`.
- **[HIPOTEZA]/[TEST] na konsoli:** czy Circle/Eight ruszają też Tilt przy krokach Pan (inaczej zmienić kroki na parę presetów z Pan+Tilt); kierunek Fly In/Out (19/20); Relative Sine jako "Tilt+ Sine"; kroki Tilt 2.1->2.3 faktycznie różnią się Tilt; `OffWhenOverridden` między efektami strefy; amplituda/prędkość (30 BPM, snap 60). Stary show miał też warianty "unison" (faza 180 dla wszystkich) — pominięte (9 efektów z listy użytkownika). Ikony Circle/Eight/Fly: domyślna (STEP4).

### ABE-T24 — Layout BEAM/OPT (15) — 2026-11-05
- **Status:** IN_PROGRESS — kod + testy gotowe (118/118, typecheck czysty); NIE wdrożone, NIE sprawdzone na MA3.
- Uwaga 2026-12-02: ABE-T27c i `USER_GUIDE.md` sugerują, że layout 15 został później zbudowany, ale brak zapisanego wyniku `layout_opt` run/verify — do potwierdzenia na konsoli.
- **Ustalone z kodu [FAKT]:** presety optyki są LOKALNE dla strefy, nie globalne jak Dimmer/Position/Color: Gobo `Store Preset 3.<zone.start+i>` (`Gobo.ts`), Beam `5.<zone.start+offset>` (`Beam.ts`), Zoom/Focus `6.<zone.start+offset>` (`Focus.ts`); liczba i kolejność zależą od channel setów typu lampy. Strobe nie ma presetów (tylko plan, T03/T04) — poza layoutem.
- **Zrobione:** wiersz = strefa (filtr macierzy T21, kolumna BEAM/OPT, `OPT` `implemented: true`), kafelek 50x50 na każdy istniejący preset (kolejność Gobo -> Beam -> Zoom, max 99). Kafelek = jednocue'owa sekwencja `start+600+slot` (grupa MASTER strefy + `Assign Preset <pula>.<nr>`, `OffWhenOverridden`, Priority Lowest, jak singiel POS); Go+ z layoutu. Placeholdery (pusta komenda wartości: Iris, rotacje pryzmatu/gobo, Focus) bez kafelka. Fade: `ResolveCueFade(15, ...)` + `BuildCueFadeCommands` (T26).
- **Ikony:** zoom narrow/mid/wide, prism, frost (+light/medium) z biblioteki tsz_* (obrazy 3.961+, wyglądy off 801+/on 851+). Gobo: ikona po nazwie (patrz Dodane), inaczej domyślna + nazwa; wygląd tsz_gobo* to rysunek konkretnego slotu, więc dopasowanie jest [HIPOTEZA].
- **Kod:** `Presets/BeamLayout.ts` (czysta logika), `Presets/BeamLayoutExec.ts` (MA3), `Sections/BeamLayouts.ts` (sekcja `layout_opt`, param `rebuild`), stałe w `Numbers.ts`; testy `tests/unit/beam-layout.test.ts`.
- **[TEST]:** Go+ na sekwencji 1-cue (czy włącza i czy ponowne Go+ nie gasi/zawija), `OffWhenOverridden` między presetami tej samej strefy, nazwy presetów zoom (Narrow/Mid/Wide) -> ikony, import ikon, `CueFade`.
- **Dodane (noc 2026-11-06, wymaga [TEST] na MA3):** (1) kafelek "optics off" = ostatni w wierszu, makro `8100+zone.id` (`Off Sequence <start+600+slot>` po jednej linii na slot; bez wyglądu, nazwa na kafelku; sprzątane gdy strefa znika z layoutu); (2) limit 99: `BuildOptEntries` nadal tnie do 99, ale `CountOptOverflow`/`BuildOptOverflowNote` dają notatkę z budowy (`row.dropped`), test 99 kafelków; (3) gobo -> ikona po nazwie: `GetGoboIconKey` rozpoznaje `gobo` + 11/12/13/21/22/23 (jedyne pliki tsz_gobo* w bibliotece MA3), reszta = ikona domyślna `GOBO_11` z nazwą na kafelku [HIPOTEZA: nazwy channel setów lampy mają ten wzorzec].
- **Otwarte pytania:** Strobe po T03/T04.
- **Bramka:** zgoda na `ma3_deploy` i zapis (sekwencje x601.., makra 8100+, layout 15, wyglądy 801-857).

- **ABE-T26c** (ALL RIG, layout 16 "RIG FX"): sekcja `layout_rig_fx` (Presets/RigFx.ts, RigFxExec.ts, Sections/RigFx.ts) — 6 kombinacji Dim+Move + 2 pojedyncze na grupie "RIG Group…", sekwencje 9001-9008, makro 8001 STOP RIG, Master 3.3. Status: kod gotowy, verify bez grupy = notatka (0/0); [TEST] budowa po utworzeniu grupy ręcznie, dwie linie przepisu na jednej grupie, rate Move.

- **ABE-T28** (regresja + GUI): `scripts/regression.mjs` (`node scripts/regression.mjs`) = typecheck + testy + ostatni wynik Verify All z sysmon.log → `docs/REGRESSION_LAST.md` (tylko odczyt MA3; Verify All uruchamia się osobno, mode 41). Status: DONE; stan 2026-11-06 00:3x: typecheck OK, testy 142/0, ostatni Verify All w sysmon = FAIL 2434/42 (z 22h58, sprzed wdrożeń — do powtórzenia). Ocena układu okna głównego (11 wierszy) przez screena NIEWYKONANA: okno MA3 było małe/zasłonięte, brak zmian w `UI/Shell.ts` [TEST użytkownik rano].
- **ABE-T26c / E (2026-11-06):** do layoutu 16 dodany przełącznik dimmera RIG (sekwencja 9010, cue 1 ON = grupa RIG na Dimmer FULL, cue 2 OFF; kafelek w kolumnie po STOP) i ikony: kafelki efektów/przełącznik/STOP dostają appearances z `FxIcons` (`BuildRigFxAppearanceCommands`, `ImportFxIcons` wołane przy budowie). Ikony PRESELECT: nowy `Presets/PreselectIcons.ts` (obrazy 3.991–3.995, appearances 561–565; TAKE/COMBINE/CLEAR/SAVE/LOOK; wołane z sekcji `preselect`). Na konsoli [FAKT]: import 5 obrazów OK, appearances zapisane, `preselect:verify` 33/0. Niesprawdzone [TEST]: wygląd na layoucie 116 (screena z MA3 nie dało się zrobić — okno MA3 zasłonięte), cała budowa RIG (brak grupy "RIG Group…"). Testy 142/142.
- **ABE-T30** (dokumentacja): `docs/USER_GUIDE.md` - krotka instrukcja operatora (budowanie, layouty 10-16/110-116, PRESELECT, fade, RIG Group, bledy). Status: DONE (tekst; [TEST] oznaczone). 

### ABE-T30 — POS: kafelek z Goto (zamiast Go+) + kompaktowe GOBO (2026-11-06) — TODO, sonda zrobiona
- **Zlecenie użytkownika:** POS (layout 13): kliknięcie ma robić `Goto` na cue LOW/MID/HIGH, nie `Go+` z zawijaniem. Sekwencje z 3 cue'ami już są dobre (`PosLayout.ts`, `zone.start+500+slot`), zmienia się tylko akcja kafelka. GOBO: osobny kompaktowy blok wydzielony z layoutu 15 (OPEN dla obu kół, sekwencja koła 1, sekwencja koła 2, wszystko przez Goto). Użytkownik twierdzi, że Goto na kafelku/sekwencji da się ustawić bezpośrednio w MA3 (robił tak wcześniej).
- **Sonda 2026-11-06 [FAKT, MA3 2.5.1.1]:** `Action` elementu layoutu przyjmuje tylko 3 (Go+), 4 (Go-), 5 (`>>>`), 6 (`<<<`), 8 (Off), 18 (Pause); 0..30 poza tym wracają jako 0 (odrzucenie widać tylko po odczycie). Kafelek-sekwencja (`ASSIGNTYPE="Sequence"`, `OBJECT="1501 'Z01 POS STRAIGHT'"`) ma ok. 60 właściwości, żadnej o cue/Goto/Command: wskazuje na całą sekwencję. `Assign Sequence N Cue k At Layout L` i `Assign Cue k At Layout L` → "Illegal object". Test na layoucie 199 usunięty.
- **Niesprawdzone:** czy jest inny sposób ustawienia Goto (właściwość samej sekwencji, edytor, `>>>`/`<<<` = Next/Prev?). Stary show NIE był oglądany: `C:\ProgramData\MALightingTechnology\gma3_2.4.2\shared\shows\Show_do_inspiracji.show` (zapis 2.4.2; `LoadShow` na deny-liście mostu — użytkownik ładuje ręcznie, po zapisaniu obecnego).
- **Plan na nową sesję:** (1) użytkownik zapisuje ABE i ładuje `Show_do_inspiracji`; odczyt layoutów POS/GOBO i makr starego show (Action, ASSIGNTYPE, OBJECT, komendy makr, przez `ma3_inspect`/Dump); (2) gdy nie ma natywnego Goto: kafelek-makro `Goto Sequence N Cue k` (wzorzec `GotoLine`, `Preselect.ts:77`), wygląd stanu przez `Assign Appearance` (§11, linia 439); (3) PRESELECT (`PreselectLayout.ts:48-51` lustruje kafelki SEQUENCE) obsłużyć lub jawnie wyłączyć dla kafelków POS; (4) GOBO: rozdzielić `Gobo1`/`Gobo2` w `Gobo.ts`, usunąć gobo z layoutu 15, sekwencje na +800. Plan: `~/.claude/plans/warm-exploring-thimble.md`.
- **Stan kodu:** `Debug/LayoutProbe.ts` zmieniony (tryb 44: zrzut elementów layoutu 13; `ProbeActionValues` eksportowana, już nie wołana). Wdrożone do MA3, `ABE_Debug=0`. Niezacommitowane.


### Uwagi z 2026-11-06 (po nocnej sesji) — dopisane 2026-12-02
- Uwagi operatora; statusy WAITING-USER powyżej nie oznaczają, że funkcja działa zgodnie z oczekiwaniem: (1) POS: kafelek ma robić `Goto` na cue (zob. ABE-T30 POS; w kodzie nadal `Go+`); (2) GOBO: kompaktowy blok wydzielony z layoutu 15; (3) PRESELECT: do przerobienia według wcześniejszego rozwiązania operatora (capture/clear/combine/swap/take, impact looki; wygląd wskaźnika trybu dowolny); (4) MOVE FX: efekty i grafiki do poprawy.
- Numer ABE-T30 występuje dwa razy (dokumentacja `USER_GUIDE.md` oraz POS Goto + GOBO).
