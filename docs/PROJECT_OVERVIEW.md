# PROJECT_OVERVIEW — ABE Showfile Framework

> Oznaczenia: `[FAKT]` — potwierdzone w kodzie (`src/ABE_Showfile/`) lub na grandMA3 2.4.2.2 (wynik testu),
> `[HIPOTEZA]` — niezweryfikowane, `[TEST]` — wymaga sprawdzenia na konsoli MA3.
> Data przeglądu: 2026-10-15, branch `review/opencode-full-state`.

## 1. Cel projektu

Plugin grandMA3 (TypeScript → Lua przez TypeScriptToLua), który **generuje i utrzymuje strukturę showfile'a**
dla istniejącego rigu: grupy, presety (Dimmer, Color, Position, Gobo, Beam, Focus/Zoom), makra pozycji i rejestr
obiektów. Każda generacja jest idempotentna i weryfikowalna.

Zasada nadrzędna: **ręcznie patchowany showfile jest źródłem prawdy dla patchu.** Plugin nie tworzy patchu —
odkrywa go (`Patch()` → strefy → fixtury), waliduje i na tej podstawie generuje obiekty.

Wersja `0.1.0`; docelowa wersja MA3 `2.4.2.2` (`gma_version` w `package.json`). `[FAKT]`

## 2. Architektura

```
Main (plugin.ts)                              wejście pluginu (1 argument wywołania; uchwyt w argumentach ładowania)
  │
  ├─ ABE_Debug ∈ {1..38, 40..43}  → tryb diagnostyczny / sekcja (Debug/*, Sections/Commands)
  └─ ABE_Debug puste / "0" / "44" → GUI (UI/Shell.ts) ── strony: Build/Verify everything, Sections, Zones & groups
  │
DiscoverPatch()  (Fixtures/Discovery.ts)     1. odkrycie: strefy (grouping 1000, 2000, …), fixtury, subfixtury,
  │                                             profile, pozycja 3D, capability model
ValidateDiscovery() (Fixtures/Validation.ts) 2. walidacja strukturalna (błąd → przerwanie)
  │
Sections/ (warstwa sekcji)                   3. wspólny interfejs: plan / run / verify
  │   11 sekcji: groups, position_derived, position_macro, dimmer, color, color_appearance,
  │   gobo, gobo_rotation, beam, zoom, focus_placeholders
  │
Presets/*.ts  + Groups/*.ts                  4. plany: ABEPresetCaptureStep[] (selection → value → store → clear)
  │
ExecutePresetCapturePlan() (Presets/Builder.ts)  5. wykonanie: Cmd() w programmerze + Store/Label/Assign
  │
Core/Registry.ts                             6. rejestr obiektów w GlobalVars (wersja 4)
```

`Sections/RunAll` i `VerifyAll` wykonują wszystkie sekcje; tryby 40/41 to ich wejście z linii komend. `[FAKT]`

## 3. Mapa modułów (`src/ABE_Showfile/`)

| Katalog / plik | Odpowiedzialność |
|---|---|
| `plugin.ts` | `Main`, dispatch `ABE_Debug`, domyślne wejście GUI, `export = [Main]` (kontrakt entry point — nie zmieniać) |
| `Core/Zones.ts` | Strefy `ABEZone` (`Zxx`), nazwy, `ABE_ZoneCount`, override nazw |
| `Core/Numbers.ts` | Przeliczenia numer ↔ offset w bloku strefy (`GetZoneNumber`, `IsZoneNumber`, `GetZoneOffset`) |
| `Core/Registry.ts` | Rejestr obiektów w GlobalVars, `ABE_REGISTRY_VERSION = "4"`, stabilne nazwy presetów |
| `Core/PoolRead.ts` | Odczyt puli presetów z MA3 (`ReadPresetPool`, `SplitPresetAddress`) |
| `Core/ProgrammerRead.ts` | Odczyt wartości z programmera (`ReadSelectionAttribute`, np. RGB przy `At Preset 4.n`) |
| `Core/ConfigUI.ts`, `Core/UI/*` | Callbacki i mini-builder UI; UI stref nie jest wywoływane z `Main` `[FAKT]` |
| `UI/Shell.ts` | Powłoka GUI (poziom 2, UX): Build/Verify everything, lista sekcji (ostatni wynik, RUN/VERIFY/DETAILS), strona sekcji z parametrami, podglądem planu i zapisem parametrów przy każdej akcji (walidacja `int`) |
| `Sections/Types.ts`, `Registry.ts` | Typ `ABESection` (plan/run/verify), rejestracja, `RunSection`, `RunAll`, `VerifyAll` |
| `Sections/Builtin.ts` | 11 wbudowanych sekcji (patrz §2) |
| `Sections/Params.ts`, `Checks.ts` | Parametry sekcji w GlobalVars; kontrole weryfikacji |
| `Sections/Commands.ts` | Tryby 40–43 (Build All, Verify All, lista, jedna sekcja z `ABE_Section`) |
| `Fixtures/Discovery.ts`, `Patch.ts`, `Numbers.ts` | Odkrywanie patchu, dostęp do MA3, numeracja fixtur |
| `Fixtures/Capabilities.ts`, `Types.ts` | Capability model, role semantyczne (DIMMER/COLOR/GOBO/BEAM/…) |
| `Fixtures/Validation.ts` | Walidacja grouping, zakresów, duplikatów |
| `Groups/Manager.ts`, `Config.ts`, `ConfigUI.ts`, `Numbers.ts`, `PositionGroups.ts`, `FixtureOddEven.ts` | Generowanie grup (ALL, GRID, LINEAR, MASTER, ODD/EVEN, FIX ODD/EVEN, domeny, pozycyjne) i ich konfiguracja |
| `Presets/Numbers.ts` | Stałe numeracji (pule, pozycje, Dimmer globalny, Color globalny) |
| `Presets/Dimmer.ts` | Dimmer globalny 1.1–1.11 (`BuildGlobalDimmerCapturePlan`) |
| `Presets/Color.ts`, `ColorAppearance.ts`, `Definitions.ts` | Color globalny 4.1–4.18 (żele MA/Lee), Appearance 101–118 z odczytem RGB |
| `Presets/Position.ts`, `PositionCalibration.ts`, `PositionGeometry.ts`, `PositionResolver.ts`, `PositionEngine.ts` | Pozycje globalne 1–22, geometria 3D, kalibracja DOWN/MID/UP, rozwiązywanie presetów pochodnych |
| `Presets/PositionMacro.ts` | Makro `ABE BUILD GLOBAL POSITIONS` (#1000) |
| `Presets/Gobo.ts`, `Beam.ts`, `Focus.ts` | Generatory Gobo (pool 3.x), Beam (5.x), Focus/Zoom (6.x) |
| `Presets/Strobe.ts` | **Tylko plan** (`BuildStrobePlan`), brak `execute` (T03/T04, odłożone) |
| `Presets/Builder.ts` | `ExecutePresetCapturePlan()` — wspólny wykonawca planów |
| `Presets/Manager.ts` | Orkiestracja planów (pozycje, Dimmer globalny, Beam) |
| `Presets/Registration.ts` | Rejestracja obiektów w Registry po buildzie (Dimmer, Color, Beam, Gobo) |
| `Debug/*.ts` | Tryby diagnostyczne: `PresetPlanTests` (read-only), `PresetBuildExecute` (zapisujące), `DimmerTests`, `ColorTests`, `PositionTests`, `CapabilityDebug`, `ShutterStrobeDebug`, `Reports` |

Poza `src/`: `scripts/package.mjs` (pakowanie `dist/` → `plugins/`), `scripts/run-unit-tests.mjs` (testy),
`tests/unit/` (testy `node:test` czystej logiki), `tools/ma3-bridge/` (most Claude Code ↔ grandMA3 — narzędzie
deweloperskie, nie część pluginu) `[FAKT]`.

## 4. Numeracja

### 4.1 Strefy — `[FAKT]` (`Core/Zones.ts`)
- `Zxx`: id 1..99, `start = id × 1000`, `end = id × 1000 + 999`.
- Grouping fixtury strefy = `start` (1000, 2000, …); fixtury `start+1 .. end`.
- Domyślne nazwy: `SPOT 1, SPOT 2, BEAM, WASH, LEDBAR, FX, BLINDER`; override: `ABE_ZoneNameOverride_Zxx`.

### 4.2 Grupy — `[FAKT]` (`Groups/Numbers.ts`, offset w bloku strefy)
| Offset | Rola |
|---|---|
| 0 / 1 / 2 / 3 | ALL / GRID / LINEAR / MASTER |
| 4 / 5 | ODD / EVEN (pixel) |
| 6 / 7 | FIX ODD / FIX EVEN (całe fizyczne fixtury) |
| 10 + (d−1)×3 (+0/1/2) | domena d: MASTER / GRID / LINEAR |
| 20 + (d−1)×2 (+0/1) | domena d: ODD / EVEN |
| 100 + i | grupy pozycyjne |

### 4.3 Pule presetów — `[FAKT]`
| Pool | Zawartość | Numeracja |
|---|---|---|
| **1.x** | Dimmer **globalny** | `1.1 OFF … 1.11 FULL` (10% co krok), scalany `/Merge` ze stref z dimmerem |
| **2.x** | Position **globalny** | `2.1–2.22` (sloty 1–22). Kalibracje 1, 2, 3, 11 — ręczne, generator ich nie nadpisuje; 2.4–2.10 i 2.12–2.22 odbudowuje makro |
| 2.900–2.903 | Position temp | presety tymczasowe makra (usuwane przez makro) |
| **3.x** | Gobo | zone-local, `zone.start + offset`; logical gobos, potem placeholdery rotacji |
| **4.x** | Color **globalny** | `4.1–4.18` (żele MA/Lee), scalane `/Merge` z 7 stref |
| **5.x** | Beam | zone-local, offset od `PRESET_BEAM_EFFECT_START = 0` |
| **6.x** | Focus/Zoom | zone-local, offset od 0 |
| — | Strobe | brak poolu (tylko plan) |

Appearance Color: `101–118` (`100 + numer presetu`); 1–15 to wbudowane wyglądy MA3 i nie są nadpisywane. `[FAKT]`
Stałe Beam `PRESET_BEAM_ZOOM_*..STROBE_*` (100–116) i legacy zone-local Dimmer zostały usunięte (D24). `[FAKT]`

### 4.4 Makro pozycji — `[FAKT]` (`PositionMacro.ts`)
`POSITION_MACRO_NUMBER = 1000`, nazwa `ABE BUILD GLOBAL POSITIONS`. Używa user variables `ABE_Pos_*` i temp presetów
2.900–2.903; korzysta z MAtricks (FAN 3).

### 4.5 Rejestr — `[FAKT]` (`Core/Registry.ts`)
- Global vars: `ABE_Registry_Index` (lista ID), `ABE_Registry_<ID>` (payload), `ABE_Registry_Version = "4"`.
- Wersja 4 obejmuje Dimmer (11), Color (18), Beam (45), Gobo (87) — zgodność z pulami 100% (T09, 161 wpisów).
- Focus i Position nie są rejestrowane. Osierocone `ABE_Registry_*` z wersji 3 zostają. `[TEST]` (kasowanie zmiennej)

## 5. Tryby `ABE_Debug` — `[FAKT]` (`plugin.ts`)
Pełna mapa read-only / zapisująca: `docs/BUILD_AND_TEST.md`. Skrót:
- **1** subfixtury, **2** plan Dimmer globalnego (read-only), **3–6** pozycje, **7** plan Gobo, **9–10** Gobo (zapis, rotacja),
  **11** rejestr, **12** plan Beam, **13** Beam (zapis), **14/16** prism, **15** plan Focus, **17–18** Zoom/Focus (zapis),
  **19–21, 24** shutter/strobe (diagnostyka), **22** plan Strobe, **23** komendy strobe (wykonuje `Cmd`, bez Store),
  **25–31** hierarchia capability.
- **32** plan Color, **33** Color (zapis), **34** Appearance Color (zapis), **35** Dimmer globalny (zapis),
  **36** odczyt Dimmer, **37** sonda programmera, **38** odczyt Color.
- **40** Build All, **41** Verify All, **42** lista sekcji, **43** jedna sekcja (`ABE_Section`).
- Puste / `0` / `44`: GUI.

## 6. Mosty i narzędzia
- **Most MA3** (`tools/ma3-bridge/`): OSC `/cmd` (127.0.0.1:9000) → `handler.lua` → odpowiedź plikiem. Narzędzia MCP:
  status, komendy, testy trybów, deploy, snapshot/diff, introspekcja. Zakres trybów 1–43 (`MODE_MAX` w `handler.lua`,
  `ALL_MODES` w `bridge.mjs`). `[FAKT]`
- **Wdrożenie:** `npm run typecheck` → `npm run build` → `scripts/package.mjs` (`plugins/`). `package` usuwa i odtwarza
  `plugins/ABE_Showfile/` — tylko za zgodą. Po restarcie MA3 plugin pochodzi z kopii w showfile (`ReloadUI All`). `[FAKT]`
- **Testy jednostkowe:** `npm run test` → `tsc -p tsconfig.test.json` (wyjście do `node_modules/.cache/`) →
  `scripts/run-unit-tests.mjs` (`node:test`). Obejmuje czystą logikę (geometria, kalibracja, numeracja); nie dotyka MA3.
  16/16 zielone 2026-10-15. `[FAKT]`

## 7. Stan i ograniczenia
- **Działa i zweryfikowane na MA3** (2026-10-12/13): Dimmer globalny, Color globalny + Appearance, rejestr v4,
  11 sekcji (Build All `executed=585 failed=0`, idempotentny; Verify `PASS 432/0`), GUI poziom 1.
- **Niedokończone:** Strobe `execute` (T03/T04, wymaga specyfikacji); rotacje Gobo/Prism i Iris to placeholdery
  z pustym `valueCommand`; Focus — placeholdery; BACKLIGHT/SPECIAL — puste presety; fallback koloru CMY/koło/makro.
- **Weryfikacja uproszczona:** grupy, makra pozycji i wygląd Color sprawdzane są przez istnienie, nie wartość.
- **GUI poziom 2 (UX)** — zrobione (2026-10-15): podgląd planu na stronie sekcji, ostatni wynik przy każdej sekcji,
  zapis i walidacja parametrów przy każdej akcji. Nie zrobione: edycja parametrów domenowych (żadna sekcja poza
  `focus_placeholders` nie ma parametrów; to nowe wymagania). Długie przebiegi nadal blokują UI — `[FAKT]`
  (sonda `Timer`/`coroutine` w MA3: obie zmienne istnieją, `Timer=function`, `coroutine=object`; czy istnieje
  nieblokujące wykonanie — `[TEST]`, niezweryfikowane).
- `[HIPOTEZA]` Limit długości łańcucha GlobalVars dla dużego rejestru — nie zweryfikowany.
- Szczegóły i kolejka: `docs/CURRENT_STATUS.md`, `docs/TASKS.md`; decyzje: `docs/DECISIONS.md`; wymagania: `docs/REQUIREMENTS.md`.
