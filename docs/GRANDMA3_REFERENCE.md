# GRANDMA3_REFERENCE — zweryfikowane zachowania API grandMA3 i ograniczenia Lua/TSTL

> Konwencje oznaczeń (spójne z AGENTS.md):
> - `[FAKT]` — zachowanie potwierdzone w kodzie tego projektu i/lub oficjalnej dokumentacji grandMA3.
> - `[HIPOTEZA]` — niezweryfikowane założenie; nie projektuj na nim nowego kodu bez testu.
> - `[TEST]` — wymaga weryfikacji na konsoli MA3 (wersja docelowa 2.4.2.2).
> "W kodzie" oznacza `src/ABE_Showfile/` oraz `scripts/package.mjs` (stan: 2026-10-10).

## 1. Kontrakt entry point pluginu

- Plugin musi zwracać **funkcję entry** — inaczej MA3 zgłasza "no reference to main function found".
- W tym projekcie: `export = [Main]` w `src/ABE_Showfile/plugin.ts:1027`. TSTL kompiluje to tak,
  że moduł `ABE_Showfile.plugin` zwraca funkcję `Main` (`dist/main.lua`: `return Main`).
- `scripts/package.mjs` dodaje kompatybilny wrapper dla starszych bundli zwracających tabelę
  (`if type(____entry) == "table" and ____entry.Main ~= nil then return ____entry.Main end`).
- `[FAKT]` Aktualny build (`dist/` i `plugins/`) zwraca funkcję bezpośrednio.

## 2. Kontekst wywołania pluginu (varargi)

- MA3 wywołuje `Main(displayHandle, argument)`. `scripts/package.mjs:33-47` rozszerza sygnaturę do
  `Main(displayHandle, argument, ...)` i wstrzykuje:
  - `signalTable = select(3, ...)` — tabela sygnałów,
  - `pluginComponent = select(4, ...)` — komponent pluginu.
- `plugin.ts:981-987` czyta te same pozycje przez `context[2]`/`context[3]`.
- `[FAKT]` wzorzec varargów jest zakotwiczony w `package.mjs` (wymiana stringu w bundlu);
  zgodność z rzeczywistym wywołaniem `Main` przez MA3 wymaga weryfikacji na konsoli `[TEST]`.
- `CurrentPlugin()` istnieje w API MA3, ale **nie jest używane** — zastąpione varargami.

## 3. Dostęp do patchu

- `Patch()` → `patch.Stages` (tablica od 1) → `Stages[1]` → `.Fixtures` — `Fixtures/Patch.ts:8-68`. `[FAKT]`
- Fixtury i dzieci obiektów iterowane **numerycznie** od 1: `obj[1], obj[2], ...` aż do `nil` —
  `GetObjectChildren()` / `GetPatchFixtures()`. To główny wzorzec dostępu do drzewa MA3. `[FAKT]`
- Fixture handle: `fixture.no` (numer), `fixture.name` (nazwa). `[FAKT]`
- Pozycja 3D: `fixture.Get(fixture, "Pos X" | "Pos Y" | "Pos Z" | "Rot X" | "Rot Y" | "Rot Z")` —
  wartości liczbowe lub stringi parsowane `tonumber`. `[FAKT]` (Discovery.ts `BuildFixturePosition`)
- Dostęp do właściwości: `handle.Get(handle, property)`; właściwości dostępne też jako pola (`handle.NAME` itd.). `[FAKT]`
- Rodzic: `handle.Parent(handle)`. `[FAKT]` (Capabilities.ts `ReadParentHandle`)
- Adres: `handle.ToAddr(handle, true)` — zwraca łańcuch adresu; używane do nazw fallback. `[FAKT]` w kodzie; dokładny format adresu `[TEST]`.
- `FixtureType` — właściwość patch fixture; dzieci: `AttributeDefinitions`, `DMXModes`, `Wheels`. `[FAKT]` (Beam.ts)
- `GetSubfixture(numer)` — fallback do kanałów subfixtury. `[FAKT]` że używane w kodzie (Capabilities.ts:227); poprawność zwracanego obiektu `[TEST]`.

## 4. UI channels / atrybuty / ChannelSety

- `GetUIChannels(handle, true)` — tabela kanałów UI fixture. Iteracja w kodzie przez `for key in channels`. `[FAKT]`
- Kanał UI: `channel.INDEX` (indeks 1-based), `channel.SUBATTRIBUTE` (nazwa atrybutu). `[FAKT]`
- `GetAttributeByUIChannel(idx)` — przyjmuje **index-1** (wszystkie wywołania w kodzie: `GetAttributeByUIChannel(uiChannelIndex - 1)`). `[FAKT]`
- `GetAttributeIndex(name)` → indeks atrybutu; `GetChannelFunction(uiChannelIndex - 1, attributeIndex)` → obiekt ChannelFunction. `[FAKT]`
- Dzieci ChannelFunction = **ChannelSety** (każdy z `NAME`, `DMXFROM`, `DMXTO`, `PHYSICALFROM`, `PHYSICALTO`, `WHEELSLOTINDEX`). `[FAKT]` (Gobo.ts, Beam.ts)
- Nazwa ChannelSetu fallback: ostatni segment adresu (`ToAddr`) albo `#<index>`. `[FAKT]` (`GetChannelSetName`)
- Kanał "no feature" jest filtrowany z discovery (ChannelSet o nazwie "no feature"). `[FAKT]`
- Funkcje natywne strobe: rodzeństwo ChannelFunction Shutter1 o nazwach zawierających
  StrobeMode/StrobeRandom/PulseOpen/PulseClose/Strobe — klasyfikowane jako MODE/RANDOM/PULSE/STROBE. `[FAKT]` (Capabilities.ts `ClassifyNativeStrobeFunction`)
- FeatureGroup: hierarchia atrybut → `Feature` → rodzic = FeatureGroup; nazwy grup normalizowane
  (dimmer/position/gobo/color/beam/focus/control). `[FAKT]` (Capabilities.ts `ResolveFeatureGroup*`)

## 5. Koła (Wheels) — discovery prism

- `fixtureType.Wheels` (fallback `fixtureType.Get(fixtureType, "Wheels")`) → dzieci = koła,
  identyfikowane po nazwie (koło "E" = EffectWheel). `[FAKT]` (Beam.ts `DiscoverPrismChannelSets`)
- Dzieci koła = sloty; slot ma `NAME`; współrzędne DMX w ChannelSetach (24-bit: 0..16777215, przelicznik `/16777215*100`). `[FAKT]` (Gobo.ts `GetDMXPercent`)

## 6. Komendy (Cmd)

- `Cmd(łańcuch)` — wykonuje komendę MA3; błąd → wyjątek Lua (łapany przez try/catch). `[FAKT]` (Builder.ts `ExecuteCommand`)
- Wzorce komend w kodzie:
  - `ClearAll`
  - `Fixture <n>` / `Fixture <a> + <b>` / `Fixture <x> Thru <y>` / `Fixture <numer>.<domena>` (selekcja)
  - `Group <numer>`
  - `Attribute "<nazwa>" At ChannelSet <indeks-numeryczny>` (Beam, Gobo) — `[TEST]` zgodności obu form na konsoli
  - `Attribute "<nazwa>" At ChannelSet "<nazwa-setu>"` (Focus, Strobe)
  - `Attribute "Pan" At <wartość>` / `At <poziom>` (Dimmer)
  - `Attribute "Pan" At Absolute Physical $ABE_Pos_MaxPan Thru $ABE_Pos_MinPan` (PositionMacro)
  - `Store Preset <pool>.<numer> "<nazwa>" /Overwrite /NoConfirmation` (także `/Merge`)
  - `Label Preset <numer> "<nazwa>"`
  - `Store Group <numer> "<nazwa>" /Overwrite`
  - `Delete Preset 2.4 Thru 2.10`
  - `Store Macro <n>` / `Store Macro <n>.<linia>` / `Set Macro <n>.<linia> Property "Command" '<komenda>'` / `Property "Wait" <sekundy>`
  - `Set Selection MAtricks "XWings" 3` / `Reset Selection MAtricks`
  - `SetGlobalVar "<nazwa>" "<wartość>"` (Registry `WriteGlobalVar`)
- Zmienne: `GetVar(GlobalVars(), name)`, `SetVar`, `DelVar`; user variables przez `SetUserVariable`. `[FAKT]`
- `Echo(...)` — log do okna konsoli. `[FAKT]`

## 7. Ograniczenia Lua / TypeScriptToLua

- Docelowy runtime: **Lua 5.4** (`tsconfig.json` `luaTarget`), bundle do jednego pliku, `noHeader`.
- **`try/catch` kompiluje się do `pcall(function() ... end)`.** `break` wewnątrz `try` jest błędem
  składni Lua ("break outside loop") i potrafi zepsuć cały bundle — MA3 zgłasza wtedy
  "no reference to main function found". Komentarz ostrzegawczy w `Fixtures/Patch.ts:269-273`. `[FAKT]`
- `Number.isInteger`, `Number.isFinite`, `padStart`, `Math.max` — działają po kompilacji TSTL. `[FAKT]` (używane szeroko)
- `void wyrażenie` — kompiluje się do niczego (używane w `Definitions.ts:42`). `[FAKT]`
- Typy MA3 dostarcza `grandma3-types` + `grandma3-tsserver-plugin` (edytor) i `grandma3-tstl-plugin` (build). `[FAKT]` (package.json, tsconfig)
- `noImplicitSelf: true` — wywołania metod obiektów MA3 zapisywane jawnie (`obj.Get(obj, ...)`). `[FAKT]`

## 8. Hipotezy i rzeczy do sprawdzenia (NIE są faktami)

1. `[HIPOTEZA]` `select(3, ...)`/`select(4, ...)` to pozycje signal table / plugin component
   w każdej wersji MA3 (w projekcie zakotwiczone przez package.mjs; zweryfikowane tylko dla bieżącej konfiguracji).
2. `[TEST]` `Attribute "X" At ChannelSet <liczba>` vs `At ChannelSet "<nazwa>"` — obie formy akceptowane przez 2.4.2.2.
3. `[TEST]` `GetUIChannels(handle, true)` — znaczenie drugiego argumentu (`true`) i stabilność wyniku między wersjami MA3.
4. `[HIPOTEZA]` Wartości DMXFROM/DMXTO są 24-bitowe (0..16777215); kod tak je interpretuje (`Gobo.ts:34`).
5. `[TEST]` `ToAddr(handle, true)` zwraca adres używany do odzyskiwania nazw ChannelSetów — format adresu nie jest udokumentowany w repo.
6. `[HIPOTEZA]` `FixtureType.Wheels` istnieje dla wszystkich fixture type (w kodzie jest fallback `Get(..., "Wheels")`, a i tak `nil` jest obsługiwany).
7. `[TEST]` `Set Macro <n>.<linia> Property "Wait" <liczba>` — jednostka czasu (sekundy) wg intencji kodu (`MACRO_WAIT = 0.05`).
8. `[HIPOTEZA]` GlobalVars mają ograniczenia długości wartości; registry (`ABE_Registry_*`) może je osiągnąć przy dużej liczbie obiektów.