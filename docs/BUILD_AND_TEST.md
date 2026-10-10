# BUILD_AND_TEST — budowanie, pakowanie, testowanie ABE Showfile Framework

> `[FAKT]` — potwierdzone w kodzie/plikach repozytorium; `[HIPOTEZA]` — niezweryfikowane;
> `[TEST]` — wymaga sprawdzenia na konsoli MA3.

## 1. Wymagania

- Node.js + npm (wersje wg `package.json`; lockfile w repo).
- Zależności dev: `typescript`, `typescript-to-lua` (^1.36), `grandma3-tstl-plugin`, `grandma3-types`,
  `lua-types`, `@types/node`, `@typescript-to-lua/language-extensions`.
- Zależności runtime (tylko dla `grandma3-mcp.js` — nie są częścią pluginu): `@modelcontextprotocol/sdk`, `dotenv`.
- Docelowa wersja grandMA3: `2.4.2.2` (`gma_version` w package.json, `DataVersion` w XML).

## 2. Komendy

| Komenda | Działanie | Uwaga |
|---|---|---|
| `npm install` | instaluje zależności | wymagane raz po klonie |
| `npm run typecheck` | `tsc --noEmit` — kontrola typów bez emisji plików | pierwszy krok standardowej kontroli |
| `npm run build` | `tstl` → `dist/ABE_Showfile/main.lua` | **nie modyfikuje `plugins/`** |
| `npm run dev` | `tstl --watch` | do ciągłej kompilacji |
| `npm run package` | build + `node scripts/package.mjs` | **USUWA i odtwarza `plugins/ABE_Showfile/`** — operacja destrukcyjna; wymaga zgody użytkownika |

**Standardowa kolejność kontroli po zmianach:** `npm run typecheck` → `npm run build`.
Typecheck nie emituje plików (`--noEmit`) i jako pierwszy wychwytuje błędy typów;
build kompiluje TypeScript do Lua. Oba kroki muszą przejść przed dalszymi działaniami.

### `scripts/package.mjs` — co robi z outputem
1. Kasuje `plugins/ABE_Showfile/` i kopiuje `dist/ABE_Showfile/` na jego miejsce.
2. W XML: zamienia `Path="/dist/ABE_Showfile"` → `Path="/ABE_Showfile"`.
3. W `main.lua`: podmienia sygnaturę `Main(displayHandle, argument)` → `Main(displayHandle, argument, ...)`
   i wstrzykuje `signalTable = select(3, ...)` / `pluginComponent = select(4, ...)`.
4. Kompatybilny wrapper entry point dla starszych bundli:
   `if type(____entry) == "table" and ____entry.Main ~= nil then return ____entry.Main end`.
   Aktualny build zwraca funkcję `Main` bezpośrednio (kontrakt `export = [Main]`).

## 3. Wdrażanie (deploy)

- Produktem wdrożeniowym jest katalog **`plugins/ABE_Showfile/`** (XML + `main.lua`).
- Repozytorium **nie zawiera skryptu deploy** — kopiowanie do katalogu pluginów MA3 wykonuje użytkownik ręcznie.
- `[HIPOTEZA]` Ścieżki docelowe (z `grandma3-mcp.js`, konfiguracja lokalna, nie część builda):
  `C:\ProgramData\MALightingTechnology\gma3_2.4.2\shared\resource\lib_plugins\...` — do weryfikacji na docelowej konsoli.

## 4. Testowanie

### 4.1 Testy zautomatyzowane
**Nie istnieją testy jednostkowe.** Brak skryptu `test` w `package.json`, brak plików `*.spec.ts`/`*.test.ts` w repo.
Dostępny jest gate kontroli typów: `npm run typecheck` (`tsc --noEmit`) — nie jest to test behawioralny.
Jedyną formą testów behawioralnych jest uruchamianie pluginu na konsoli MA3 z ustawionym `ABE_Debug`.

### 4.2 Tryby `ABE_Debug` (pełna mapa, zweryfikowana w `src/ABE_Showfile/plugin.ts:991-1022`)

Ustawienie: global var `ABE_Debug` na wartość z tabeli, potem uruchom plugin (np. przez makro/`Plugin`).
Wartość odczytywana przez `GetVar(GlobalVars(), "ABE_Debug")`.

| `ABE_Debug` | Funkcja | Charakter | Pisze do showfile? |
|---|---|---|---|
| 1 | `DebugSubfixtures()` | diagnostyczny (Echo) | nie |
| 2 | `TestDimmerPresetBuild()` | plan Dimmer (Echo) | nie |
| 3 | `TestGlobalPositionBuildPlan()` | plan pozycji | tylko `ClearAll` na końcu |
| 4 | `TestDerivedGlobalPositionBuildExecute()` | build pochodnych pozycji | **tak** (Store Preset 2.x) |
| 5 | `TestPositionMacroBuild()` | tworzy makro #1000 | **tak** (Store/Set Macro, temp presety) |
| 6 | `TestPositionMacroBuild()` | duplikat trybu 5 | **tak** |
| 7 | `TestGoboPresetBuild()` | plan Gobo (Echo) | nie |
| 8 | `DebugGoboChannelSetPlan()` | diagnostyka gobo (Echo) | nie |
| 9 | `TestGoboPresetBuildExecute()` | build gobo | **tak** (Store Preset 3.x) |
| 10 | `TestGoboRotationPlaceholderBuild()` | placeholdery rotacji gobo | **tak** (Store Preset 3.x) |
| 11 | `DebugRegistry()` | dump rejestru (Echo) | nie |
| 12 | `TestBeamPresetBuild()` | plan Beam (Echo) | nie |
| 13 | `TestBeamPresetBuildExecute()` | build Beam | **tak** (Store Preset 5.x) |
| 14 | `TestPrismWheelMapping()` | diagnostyka koła prism (Echo) | nie |
| 15 | `TestFocusPresetBuild()` | plan Focus/Zoom (Echo) | nie |
| 16 | `TestPrismWheelMapping()` | duplikat trybu 14 | nie |
| 17 | `TestZoomPresetBuildExecute()` | build samych presetów Zoom | **tak** (Store Preset 6.x) |
| 18 | `TestFocusPlaceholderBuildExecute()` | placeholdery Focus | **tak** (Store Preset 6.x) |
| 19 | `TestShutterDiscoveryDebug()` | diagnostyka Shutter (Z04) | nie |
| 20 | `TestShutterHierarchyDebug()` | hierarchia Shutter (Z04) | nie |
| 21 | `TestNativeStrobeDiscoveryDebug()` | native strobe (Z05) | nie |
| 22 | `TestStrobePlan()` | plan Strobe (Echo) | nie |
| 23 | `TestStrobeCommand()` | test komend ChannelSet w programistce | **częściowo** — wykonuje `Cmd` (`Fixture`, `Attribute At ChannelSet`), **bez Store**; banner w kodzie deklaruje "NOTHING IS STORED" |
| 24 | `TestStrobeHierarchyDebug()` | hierarchia strobe (Z06/Z07) | nie |
| 25 | `TestFullChannelHierarchyDebug()` | pełna hierarchia kanałów (Z06/Z07) | nie |
| 26 | `TestAdvancedChannelHierarchyDebug()` | zaawansowana hierarchia (Z06/Z07) | nie |
| 27 | `TestFixtureSubfixtureHierarchyDebug()` | hierarchia fixture/subfixture (Z06/Z07) | nie |
| 28 | `TestCapabilityHierarchyDebug()` | hierarchia capability (Z06/Z07) | nie |
| 29 | `TestSemanticCapabilityDebug()` | model semantyczny (fixtury 6001, 7001) | nie |
| 30 | `TestSemanticRolesDebug()` | role semantyczne (6001, 7001) | nie |
| 31 | `TestViperCapabilityHierarchyDebug()` | hierarchia capability (Z01, pierwsza fixtura) | nie |

> Uwagi:
> - Tryby 5≡6 i 14≡16 to duplikaty (ten sam kod pod dwoma numerami).
> - Tryby 4, 5/6, 9, 10, 13, 17, 18 **zapisują do showfile'a** — wymagają wyraźnej zgody użytkownika (zasada 8 AGENTS.md).
> - Tryby 19–31 są zakodowane na konkretne strefy/fixtury (Z04–Z07, 6001, 7001, Z01) — wynikają z bieżącego patchu testowego; `[FAKT]` w kodzie, przydatność na innym rigu `[TEST]`.

### 4.3 Procedura sugerowana przy zmianach

1. `npm run typecheck` — kontrola typów bez emisji plików (pierwsza bramka).
2. `npm run build` (za zgodą użytkownika) — sprawdź, czy kompilacja do Lua przechodzi.
3. Uruchom na konsoli MA3 tryb read-only odpowiadający zmianie (np. 12 dla Beam) — weryfikacja planu.
4. Dopiero po akceptacji użytkownika: tryb zapisujący (np. 13) na pierwszej fixturze strefy.
5. Po buildzie zapisującym sprawdź registry (`ABE_Debug=11`) i nazwy presetów.

### 4.4 Znane pułapki budowania

- `try/catch` kompiluje się do `pcall` — `break` wewnątrz `try` to błąd składni Lua
  ("break outside loop"), który potrafi wyłączyć cały plugin ("no reference to main function found").
  Komentarz w `Fixtures/Patch.ts:269-273`.
- Nie zmieniaj `export = [Main]` w `plugin.ts` ani wrappera w `package.mjs` bez potrzeby —
  patrz `docs/GRANDMA3_REFERENCE.md` (kontrakt entry point).