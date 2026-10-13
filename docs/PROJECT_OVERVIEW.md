# PROJECT_OVERVIEW — ABE Showfile Framework

> Wszystkie ustalenia oznaczone `[FAKT]` pochodzą z kodu źródłowego (`src/ABE_Showfile/`)
> lub udokumentowanych zachowań grandMA3. `[HIPOTEZA]` to niezweryfikowane założenia,
> `[TEST]` wymaga sprawdzenia na konsoli MA3. Data przeglądu: 2026-10-10 (branch `fix/beam-preset-generator`).

## 1. Cel projektu

Framework do **generowania i utrzymania struktury showfile'a grandMA3** dla zdefiniowanego rigu:
grup, presetów (Dimmer, Position, Gobo, Beam, Focus/Zoom), makr i rejestru obiektów.
Działa jako plugin grandMA3 napisany w TypeScript, kompilowany do Lua przez TypeScriptToLua.

Zasada nadrzędna: **ręcznie patchowany showfile jest źródłem prawdy dla patchu**.
Plugin nie tworzy patchu — odkrywa istniejący (`Patch()` → strefy → fixtury), waliduje go
i na jego podstawie generuje obiekty wyższego poziomu.

Wersja: `0.1.0`, docelowa wersja MA3: `2.4.2.2` (pole `gma_version` w `package.json` i `DataVersion` w XML).

## 2. Architektura pipeline

```
Main (plugin.ts)
  │  SetupConfigCallbacks / SetupGroupConfigCallbacks (UI stref i grup)
  ▼
DiscoverPatch()                      ── 1. ODKRYCIE PATCHU
  Patch().Stages[1].Fixtures         ──     grouping fixtures (1000, 2000, ...) = strefy
  DiscoverZone()/DiscoverFixture()   ──     fixtury strefy, subfixtury, profile, pozycja 3D
  DetectCapabilities()               ──     capability model (dimmer, pan, zoom, ...)
  ▼
ValidateDiscovery()                  ── 2. WALIDACJA
  grouping = zone.start, fixtury w zakresie, duplikaty
  (błąd → DiscoverPatch zwraca null, plugin kończy pracę)
  ▼
Wewnętrzny model                     ── 3. MODEL
  ABEFixture / ABECapabilities / ABEDiscoveredAttribute
  ABESemanticCapabilityModel (role semantyczne per źródło/fixtura)
  ▼
Generatory                          ── 4. GENEROWANIE PLANÓW
  Groups/Manager.ts  → Store Group
  Presets/*.ts      → ABEPresetCaptureStep[] (selection + value + store + clear)
  PositionMacro.ts  → makro #1000 "ABE BUILD GLOBAL POSITIONS"
  ▼
ExecutePresetCapturePlan / Cmd      ── 5. WYKONANIE (tylko w trybach zapisujących)
  ClearAll → Group → Attribute At → Store Preset N.x → ClearAll
```

Wejściem jest `Main(...)` wywoływane przez grandMA3. `ABE_Debug` (global var) wybiera tryb:
31 testów diagnostycznych (1–31) albo domyślnie UI konfiguracji grup (`ShowGroupConfigUI`).
Mapa trybów: `docs/BUILD_AND_TEST.md`.

## 3. Mapa modułów

### `src/ABE_Showfile/Core/`
| Plik | Odpowiedzialność |
|---|---|
| `Zones.ts` | Definicja stref (`ABEZone`), numeracja `Zxx`, nazwy (override w global vars `ABE_ZoneNameOverride_*`, licznik `ABE_ZoneCount`), dodawanie/usuwanie stref |
| `Numbers.ts` | Pomocnicze przeliczenia numerów w bloku strefy |
| `Registry.ts` | Rejestr wygenerowanych obiektów w GlobalVars (`ABE_Registry_*`, wersja `ABE_Registry_Version`), stabilne nazwy presetów (`Label Preset`) |
| `ConfigUI.ts` | Rejestracja callbacków (`SetupConfigCallbacks`); UI stref (`ShowConfigUI`) nie jest obecnie wywoływane z `Main` (stan 2026-10-10) |
| `Logger.ts` | `Log()` — prefiks `[ABE]` |
| `UI/` | Miniaturowy builder UI (Builder, Append, Object, Types) |

### `src/ABE_Showfile/Fixtures/`
| Plik | Odpowiedzialność |
|---|---|
| `Patch.ts` | Dostęp do patchu MA3 (`GetPatchContext`), iteracja po obiektach, helpery odporne na wersje MA3 (`GetObjectChildren` itd.) |
| `Numbers.ts` | Numeracja: grouping = `zone.start`, fixtury `start+1..end` |
| `Discovery.ts` | `DiscoverPatch()` — pełny pipeline odkrywania: strefy, fixtury, subfixtury (profile: multiInstance/hierarchical/domains), pozycja 3D |
| `Capabilities.ts` | `DetectCapabilities()` — capability model z UI channels; `ResolveSemanticCapabilityModel()` — hierarchia FeatureGroup/Feature i role semantyczne; native strobe discovery |
| `Types.ts` | Typy modelu: `ABEFixture`, `ABECapabilities`, `ABEDiscoveredAttribute`, `ABESemanticCapabilityModel`, profile |
| `Validation.ts` | `ValidateDiscovery()` — kontrole strukturalne patchu, `DebugValidation()` |
| `Manager.ts` | Helpery tworzenia obiektów (nieużywane w głównym pipeline) |

### `src/ABE_Showfile/Groups/`
| Plik | Odpowiedzialność |
|---|---|
| `Manager.ts` | `BuildGroups()` — generowanie wszystkich grup strefy (ALL/GRID/LINEAR/MASTER/ODD/EVEN/FIX ODD/EVEN, domeny, grupy pozycyjne) |
| `Numbers.ts` | Numeracja grup w bloku strefy (offset 0–7, domeny 10+, pozycje 100+) |
| `Config.ts` | Konfiguracja budowy grup (włączone/wyłączone, nazwy) — w pamięci, ustawiana z UI |
| `ConfigUI.ts` | UI konfiguracji grup + `ShowGroupConfigUI` |
| `PositionGroups.ts` | Grupy pozycyjne (slot 100+, wybór fixture) |
| `FixtureOddEven.ts` | FIX ODD/EVEN — całe fizyczne fixtury (`BuildFixtureOddEvenGroups`); pixel ODD/EVEN w `Groups/Manager.ts` |
| `Types.ts` | `ABEGroup`, `ABEGroupRole` |

### `src/ABE_Showfile/Presets/`
| Plik | Odpowiedzialność |
|---|---|
| `Numbers.ts` | Stałe numeracji presetów (sloty pozycyjne 1–22, offsety Dimmer/Beam/Gobo) |
| `Definitions.ts` | `GetPositionDefinitions()` — 22 globalne sloty pozycyjne |
| `Dimmer.ts` | Presety Dimmer 0–100% (pool presetów 1.x) |
| `Position.ts` | Presety Position (pool 2.x, globalne 1–22); `BuildReferencePositionCapturePlan` dla pochodnych globalnych |
| `PositionCalibration.ts` | Kalibracja DOWN/MID/UP → interpolacja Pan/Tilt |
| `PositionGeometry.ts` | `AnalyzePositionGeometry()` — geometria rozstawu z pozycji 3D |
| `PositionResolver.ts` | `ResolvePositionPreset()` — wyliczanie wartości dla presetów pochodnych (fany, center, X, 3 FAN) |
| `PositionEngine.ts` | Silnik pozycji (szczegóły w pliku) |
| `PositionMacro.ts` | Makro #1000 `ABE BUILD GLOBAL POSITIONS` (temp presety 900–903, user vars `ABE_Pos_*`, MAtricks) |
| `Gobo.ts` | Presety Gobo (pool 3.x): logical gobos (WHEELSLOTINDEX + DMX mid%), rotacja = placeholdery STOP/SLOW/MID/FAST/SYMMETRICAL |
| `Beam.ts` | Presety Beam (pool 5.x): atrybuty FeatureGroup BEAM + Frost (semantycznie) + Prism (koło E) + placeholdery Iris/rotacji |
| `Focus.ts` | Presety Focus/Zoom (pool 6.x): Zoom Narrow/Mid/Wide + puste placeholdery Focus |
| `Strobe.ts` | Plan Strobe (NATIVE/SHUTTER/DIMMER) — **tylko plan, brak execute** |
| `Builder.ts` | `ExecutePresetCapturePlan()` — uniwersalny wykonawca planów capture |
| `Manager.ts` | Warstwa orkiestracji planów (position/dimmer/beam); rejestracja presetów w Registry odbywa się w funkcjach trybów testowych (`Debug/PresetBuildExecute.ts`) |
| `Types.ts` | Typy planów: `ABEPresetDefinition`, `ABEPresetCaptureStep`, kategorie |

### Pozostałe
| Plik | Odpowiedzialność |
|---|---|
| `src/ABE_Showfile/plugin.ts` | Entry point `Main(...)`, dispatch trybów `ABE_Debug`, `export = [Main]` |
| `src/ABE_Showfile/Debug/PresetPlanTests.ts` | Tryby read-only planów presetów (2, 7, 12, 14/16, 15, 22) + 23 (`TestStrobeCommand`, wykonuje `Cmd`) |
| `src/ABE_Showfile/Debug/PresetBuildExecute.ts` | Tryby zapisujące presety (9, 10, 13, 17, 18) + helpery rejestracji (`Register*PresetPlan`, `GetPresetNumberFromStoreCommand`) |
| `src/ABE_Showfile/Debug/PositionTests.ts` | Tryby pozycji (3, 4, 5/6) |
| `src/ABE_Showfile/Debug/CapabilityDebug.ts` | Tryby diagnostyczne hierarchii/capability (25–31) |
| `src/ABE_Showfile/Debug/ShutterStrobeDebug.ts` | Tryby diagnostyczne Shutter/Strobe (19, 20, 21, 24) |
| `src/ABE_Showfile/Debug/Reports.ts` | `ReportDiscovery` (nieużywany; przeniesiony dosłownie) |
| `scripts/package.mjs` | Pakowanie `dist/ABE_Showfile` → `plugins/ABE_Showfile` (XML Path fix, varargi, wrapper entry point) |
| `grandma3-mcp.js` | Lokalny serwer MCP (Node) dla MA3 — narzędzie deweloperskie, nie część builda |

## 4. Numeracja

### 4.1 Strefy (`Core/Zones.ts`) — `[FAKT]`
- Strefa `Zxx`: `id` 1..99 (`MinZoneId=1`, `MaxZoneId=99`), klucz `Z` + id z paddingiem do 2 znaków.
- `start = id * 1000`, `end = id * 1000 + 999`.
- Domyślne nazwy: `SPOT 1, SPOT 2, BEAM, WASH, LEDBAR, FX, BLINDER`.
- Liczba stref: `ABE_ZoneCount` (global var) lub maks. id znalezione w patchu (większa z wartości).
- Nazwa strefy: override `ABE_ZoneNameOverride_<Zxx>` > nazwa grouping z patchu > domyślna.

### 4.2 Fixtury (`Fixtures/Numbers.ts`) — `[FAKT]`
- Grouping fixture (master strefy) ma numer `zone.start` (1000, 2000, ...).
- Fixtury strefy: `zone.start + 1` .. `zone.end`.

### 4.3 Grupy (`Groups/Numbers.ts`) — `[FAKT]`
Numery są lokalne dla bloku strefy (`zone.start + offset`):

| Offset | Rola |
|---|---|
| 0 | ALL |
| 1 | GRID |
| 2 | LINEAR |
| 3 | **MASTER** (używany jako selekcja przy generowaniu presetów) |
| 4 / 5 | ODD / EVEN (pixel / selection order) |
| 6 / 7 | FIX ODD / FIX EVEN (całe fizyczne fixtury) |
| 10 + (d-1)*3 (+0/+1/+2) | DOMAIN d: MASTER / GRID / LINEAR |
| 20 + (d-1)*2 (+0/+1) | DOMAIN d: ODD / EVEN |
| 100 + i | Grupy pozycyjne (użytkownik) |

### 4.4 Presety (`Presets/Numbers.ts`, pliki generatorów) — `[FAKT]`

| Pool | Kategoria | Numeracja |
|---|---|---|
| **1.x** | Dimmer | `zone.start + offset`, offset 0..10 (0%..100%) |
| **2.x** | Position | **globalne** 1..22 (niezależne od strefy); kalibracja: 1 STRAIGHT LOW, 2 STRAIGHT MID, 3 STRAIGHT UP, 11 CENTER MID — utrzymywane ręcznie przez użytkownika, generator ich nie nadpisuje |
| **3.x** | Gobo | `zone.start + offset`, offset od 0: logical gobos, potem 5 placeholderów rotacji per `GoboXPos` |
| **5.x** | Beam | `zone.start + offset`, offset od `PRESET_BEAM_EFFECT_START` (= 0); kolejność: odkryte atrybuty BEAM (ChannelSety), potem Iris placeholdery, potem Prism (koło E) + rotacja |
| **6.x** | Focus/Zoom | `zone.start + offset`, offset od 0: Zoom Narrow/Mid/Wide, potem placeholdery Focus |
| — | Strobe | brak poolu — generator robi tylko plan (nie zapisuje); praca odłożona, patrz `REQUIREMENTS.md` R4 |
| 2.900–2.903 | Position temp | `zone.start + 900..903` — presety tymczasowe makra pozycyjnego (usuwane przez makro) |

> `[HIPOTEZA]` Pool **4.x nie jest używany** przez żaden generator — nie ma w kodzie zapisu do poolu 4.
> Może być zarezerwowany pod przyszły generator (np. Color), ale nie ma na to dowodu w kodzie.

### 4.5 Makro
- `PositionMacro.ts`: `POSITION_MACRO_NUMBER = 1000`, nazwa `ABE BUILD GLOBAL POSITIONS`.
- Buduje presety pochodne (FAN IN/OUT, CENTER, X, 3 FAN) z kalibracji 1/2/3/11 przy użyciu
  user variables `ABE_Pos_MinPanBase`, `ABE_Pos_MaxPan`, `ABE_Pos_MinPan` i temp presetów 2.900–2.903.
- Makro **usuwa** presety 2.4–2.10 oraz 2.12–2.22 przed odbudową (zostają kalibracje 1/2/3/11).

### 4.6 Rejestr (`Core/Registry.ts`) — `[FAKT]`
- Global vars: `ABE_Registry_Index` (lista ID), `ABE_Registry_<ID>` (payload `wersja|typ|numer|strefa|fixtureType|grupa|atrybut|logicalIndex|stabilna nazwa`), `ABE_Registry_Version` (= "3").
- `RegisterObject()` dodatkowo wykonuje `Label Preset <numer> "<stabilna nazwa>"` dla presetów.

## 5. Przepływy danych — szczegóły

### Discovery (`Fixtures/Discovery.ts`) — `[FAKT]`
- `DiscoverFixture()`: numer/name z `fixture.no` / `fixture.name`, subfixtury przez rekurencyjną iterację dzieci, capability przez `DetectCapabilities()`, profile przez `BuildFixtureProfile()`, pozycja przez `fixture.Get("Pos X")` itd.
- Profile: `multiInstance` (więcej niż 1 subfixtura), `hierarchical` (głębokość > 2), `domainKeys` (klucz domeny z adresu `numer.klucz.liść`).

### Capability model (`Fixtures/Capabilities.ts`) — `[FAKT]`
- `DetectCapabilities()`: iteruje UI channels (`GetUIChannels(fixture, true)`), nazwa atrybutu z `SUBATTRIBUTE` lub `GetAttributeByUIChannel`, FeatureGroup przez hierarchię Feature/FeatureGroup, ChannelSety przez `GetChannelFunction` → dzieci.
- `ApplyAttributeName()`: proste mapowanie nazw na flagi (dimmer/pan/tilt/color/zoom/focus/gobo/prism/frost/strobe/shutter).
- `ResolveSemanticCapabilityModel()`: rekurencyjny zbiór atrybutów z całej hierarchii fixture (ROOT/MODULE/PIXEL_GROUP/INSTANCE) z rolami semantycznymi (`ClassifySemanticRoles`).
- Native strobe: `ResolveNativeStrobeCapability()` — funkcje rodzeństwa ChannelFunction Shutter1 klasyfikowane jako STROBE/RANDOM/PULSE/MODE.

### Generowanie presetów — `[FAKT]`
Każdy krok capture (`ABEPresetCaptureStep`) to: `selectionCommand` (ClearAll; Group MASTER),
`valueCommand` (Attribute At ChannelSet lub At wartość), `storeCommand`
(`Store Preset <pool>.<numer> "<nazwa>" /Overwrite /NoConfirmation`), `clearCommand` (ClearAll).
Wykonawca: `Presets/Builder.ts` `ExecutePresetCapturePlan()`.

Wartości presetów pochodzą z rzeczywistych ChannelSetów fixture'a, gdy są dostępne (wymaganie R3,
`docs/REQUIREMENTS.md`); presetowe placeholdery (Iris, rotacja prism/gobo, Focus) celowo nie piszą wartości
(decyzje D7/D8/D17, `docs/DECISIONS.md`).

### Registry — `[FAKT]`
Wykorzystywane przez Beam (`RegisterBeamPresetPlan` w `Debug/PresetBuildExecute.ts`; nieużywane) i Gobo
(`RegisterGoboPresetPlan`, `RegisterGoboRotationPresetPlan`) do rejestrowania wygenerowanych
presetów i nadawania stabilnych nazw (`GetStablePresetName`).

## 6. Znane luki w dokumentacji/architekturze

- Generator Color nie istnieje (typ `COLOR` w `Presets/Types.ts` i role `COLOR`/`COLOR_RGB` w modelu są gotowe, patrz `docs/CURRENT_STATUS.md`).
- Funkcje testowe (`Debug*`, `Test*`) zostały wydzielone z `plugin.ts` do `src/ABE_Showfile/Debug/` (ABE-T01); `plugin.ts` jest cienkim dispatcherem.
- `PRESET_BEAM_ZOOM_NARROW`..`PRESET_BEAM_STROBE_FULL` (100–116) w `Presets/Numbers.ts` są **nieużywane** (martwe stałe) — aktualny generator Beam startuje od offsetu 0.
- `Presets/index.ts` nie eksportuje Beam/Focus/Gobo/Strobe (niekompletny barrel) — importy w `plugin.ts` sięgają plików bezpośrednio.
- `Fixtures/Manager.ts` i `Presets/PositionEngine.ts` są nieużywane w głównym pipeline (tylko re-export przez `index.ts`).
- `Shutter1` jest wykluczony z generatora Beam — decyzja D9 (`docs/DECISIONS.md`), wymaganie R2 (`docs/REQUIREMENTS.md`).