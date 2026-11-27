# CURRENT_STATUS — stan prac ABE Showfile Framework

> Aktualizacja 2026-10-13: patrz sekcja 0 poniżej (reszta dokumentu opisuje stan z 2026-10-10 i jest uzupełniana
> punktowo). Branch roboczy: `review/opencode-full-state`; **większość prac z 2026-10-11..13 jest niezacommitowana**.
> `[FAKT]` — potwierdzone w kodzie; `[HIPOTEZA]` — niezweryfikowane; `[TEST]` — wymaga sprawdzenia na konsoli MA3.

## 0. Stan na koniec sesji 2026-10-13 (punkt wznowienia)

**Działa i jest zweryfikowane na MA3 (2.4.2.2 onPC):**
- **Sekcje** (`src/ABE_Showfile/Sections/`): 11 sekcji, Build All `sections=11 executed=585 failed=0`, ponowny przebieg
  daje pusty diff (idempotencja), `VERIFY: PASS passed=432 failed=0`. Tryby `ABE_Debug`: 40 Build All, 41 Verify All,
  42 lista, 43 jedna sekcja (`ABE_Section`).
- **GUI poziom 1** (`UI/Shell.ts`), domyślne wejście pluginu: Build/Verify everything, lista sekcji (RUN/VERIFY/DETAILS),
  strona sekcji z parametrami, przejście do UI grup. Potwierdzone przez użytkownika, że przyciski reagują.
- **Dimmer** globalny `1.1–1.11`, **Color** `4.1–4.18` + Appearance `101–118`, **rejestr v4** (zgodny w 100%).
- **Most MA3** (`tools/ma3-bridge/`): deploy, System Monitor, testy, snapshot/diff, introspekcja (README tam).

**Do zrobienia (kolejność):**
1. Porządki: martwe `PRESET_BEAM_*` w `Presets/Numbers.ts` i strefowy Dimmer (LEGACY).
2. Testy jednostkowe `node:test` (ABE-T05) — Node 24, bez nowych zależności.
3. `docs/PROJECT_OVERVIEW.md` jest nieaktualny (pipeline, moduły, GUI, numeracja).
4. Git: podział niezacommitowanych zmian na commity (osobna zgoda).
5. GUI poziom 2: edycja parametrów sekcji (paleta Color, krok Dimmera, strefy), podgląd planu, status w trakcie przebiegu.
6. Kolejne silniki jako sekcje: efekty, layouty, makra, busking.
7. Odłożone: Strobe execute (ABE-T03/T04), fallback koloru CMY/koło/makro.

**Ważne pułapki** (szczegóły: `docs/GRANDMA3_REFERENCE.md` §2 i §7a): po restarcie MA3 plugin pochodzi z kopii w showfile
(`ReloadUI All` / makro „Reload plugins” albo zapis showfile); `Main` dostaje 1 argument, a tabela sygnałów i uchwyt
komponentu są w argumentach ładowania (`$vararg`); `ABE_Debug` musi być puste lub `0`, żeby start otwierał GUI.

## 1. Co działa (potwierdzone w kodzie, stan 2026-10-10)

### Patch / Discovery / Validation — kompletne
- Odkrywanie patchu ze stref (grouping fixtures 1000..N000), budowa subfixtures, profili
  (multiInstance, hierarchical, domains), pozycji 3D — `Fixtures/Discovery.ts`.
- Capability model (flagi + atrybuty + ChannelSety) — `Fixtures/Capabilities.ts`.
- Semantyczny model ról (DIMMER/COLOR/GOBO/BEAM/FROST/STROBE/...) — `ResolveSemanticCapabilityModel()`.
- Walidacja strukturalna (grouping, zakresy, duplikaty) — `Fixtures/Validation.ts` (błąd → przerwanie).

### Groups — kompletne
- `Groups/Manager.ts` `BuildGroups()`: ALL, GRID, LINEAR, MASTER, ODD, EVEN, FIX ODD/EVEN,
  grupy domen pixelowych (MASTER/GRID/LINEAR/ODD/EVEN), grupy pozycyjne (100+).
- Konfiguracja per strefa/rola/domena (`Groups/Config.ts`) + UI (`Groups/ConfigUI.ts`).

### Presety
| Generator | Stan | Uwagi |
|---|---|---|
| **Dimmer** (`Presets/Dimmer.ts`) | działa (2026-10-12), globalny, pool 1.x | `1.1 OFF`, `1.2 10%` … `1.10 90%`, `1.11 FULL`; ALL każdej strefy scalane `/Merge` (tryb 35); stary plan strefowy zostaje jako LEGACY |
| **Position** (`Presets/Position*.ts`) | działa | globalne 1–22; kalibracja 1/2/3/11 ręczna; pochodne liczone z geometrii 3D + kalibracji |
| **Position macro** (`Presets/PositionMacro.ts`) | działa | makro #1000, temp presety 900–903, user vars `ABE_Pos_*`, MAtricks 3 FAN |
| **Gobo** (`Presets/Gobo.ts`) | działa (logical) | pool 3.x; wartości z DMX mid%; rotacja = placeholdery |
| **Beam** (`Presets/Beam.ts`) | działa (rdzeń) | pool 5.x; discovery wg FeatureGroup "BEAM" + Frost; Prism z koła E; patrz sekcja 3 |
| **Focus/Zoom** (`Presets/Focus.ts`) | działa (Zoom), placeholdery Focus | pool 6.x |
| **Strobe** (`Presets/Strobe.ts`) | **tylko plan** | brak execute — niedokończona praca odłożona (patrz `REQUIREMENTS.md` R4) |
| **Color** (`Presets/Color.ts`) | działa, etap 1 (2026-10-12) | 18 gelów MA/Lee → globalne `4.1–4.18` (`At Gel`), 7 stref, tryby 32/33; port z `origin/main`; Appearance/odczyt RGB/UI = etap 2 |

### Registry — działa
- `Core/Registry.ts`: wpisy w GlobalVars, stabilne nazwy `Label Preset`, wersjonowanie.
- Podpięte do Beam i Gobo (rejestracja po buildzie).

### Tryby debug — 31 testów (`ABE_Debug` 1–31)
Pełna mapa z podziałem read-only / zapisujące: `docs/BUILD_AND_TEST.md`.

## 2. Co jest niedokończone

1. **Color — etap 1 zrobiony (2026-10-12), etap 2 niedokończony.** Pierwsza wersja żyje na `origin/main`
   (podsystem Color, „global merged Color presets”, „Color Appearance Reference”); na tej gałęzi przeniesiono
   selektywnie presety `4.1–4.18` i tryby 32/33. Brakuje: Appearance 1..18 z odczytem RGB, referencji w Config UI
   (`ABE_ColorAppearanceReference`, tryb 34), fallbacku CMY → koło → makro. Rejestr: v4, wpisy zgodne z pulą. Stara
   treść punktu (fundamenty, stan sprzed portu):
   - `ABEPresetCategory = "COLOR"` (`Presets/Types.ts:9`),
   - rola semantyczna `COLOR` / `COLOR_RGB` w `ClassifySemanticRoles()` (`Capabilities.ts:614-615`),
   - flaga `caps.color` w `ApplyAttributeName()` (`Capabilities.ts:463`).
   - Brak: pliku `Presets/Color.ts`, wpisu w `Presets/index.ts`, trybu `ABE_Debug`, importu w `plugin.ts`.
2. **Strobe — tylko plan (odłożone).** `BuildStrobePlan()` zwraca kroki (NATIVE/SHUTTER/DIMMER + fallback phaser
   z `rate: "TO BE CALIBRATED"`), ale nie ma execute ani zapisu presetów. To **niedokończona praca odłożona
   na później**, nie świadoma decyzja o rezygnacji — wymaganie docelowe: `docs/REQUIREMENTS.md` R4.
3. **Beam — placeholdery wymagające ręcznej kalibracji:**
   - rotacja prism (5 slotów: STOP/SLOW/MID/FAST/SYM) — `valueCommand: ""`,
   - Iris (Open/Mid/Closed) — `valueCommand: ""`.
4. **Gobo — rotacja to placeholdery** (STOP/SLOW/MID/FAST/SYMMETRICAL) — `valueCommand: ""`.
5. **Focus — placeholdery puste** (FOCUS_AMBIENT + per gobo/zoom) — nie piszą wartości.
6. **Pozycje BACKLIGHT / BACKLIGHT 2 / SPECIAL 1 / SPECIAL 2** — makro zapisuje je jako **puste** presety.
7. **Sprzątanie kodu:** ~~~600 z 1055 linii `plugin.ts` to funkcje `Test*`/`Debug*`~~ — wydzielone do `src/ABE_Showfile/Debug/` (ABE-T01); `plugin.ts` zawiera tylko `Main`, dispatch `ABE_Debug` i `export = [Main]`.
8. **`grandma3-mcp.js`** — narzędzie deweloperskie z zakodowanymi ścieżkami lokalnymi; niepodłączone do builda.

## 3. Aktualnie rozwijane: generator Beam

Branch `fix/beam-preset-generator` — ostatnie 10 commitów:

| Commit | Zmiana |
|---|---|
| `a9d7fc4` | Iris → placeholdery kalibracyjne (ostatni) |
| `96f33d9` | wykluczenie Shutter1 z discovery Beam |
| `9ef4f1a` | numeryczne indeksy ChannelSet w komendach Beam |
| `a160dff` | budowa wszystkich presetów Beam |
| `6d99548` | ręczne placeholdery rotacji prism |
| `abacc6e` / `9603238` | debug koła prism (Viper, Pointe) |
| `e650189` | usunięcie helpera `IsBeamName()` (filtr discovery po nazwach, obejmujący shutter/strobe) — przejście na discovery wg FeatureGroup; **opis diffu = fakt**, interpretacja intencji autora niepotwierdzona (pkt 4.10) |
| `e85380a` / `2470363` | discovery wg FeatureGroup "BEAM" |

Aktualny kształt discovery Beam (`Presets/Beam.ts`):
- `DiscoverBeamAttributes()`: atrybuty o `featureGroup === "BEAM"`, z wykluczeniami
  (Shutter1, Iris, atrybuty techniczne `IsBeamPresetTechnicalAttribute` — EffectMacro/Index/Rate/Speed/Duration/Fade/Time/Effect) + Frost z modelu semantycznego.
- `DiscoverPrismChannelSets()`: koło `E` (EffectWheel) z `FixtureType.Wheels`; Prism OFF tylko po jawnych nazwach (open/off/none/no feature/empty), nigdy zmyślone.
- `AddPrismWheelDefinition()`: presety koła E + 5 placeholderów rotacji na każdy slot prism (poza OFF).
- Iris: 3 placeholdery, jeśli fixture ma atrybut Iris w FeatureGroup BEAM.

Wykluczenie `Shutter1` z generatora Beam zostało **potwierdzone przez użytkownika 2026-10-10** —
`docs/REQUIREMENTS.md` R2, `docs/DECISIONS.md` D9.

## 4. Znane problemy i hipotezy

1. **Martwe stałe numeracji Beam** — `PRESET_BEAM_ZOOM_NARROW=100` ... `PRESET_BEAM_STROBE_FULL=116`
   w `Presets/Numbers.ts:58-74` nie są używane nigdzie poza definicją (grep potwierdza).
   Generator startuje od `PRESET_BEAM_EFFECT_START = 0`. `[FAKT]` że są nieużywane;
   `[HIPOTEZA]` że to pozostałość po starszym schemacie numeracji — do usunięcia lub przywrócenia.
2. **Nazwy presetów a typ fixture** — `GetFixtureLabel()` (Beam.ts:21, Focus.ts:162, Gobo.ts:27)
   używa **nazwy strefy**, nie typu fixture. Presety różnych typów w jednej strefie mogą mieć
   powtarzające się nazwy. Częściowo łagodzone przez `GetStablePresetName()` w Registry
   (używa `NormalizeFixtureTypeName`), ale kolizje `Label Preset` są możliwe. `[FAKT]` (kod) / `[TEST]` (konsola).
3. **Pool presetów 4.x używany przez Color** (od 2026-10-12, globalne `4.1–4.18`). Wcześniejsza hipoteza o rezerwacji
   pod Color/Strobe: Color potwierdzony, Strobe nadal bez decyzji.
4. **Strobe `TestStrobeCommand` (ABE_Debug=23)** — wykonuje `Attribute ... At ChannelSet` w programistce
   (bez Store), ale to wciąż komendy piszące stan selekcji. Uznany za "bezpieczny" w logach, ale
   nie jest czysto read-only. `[FAKT]` (kod).
5. **Komendy `At ChannelSet <numer>` vs `At ChannelSet "<nazwa>"`** — Beam/Gobo używają indeksów
   numerycznych, Focus/Strobe nazw. Oba wzorce obecne w kodzie; zgodność z MA3 w obu formach `[TEST]`.
6. **`GetPositionDefinitions(fixture)` ignoruje argument** (`void fixture`) — API pozostawione dla
   kompatybilności z Managerem; definicje są globalne. `[FAKT]`.
7. **Presety `StoreEmptyPreset` dla BACKLIGHT/SPECIAL** — makro zapisuje puste presety z `/Overwrite`;
   ryzyko nadpisania ręcznie skonfigurowanych wartości. `[FAKT]` (kod), intencja `[TEST]`.
8. **Registry używa GlobalVars** — limit długości łańcucha MA3 dla długich payloadów (lista ID w
   `ABE_Registry_Index`) nie jest weryfikowany. `[HIPOTEZA]` ryzyko przy dużej liczbie obiektów.
9. **`grandma3-mcp.js`** — zakodowane ścieżki (`C:\ProgramData\MA3`, `D:\Desktop\template_showfile`),
   nieprzenośne. `[FAKT]` (plik), intencja `[HIPOTEZA]`.
10. **Commit `e650189` "Keep MA3 Beam shutter presets"** — opis diffu jest faktem: usunięto helper
    `IsBeamName()` (filtr discovery po nazwach, obejmujący shutter/strobe), co zbiegło się z przejściem
    na discovery wg FeatureGroup (`2470363`). Interpretacja intencji autora (np. „zostaw natywne presety
    MA3") jest niepotwierdzona. To kwestia historyczna, **nie** nierozstrzygnięte wymaganie funkcjonalne —
    funkcja jest rozstrzygnięta (`REQUIREMENTS.md` R2).

## 5. Co wymaga weryfikacji na konsoli (najbliższe kroki)

- `[TEST]` `At ChannelSet` numerycznie vs po nazwie — obie formy działają w MA3 2.4.2.2?
- `[TEST]` Nazwy presetów Beam z prefiksem strefy nie kolidują przy wielu typach fixture w strefie.
- `[TEST]` Placeholdery (Iris/rotacja prism/rotacja gobo/Focus) zapisują się poprawnie jako puste presety.
- `[TEST]` Kalibracja 1/2/3/11 nie jest ruszana przez makro (makro usuwa tylko 4–10 i 12–22).
- `[TEST]` `GetUIChannels(fixture, true)` zachowuje się tak samo dla fixtur bez subfixtur (fallback `GetSubfixture` w `Capabilities.ts:227` jest hipotezą).