# GRANDMA3_REFERENCE — zweryfikowane zachowania API grandMA3 i ograniczenia Lua/TSTL

> Konwencje oznaczeń (spójne z AGENTS.md):
> - `[FAKT]` — zachowanie potwierdzone w kodzie tego projektu i/lub oficjalnej dokumentacji grandMA3.
> - `[HIPOTEZA]` — niezweryfikowane założenie; nie projektuj na nim nowego kodu bez testu.
> - `[TEST]` — wymaga weryfikacji na konsoli MA3 (wersja docelowa 2.4.2.2).
> "W kodzie" oznacza `src/ABE_Showfile/` oraz `scripts/package.mjs` (stan: 2026-10-10).

## 1. Kontrakt entry point pluginu

- Plugin musi zwracać **funkcję entry** — inaczej MA3 zgłasza "no reference to main function found".
- W tym projekcie: `export = [Main]` w `src/ABE_Showfile/plugin.ts:59`. TSTL kompiluje to tak,
  że moduł `ABE_Showfile.plugin` zwraca funkcję `Main` (`dist/main.lua`: `return Main`).
- `scripts/package.mjs` dodaje kompatybilny wrapper dla starszych bundli zwracających tabelę
  (`if type(____entry) == "table" and ____entry.Main ~= nil then return ____entry.Main end`).
- `[FAKT]` Aktualny build (`dist/` i `plugins/`) zwraca funkcję bezpośrednio.

## 2. Kontekst wywołania pluginu (varargi)

- **`[FAKT]` (zweryfikowane 2026-10-13):** `Main` jest wywoływane z **jednym** argumentem (log: `main-args=1`), więc
  `context[2]`/`context[3]` nie istnieją. Tabela sygnałów i uchwyt komponentu przychodzą w argumentach
  **ładowania** pliku (`...` chunku): `(pluginName, componentName, signalTable, componentHandle)` (log: `load-args=4`).
- W TSTL dostęp do nich daje `$vararg` na poziomie modułu (`const loadArguments: any[] = [...$vararg]`); bundle
  przekazuje `...` chunku do modułu (`require("ABE_Showfile.plugin", ...)`). `plugin.ts` używa
  `loadArguments[2]` (tabela) i `loadArguments[3]` (komponent).
- `Button.Clicked = "<nazwa>"` wymaga `PluginComponent = <componentHandle>` i funkcji w **prawdziwej** tabeli sygnałów
  (`loadArguments[2]`). Wcześniejszy kod podstawiał `{}`, gdy `context.length < 3` — callbacki trafiały do tabeli,
  której MA3 nie czyta, więc przyciski nie reagowały (także w `Groups/ConfigUI`).
- Uruchomienie z linii komend/OSC: te same argumenty ładowania; `Main` dostaje tylko uchwyt wyświetlacza.
- `CurrentPlugin()` istnieje w API MA3, ale **nie jest używane**.
- Po restarcie MA3 plugin pochodzi z kopii zapisanej w showfile; nową wersję z `datapools/plugins` ładuje dopiero
  `ReloadUI All` (lub zapis showfile'a po wdrożeniu).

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

## 7a. Fakty zweryfikowane na konsoli przez most MA3 (2026-10-12, MA3 2.4.2.2 onPC)

Źródło: `tools/ma3-bridge/` (OSC `/cmd` + System Monitor w pliku). Wszystkie `[FAKT]`.

- **Komendy a odpowiedź MA3.** `pcall(Cmd, ...)` nie wykrywa odmowy: komenda odrzucona przez MA3 nadal daje
  `exec_ok=true`; błąd widać tylko w System Monitor (`Not allowed:...`, `Illegal object:...`,
  `Cannot Create Object:...`). Dlatego sukces komendy należy oceniać po logu, nie po wyniku `Cmd`.
- **`ReloadUI All` z Lua jest odrzucane** (`Not allowed:ReloadUI "All"`); działa jako bezpośrednie OSC `/cmd`.
- **Nieznane słowo na początku komendy** jest traktowane jako obiekt: `Illegal object:Fixture "<słowo>"`.
- **`Delete Preset 1.N /nc` działa; zakres `Delete Preset A Thru B` zwraca `Cannot Create Object`**, a `/NoConfirmation` nie
  jest poprawną opcją dla `Delete` (MA3 rozwija `/nc` do tej nazwy w komunikacie błędu).
- **Nazwy presetów są unikalne w puli**: przy duplikacie MA3 dopisuje `#2` (np. `10%#2`).
- **Presety są domyślnie `PRESETMODE = Universal` / `STOREDDATA = Universal`**; wartości są trzymane per atrybut,
  nie per fixtura (rozmiar presetu nie rośnie po dodaniu kolejnych stref).
- **`Store Preset <pool>.<n> "<nazwa>" /Overwrite|/Merge /NoConfirmation`** — pierwsze `/Overwrite` resetuje preset,
  kolejne `/Merge` dokładają fixtury (użyte dla globalnych Dimmer 1.x i Color 4.x).
- **`At Gel "<swatch>"."<żel>"`** (np. `At Gel "MA"."Red"`) jest akceptowane; MA3 przelicza kolor per typ fixture.
- **Pule presetów** `DataPool().PresetPools`: Dimmer(1), Position(2), Gobo(3), Color(4), Beam(5), Focus(6), Control(7),
  Shapers(8), Video(9). Pula pusta zgłasza `Count() = 0`; po pierwszym `Store` dostaje pojemność (np. Color: 1000).
- **Obiekty w puli są indeksowane NUMEREM** (`pool[n]`), nie kolejnością: iteracja od 1 do pierwszego `nil` pomija
  numery 1000+. `obj:Count()` zwraca pojemność puli, nie liczbę elementów.
- **Introspekcja obiektu**: `obj.name`, `obj.no`, `obj:GetClass()`, `obj:ToAddr()` (np. `Preset 4.3`),
  `obj:PropertyCount()`, `obj:PropertyName(i)`, `obj:Dump()` (wynik w System Monitor). `obj.class` zwraca `nil`;
  `obj:PropertyValue` nie istnieje.
- **Odczyt programmera działa** (zweryfikowane 2026-10-12, `Debug/ProgrammerRead.ts`):
  `const [sel] = SelectionFirst(true)` → `GetUIChannelIndex(sel, GetAttributeIndex("<Atrybut>"))` →
  `GetProgPhaser(ui, false)` → wartość w `phaser[1].absolute` (procent MA3 0..100; `phaser[0]` jest `nil`).
  `SelectionFirst`/`SelectionNext` zwracają `LuaMultiReturn<[any, number, number, number]>` i **trzeba je
  destrukturyzować** — zwykłe przypisanie TSTL opakowuje wynik w tablicę, a kolejne wywołania dostają tablicę
  i zwracają `nil`. `GetUIChannelIndex` zwraca `nil`, gdy zaznaczony obiekt nie ma atrybutu (np. `ColorRGB_R` na
  głównej fixturze fixtury pikselowej; leży na instancjach).
- **Zaznaczanie instancji**: `Fixture <n>.<k>` (komórka), `Fixture <n>.<k>.<m>` (liść pod modułem, np. ColorStrikeM
  `6001.1.1` = `Plate_Pixel_Group_1`). Grupa ALL strefy zawiera tylko obiekty główne; mimo to preset zapisany z
  `Group ALL` + `At Gel` zawiera kolor dla instancji (Universal) i po przywołaniu działa na instancjach.
- **Appearance** (`ShowData.Appearances`): wbudowane 1–15 (Macro, Plugin, Group, World, Sequence, Master, Sound,
  Subfixture, Fixture, View, Menu, User, ScreenConfig, Transparent, MAtricks) — nie nadpisywać. Działają:
  `Store Appearance <n> /Overwrite`, `Label Appearance <n> "<nazwa>"`, `Set Appearance <n> 'ImageMode' 'Bar'`,
  `Set Appearance <n> 'ImageR'|'ImageG'|'ImageB'|'ImageAlpha' '<0..255>'`, `Assign Appearance <n> At Preset <p>.<m>`
  (właściwość `APPEARANCE` presetu = `"<n> '<nazwa>'"`). Operacja `children` mostu nie widzi numerów 101+
  (iteruje do pierwszego `nil`); do weryfikacji używać `Dump()` presetu.
- **Wartości 8-bit**: `At 50` na kanale 8-bit daje po odczycie 49.8 (127/255), `At 100` daje 99.6 (255/256);
  kanały 16-bit dają 50.0 i 100.0.
- **System Monitor** to `app_terminal.exe` łączący się z `app_gma3` po TCP 127.0.0.1:30021; stdin dostaje `sysmon`.
  Drugi klient jest akceptowany; przy ponownym połączeniu MA3 odtwarza cały bufor.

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
## 8. Layout okien (ABE UI) — ustalenia z testów na MA3 2.4.2.2 (2026-10-15)
- `[FAKT]` Indeksowanie gridu jest 1-based: `grid[c]` i `grid[c][r]` zwracają obiekty dla `c ≥ 1, r ≥ 1`; `[c][0]` = nil.
- `[FAKT]` `grid.Columns = n` ustawia liczbę kolumn (liczba); `grid.Columns[i]` na tym obiekcie kończy się błędem
  `attempt to index a number value`. Typy z `grandma3-types` (`Columns: Record<number, Item>`) nie zgadzają się z tym.
- `[FAKT]` `grid[c][r]` zwraca komórki tylko dla części pozycji: w teście kolumna 1 miała wszystkie wiersze, kolumna 2
  tylko wiersze 1–5, kolumny 3–5 żadnych (mimo widocznych przycisków).
- `[FAKT]` Ustawienie `SizePolicy` na komórkach (`Stretch`/`Content`) powoduje, że całe okno się nie renderuje
  (czarny ekran, bez błędu w logu) — dwukrotnie.
- `[FAKT]` Odczyt `SizePolicy` po zapisie zwraca wartość zapisaną (`Stretch`).

## 9. Recepty sekwencji — wynik testu T14a (MA3 2.4.2.2, showfile ABE, 2026-10-15) `[FAKT]`
Test w showfile ABE (nie w oryginale), sekwencja testowa 9990, usunięta po teście. Sprawdzone w System Monitor.

| Komenda | Wynik w MA3 |
|---|---|
| `Store Sequence 9990 Cue 1 Part 1.1 /Overwrite` | **OK** (tworzy sekwencję, cue i linię receptury z programmera) |
| `Set Sequence 9990 Cue 1 Part 1.1 "Phase" 30` | **Illegal property** (komenda `Set` nie przyjmuje tej właściwości) |
| `Assign Fixture 1001 At Sequence 9990 Cue 1 Part 1.1` | **Illegal object** (selekcja fixtury nie jest akceptowana jako cel) |
| `Assign Group 1 At Sequence 9990 Cue 1 Part 1.1` | **OK** (selekcja grupy przypisana do linii receptury) |
| `Cook Sequence 9990 /Overwrite` | **OK** |
| `Attribute "Dimmer" At Phaser 1` | **OK** — NIE potwierdzono utworzenia phaser recipe (zob. niżej) |
| `Delete Sequence 9990 /NoConfirm` | **OK**; `ma3_diff` względem punktu wyjścia: identyczny (333 obiekty) |

**Wnioski i ograniczenia:**
- Standard recipe (linia z selekcją grupy + wartością z programmera) da się zapisać i „ugotować” komendami. Potwierdza to
  wzorzec z kodu TSZ Bump Stack / FX Setter.
- **Edycja właściwości linii receptury komendą `Set` nie działa** dla `"Phase"`. Bump Stack robi to przez Lua
  (`ObjectList(name)[1]:Set(prop, value)`). Lua jest na liście zakazanych w moście, więc ABE potrzebuje innej drogi
  (do ustalenia: nazwa właściwości z obiektu receptury, albo zapis przez programmer przed `Store`).
- **Nie potwierdzono phaser recipe.** `Attribute "Dimmer" At Phaser 1` zostało zaakceptowane, ale to nie jest
  utworzenie receptury fazowej; nie wiadomo, co zrobiło w programmerze. Test kroków fazowych wymaga innej metody.
- **Nie sprawdzono zawartości** ugotowanej sekwencji (czy wartość Dimmer 50 trafiła do cue). Odczyt liczbowych ścieżek
  przez `ma3_inspect` nie działa (zob. §Ograniczenia mostu), a eksport dałby to przy zgodzie na `Export`.
- Obserwacja: pojemność kontenera `Sequences` zmieniła się z 1000 na 9999 po utworzeniu sekwencji 9990 (nazwy bez zmian).

### 9.1 Dalsze wyniki T14b (2026-10-15, showfile ABE, sekwencja 9991 usunięta, diff identyczny) `[FAKT]`
- **Wartości receptur bez Lua:** ustawienie wartości w programmerze, potem `Store Sequence N Cue C Part P.L /Overwrite /NoConfirm`
  zapisuje tę wartość w linii. Test: Part 1 z `Attribute "Dimmer" At 30` → w eksporcie 15 phaserów `Absolute="30"`;
  Part 2 z `Attribute "Dimmer" At 70` → 15 phaserów `Absolute="70"`. `Cook Sequence N /Overwrite /NoConfirm` poprawny.
- **Ważne:** `Store` z programmera tworzy **phasery** (jeden na pozycję siatki, `IDType="0"`, `Attribute="Dimmer"`), a nie
  pojedynczą linię standard recipe. Potwierdza to, że linie w sekwencji starego show są phaserami.
- **Brak `/NoConfirm`** przy `Store` na istniejącym obiekcie: MA3 otwiera okno potwierdzenia, most nie odpowiada → wpis
  `User Canceled Command` i brak zapisu. Każda komenda zapisująca musi mieć `/NoConfirm`.
- **`Group 1` jest odrzucane** (`Illegal object`) w tej showfile; `Group 1000` (ALL, strefa 1) działa. Wcześniejsze
  `Assign Group 1 At …` zostało zaakceptowane, ale selekcja nie istnieje — nie traktować tego jako dowodu.
- **Eksport `Export Sequence N "nazwa" /NoConfirm`** działa i zapisuje XML do `gma3_library/datapools/sequences/` — to jest
  sposób odczytu zawartości sekwencji.
- Odrzucono w `ma3_send_command` (Lua zablokowane): dodanie operacji mostu `recipe_set` zostało zablokowane przez
  klasyfikator bezpieczeństwa jako „Create RCE Surface”. Nie obchodzono tego; decyzja o ewentualnym odblokowaniu należy
  do użytkownika (zob. propozycja wąskiej operacji w `docs/EFFECTS_DESIGN.md` §12).

### 9.2 Operacje mostu na liniach receptur (2026-10-15, showfile ABE, sekwencja 9990 usunięta, diff identyczny) `[FAKT]`
- `Store Sequence 9990 Cue 1 Part 1.1 /Overwrite /NoConfirm` z programmera (Dimmer 50) tworzy obiekt **`StandardRecipe 1`**
  (klasa `StandardRecipe`) — linia standard recipe, nie phaser.
- `ma3_obj_dump` na tej linii: pełna lista właściwości w logu MA3. Nazwy wielkimi literami, m.in. `X`, `Y`, `Z`,
  `XBLOCK`, `YBLOCK`, `XGROUP`, `YGROUP`, `XWINGS`, `XWIDTH`, `XSHUFFLE`, `XSHIFT`, `XINV`, `RELATIVE`, `SHUFFLEMODE`.
  Domyślnie `X`/`Y` = `None`, `XGROUP` = `None`.
- `ma3_recipe_set` `XGroup = 2`: odpowiedź `set=XGroup=2`; ponowny dump pokazuje `XGROUP = "2"` → zapis działa.
- Odmowa: `ma3_obj_dump` na nieistniejącej ścieżce → `invalid recipe path`.
