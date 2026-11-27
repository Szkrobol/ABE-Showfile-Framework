# DECISIONS — potwierdzone decyzje projektowe ABE Showfile Framework

> Tylko decyzje potwierdzone w kodzie lub zaakceptowane przez użytkownika.
> Pomysły i hipotezy NIE są decyzjami — takie zapisy znajdują się w `docs/CURRENT_STATUS.md`.
> Kolumna "Źródło" wskazuje miejsce, w którym decyzja jest zapisana w kodzie (plik:linia lub commit).
> Rola plików: wymagania → `docs/REQUIREMENTS.md`, stan implementacji → `docs/CURRENT_STATUS.md`,
> decyzje → ten plik. Usunięte decyzje (np. D18) pozostają odnotowane z powodem usunięcia.

## D1. Patch showfile'a jest źródłem prawdy
Framework nie tworzy patchu — odkrywa istniejący, waliduje go i generuje obiekty wyższego poziomu.
- **Uzasadnienie:** ręczny patch jest kontrolowany przez użytkownika; automatyczne patchowanie grozi nadpisaniem pracy człowieka.
- **Źródło:** `copilot-instructions.md` (zasada 5/8), `Fixtures/Discovery.ts` `DiscoverPatch()`.

## D2. Strefa = blok 1000 numerów, grouping na początku bloku
Strefa `Zxx` zajmuje `id*1000 .. id*1000+999`; grouping fixture ma numer `zone.start`; fixtury `start+1..end`.
- **Uzasadnienie:** stabilne, przewidywalne numery dla obiektów generowanych (grupy, presety) i prosty podział na strefy.
- **Źródło:** `Core/Zones.ts:53-57`, `Fixtures/Numbers.ts:6-11`.

## D3. Presety Position są globalne (pool 2.x, numery 1–22)
Numery 1–22 to semantyczne sloty wspólne dla całego showfile'a; każdy pool presetów ma własny lokalny blok.
- **Źródło:** `Presets/Numbers.ts:5-36`, `Presets/Manager.ts:30-33`.

## D4. Kalibracja pozycji (1 STRAIGHT LOW, 2 STRAIGHT MID, 3 STRAIGHT UP, 11 CENTER MID) jest ręczna
Generator nigdy nie nadpisuje presetów kalibracyjnych; są utrzymywane przez użytkownika (`/Merge` na Zone Master Group).
- **Uzasadnienie:** wartości kalibracyjne zależą od fizycznego montażu, nie da się ich wyliczyć wiarygodnie.
- **Źródło:** `Presets/Manager.ts:18-23, 52, 65-89` (komentarz), `Presets/Numbers.ts:33-36`.

## D5. Presety pochodne pozycji buduje makro #1000 (ABE BUILD GLOBAL POSITIONS)
Makro odtwarza presety 4–10 i 12–22 z kalibracji przy użyciu user variables `ABE_Pos_*` i temp presetów 2.900–2.903; BACKLIGHT/SPECIAL zostają puste.
- **Źródło:** `Presets/PositionMacro.ts` (`POSITION_MACRO_NUMBER=1000`, `BuildPositionMacroLines`, `BuildZoneContribution`).

## D6. Rotacja gobo = placeholdery ręczne (STOP/SLOW/MID/FAST/SYMMETRICAL)
Nie zgadujemy implementacji kanału rotacji; tworzone są puste sloty do ręcznej konfiguracji per typ fixture.
- **Źródło:** `Presets/Gobo.ts:85-93` (komentarz), `ABE_GOBO_ROTATION_SLOTS` (Gobo.ts:13).

## D7. Rotacja prism = placeholdery ręczne (STOP/SLOW/MID/FAST/SYM)
Producenci różnie implementują EFFECTINDEX/EFFECTMACRO; presety są pustymi slotami konfiguracyjnymi.
- **Źródło:** `Presets/Beam.ts:647-650` (komentarz), `ABE_PRISM_ROTATION_SLOTS` (Beam.ts:613).

## D8. Iris = placeholdery kalibracyjne (Open/Mid/Closed)
Natywne ChannelSety Iris nie są zapisywane automatycznie, bo ich znaczenie fizyczne różni się między fixture'ami; tworzone są stabilne puste sloty.
- **Źródło:** `Presets/Beam.ts:761-764` (komentarz), commit `a9d7fc4`.

## D9. Shutter/Strobe ma własny podsystem — wykluczony z Beam
`Shutter1` nigdy nie jest generowany jako preset Beam; strobe discovery idzie osobną ścieżką (native strobe / fallback).
- **Potwierdzenie użytkownika:** 2026-10-10 — wykluczenie utrzymane; patrz `docs/REQUIREMENTS.md` R2.
  Wcześniejsza uwaga użytkownika o uwzględnieniu `Shutter1` w Beam została rozstrzygnięta na rzecz wykluczenia.
- **Źródło:** `Presets/Beam.ts:707-708`, commit `96f33d9`, `Fixtures/Capabilities.ts` (strobe mode).

## D10. Beam używa FeatureGroup "BEAM" jako źródła prawdy discovery
Zamiast zgadywania po nazwach atrybutów, generator opiera się na klasyfikacji MA3 (FeatureGroup), z wyjątkami semantycznymi (Frost) i wykluczeniami (atrybuty techniczne EffectMacro/Index/Rate/Speed/Duration/Fade/Time/Effect).
- **Źródło:** `Presets/Beam.ts:697-744` (komentarz), `IsBeamPresetTechnicalAttribute` (Beam.ts:682-695), commit `2470363`.

## D11. Prism OFF rozpoznawany tylko po jawnych nazwach (open/off/none/no feature/empty)
Nigdy nie wymyślamy slotu OFF z dowolnego nie-prismowego slotu koła E.
- **Źródło:** `Presets/Beam.ts:587-601` (komentarz).

## D12. Komendy Beam używają numerycznych indeksów ChannelSet
`Attribute "X" At ChannelSet <numer>` zamiast nazw.
- **Uzasadnienie:** `[HIPOTEZA]` — przypuszczalnie chodziło o stabilność indeksów między wersjami
  fixture type; powód nie jest udokumentowany w commitach.
- **Źródło:** `Presets/Beam.ts:807` (domyślny `valueCommand`), commit `9ef4f1a`.

## D13. Selekcją do presetów jest grupa MASTER strefy
Każdy krok capture: `ClearAll; Group <zone.start+3>`.
- **Źródło:** `Presets/Dimmer.ts:80`, `Presets/Beam.ts:807`, `Presets/Focus.ts:264`, `Presets/Gobo.ts:81`, `Presets/Strobe.ts:50`.

## D14. Generowany Lua (dist/, plugins/) jest outputem
Błędy naprawia się w TypeScript; `npm run package` kasuje i odtwarza `plugins/ABE_Showfile/`.
- **Źródło:** `copilot-instructions.md`, `scripts/package.mjs:12-23`, `.gitignore` (`/plugins/ABE_Showfile/`).

## D15. Kontrakt entry point: `export = [Main]` + wrapper w package.mjs
Plugin musi zwracać funkcję entry; TSTL + pakowacz uzupełniają varargi (`select(3, ...)`/`select(4, ...)`) i kompatybilność starszych bundli.
- **Źródło:** `src/ABE_Showfile/plugin.ts:59`, `scripts/package.mjs:33-62`.

## D16. Rejestr obiektów w GlobalVars z wersjonowaniem
`ABE_Registry_*` (wersja "3") przechowuje mapowanie ID → (typ, numer, strefa, fixtureType, grupa, atrybut, indeks, nazwa); `RegisterObject` nadaje stabilne nazwy przez `Label Preset`.
- **Źródło:** `Core/Registry.ts:1-4, 124-153`.

## D17. Focus/Zoom: tylko Narrow/Mid/Wide + puste placeholdery Focus
Zoom generowany tylko dla semantycznych setów Narrow/Mid/Wide; presety Focus są puste (ambient + per gobo/zoom) — wymagają kalibracji użytkownika.
- **Źródło:** `Presets/Focus.ts:191-246` (komentarze).

~~D18. Strobe: plan bez zapisu~~ — **usunięta 2026-10-10**
Brak funkcji `execute` w Strobe to **niedokończona praca odłożona na później, nie decyzja o rezygnacji**.
Kwestia została przeniesiona do `docs/REQUIREMENTS.md` (R4 — wymaganie docelowe) oraz do
`docs/CURRENT_STATUS.md` (stan implementacji).
- **Źródło (fakt):** `Presets/Strobe.ts:69-104` — istnieje tylko `BuildStrobePlan`; brak funkcji execute w kodzie.

## D19. MAtricks XWings=3 dla presetów 3 FAN
Prawdziwy trójskrzydłowy fan (nie fan + rotacja siatki); po wyliczeniu Pan MAtricks jest resetowany.
- **Źródło:** `Presets/PositionMacro.ts:165-188` (komentarz).

## D20. Pozycje BACKLIGHT/SPECIAL są puste
Makro zapisuje puste presety (19/20/21/22) jako ręczne sloty użytkownika.
- **Źródło:** `Presets/PositionMacro.ts:203-206` (`StoreEmptyPreset`).

## D21. Dimmer jest globalny i uniwersalny (Preset 1.1–1.11)
`1.1 OFF`, `1.2 10%` … `1.10 90%`, `1.11 FULL`, na początku puli (jak Position). Każda strefa z dimmerem wnosi swoją
grupę ALL: pierwsza `/Overwrite`, kolejne `/Merge`. Stary plan strefowy (`zone.start + offset`, `Group MASTER`)
pozostaje w kodzie jako LEGACY i nie jest używany.
- **Potwierdzenie użytkownika:** 2026-10-12 (nazwy `OFF/FULL`, presety „w pełni uniwersalne i na początku poola”).
- **Źródło:** `Presets/Dimmer.ts` (`BuildGlobalDimmerCapturePlan`), `Presets/Numbers.ts` (`PRESET_DIMMER_GLOBAL_*`),
  tryb `ABE_Debug=35`. Weryfikacja: `docs/TASKS.md` ABE-T07.

## D22. Color jest globalny (Preset 4.1–4.18, żele MA/Lee)
18 kolorów wyrażonych jako żel (`At Gel "<swatch>"."<żel>"`), scalane `/Merge` do tych samych presetów 4.x ze wszystkich
stref z kolorem (w tym z instancji pikseli); brak numerów strefowych. Wykonanie synchroniczne przez
`ExecutePresetCapturePlan` (bez makr strefowych `zone+50` z `origin/main`). Każdy preset dostaje Appearance
`100 + numer` (101–118) z kolorem odczytanym z programmera (tryb 34; 1–15 to wbudowane wyglądy systemowe).
- **Zmiana (2026-11-05, zatwierdzona przez użytkownika):** paleta jest konfigurowalna, 1–36 kolorów (definicja nadal żel
  `swatch`+`gel`, nazwy logiczne). Zapis w user vars `ABE_Palette_Count` i `ABE_Palette_01..36` (`swatch|gel|nazwa`); brak
  zmiennych = domyślne 18 kolorów (bez zmian dla istniejących show). Ręczne dostrojenie = nadpisanie presetu z programmera;
  sekcja `color` ma param `overwrite` (domyślnie 0 = istniejące presety zostają). Makra FX: `70+n` do 20 kolorów, `100+n` powyżej.
  Źródło: `Presets/Palette.ts`, `tests/unit/palette.test.ts`.
- **Potwierdzenie użytkownika:** 2026-10-12 (selektywny port z `origin/main`, etap 1 = presety + plan/execute).
- **Źródło:** `Presets/Color.ts`, `Presets/Definitions.ts` (`GetColorDefinitions`), `Fixtures/Discovery.ts`
  (kolor z instancji), tryby `ABE_Debug=32/33`. Weryfikacja: `docs/TASKS.md` ABE-T08.

## D23. Rejestr obiektów w wersji 4 obejmuje Dimmer, Color, Beam i Gobo
`ABE_REGISTRY_VERSION = "4"` (zmiana wersji zeruje indeks przez `EnsureRegistryVersion`, usuwając wpisy Beam ze starego
buildu). Rejestracja po buildzie: Dimmer (`GLOBAL/ALL/ALL`), Color, Beam (`RegisterBeamPresetPlan`, dotąd nieużywane),
Gobo. Focus i Position nie są rejestrowane. Uzupełnia D16.
- **Potwierdzenie użytkownika:** 2026-10-12.
- **Źródło:** `Core/Registry.ts`, `Debug/DimmerTests.ts`, `Debug/ColorTests.ts`, `Debug/PresetBuildExecute.ts`.
  Weryfikacja: `docs/TASKS.md` ABE-T09 (zgodność z pulami 100%).

## D24. Usunięcie martwych stałych Beam 100–116 i LEGACY strefowego Dimmera
Usunięte: `PRESET_BEAM_ZOOM_NARROW`..`PRESET_BEAM_STROBE_FULL` (`Presets/Numbers.ts`, nieużywane), `PRESET_DIMMER_0..100`,
`GetDimmerDefinitions`, `BuildDimmerCapturePlan`, `ReportDimmerCapturePlan`, `BuildDimmerPresetPlan`,
`ExecuteDimmerPresetBuild`, `TestDimmerPresetBuild` (żadna z nich nie była wywoływana z `plugin.ts`). Zastępuje
LEGACY z D21. Zostają `PRESET_BEAM_EFFECT_START` (używany przez `Presets/Beam.ts`) oraz tryb `ABE_Debug=2`
(`TestGlobalDimmerPlan`, bez zmian).
- **Potwierdzenie użytkownika:** 2026-10-15 (decyzja T02 i zgoda na usunięcie legacy Dimmera).
- **Weryfikacja:** `npm run typecheck` przechodzi; grep na usunięte symbole w `src/` nie daje wyników. `npm run build`
  nie uruchamiany (wymaga zgody).
## D25. Efekty używają ogólnych kształtów biblioteki `FX Generic` (start: generic)
Efekty w ABE są budowane z ogólnych kształtów relatywnych (`FX Generic`: Dim Sine/Peak/Saw/Snap/Step, Stop, Pan/Tilt Sine)
plus przesunięcie fazy per fixture, zamiast ręcznie zapisywanych kroków. Na start używany jest zestaw generic; rozszerzanie
o własne kształty jest możliwe później.
- **Potwierdzenie użytkownika:** 2026-10-15 (odpowiedź na O6/O7: „generic shapes, later expand”).
- **Źródło (fakt):** `reference/…` i eksport sekwencji starego show (`RelPreset="'FX Generic'.'…'"`, 9231 phaserów),
  `docs/EFFECTS_DESIGN.md` §13. Kształty NIE są jeszcze w showfile ABE — wymagają eksportu z oryginału (`[TEST]`).
