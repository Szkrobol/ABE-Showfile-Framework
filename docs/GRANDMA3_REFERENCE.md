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
- `[FAKT]` (MA3 2.5.1.1, 2026-11-05, potwierdził użytkownik) Szerokości kolumn działają przez `grid[2][kolumna]` (`[1]` = kolekcja wierszy, `[2]` = kolumn):
  `SizePolicy = "Fixed"` + `Size = "<px>"`, `Stretch` dla reszty. Wcześniejsze `grid[c][r]` indeksowało źle (stąd czarne okno i „brakujące" komórki).
  Jedna kolumna `Stretch` działa (SECTIONS); dwie kolumny `Stretch` obok siebie zwinęły się (paleta: gel/nazwa niewidoczne) — dawać stałe szerokości.
- `[FAKT]` Etykieta na kilka kolumn: `Anchors = { left: c1, right: c2, top: r, bottom: r }` (długi tekst nie jest ściskany w wąskiej kolumnie).
- `[FAKT]` Rozmiar okna: `BaseInput.W/H` ustawiane przy tworzeniu; zmiana rozmiaru = zamknięcie i ponowne otwarcie okna (przyciski SIZE -/+, `ABE_UI_Width/Height`).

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

## 10. MA3 2.5.1.1 — efekty i zmiany względem 2.4.2.2 (showfile ABE, 2026-10-25)
Oznaczenia: `[FAKT]` = sprawdzone na konsoli (komunikat w System Monitor, `Dump`/eksport), `[HIPOTEZA]`, `[TEST]`.
Wszystkie testy w showfile ABE; obiekty testowe usunięte, pliki `ABE_TEST_*` z tej sesji usunięte.

### 10.1 Środowisko 2.5
- `[FAKT]` `ma3.BigVersion` = `2.5.1.1`, **Lua 5.5** (w 2.4.2.2: 5.4). Kod ABE (TSTL, `luaTarget` 5.4) działa bez zmian: Verify All
  `PASS` na 2.5.1.1.
- `[FAKT]` `HelpLua` (zapis `gma3_library/grandMA3_lua_functions.txt`), różnice 2.4.2.2 → 2.5.1.1: nowa
  `GeneratePhasersForChannels`, `Aquire` → `Acquire`, `CompareHandle` ma 2 argumenty. Nic z tego nie jest używane w ABE
  (poza ewentualnie `GeneratePhasersForChannels`, zob. 10.4).
- `[FAKT]` Komunikaty zmieniły brzmienie: `Illegal object` → `Object not found`; `OK:ReloadUI` → `OK: ReloadUI "All"`
  (spacja i cudzysłowy); źródło wpisu `LUA :` → `MainTask :`. Wzorce w moście: `tools/ma3-bridge/server/tools.mjs`
  (odmowy) i `reload.mjs` (reload) zostały dostosowane.
- `[FAKT]` `app_terminal` 2.5 przy zapisie do pliku/potoku buforuje wyjście blokami (live System Monitor nie dociera);
  pod konsolą (ConPTY) działa. `sysmon <ip>` przyjmuje adres; bez adresu terminal łączy się z martwym `2.0.x.x`.
  Rozwiązanie: `tools/ma3-bridge/scripts/sysmon-conpty.ps1` + `sysmon-listener.ps1` (opóźnienie ok. 270 ms).

### 10.2 Pule i import/eksport
- `[FAKT]` Pule uniwersalne 21–25 istnieją (nazwy domyślne `All 1`..`All 5`, 1000 slotów, **tryb Selective**). Pule 10–20
  nie istnieją (`Cannot Create Object` przy `Import`/`Store`/`Insert`).
- `[FAKT]` `Set Preset 21 "PresetMode" "Universal"` przestawia pulę na Universal (`List Preset 21` pokazuje `Universal`,
  eksport ma `PresetMode="Universal"`). `Label Preset 21 "FX Generic"` nazywa pulę.
- `[FAKT]` `Import Preset <pula>.<nr> "plik"` importuje plik z elementami `<Preset>` w korzeniu `<GMA3>` (pliki puli mają
  rozszerzenie `.presets.xml`, eksport jednego presetu `.xml`). Import nieistniejącego pliku tworzy **pusty obiekt**
  (`4.99 "Preset 99"`) — nie testować tak na pulach ABE.
- `[FAKT]` `Delete Preset 21.1 Thru 65 /NoConfirm` usuwa zakres; `Export Preset 21 "x" /NoConfirm` eksportuje całą pulę.
- `[FAKT]` Biblioteka `FX Generic` ze starego show to kopie **per fixtura** (`IDType=0`, `ID` fixtur starego show);
  import do ABE zachował 114 z 1441 phaserów (pasujące ID) — nie nadaje się do importu.
- `[FAKT]` `List Preset 21.1 Thru 21.70` nie wypisuje dzieci; weryfikować eksportem (`Export Preset 21`).

### 10.3 Phasery w programmerze (API Lua)
- `[FAKT]` `GetUIChannelIndex(selected, GetAttributeIndex("Dimmer"))` zwraca indeks kanału; kolejność selekcji = `gridpos`
  0..n−1. `GetProgPhaser(ui,false)` zwraca tabelę: pola (`rel_preset`, `abs_preset`, `phase`, `speed`, `gridpos`, maski)
  i kroki pod indeksami 1..n (`relative`, `accel`, `decel`, `trans`, `width`, `absolute`).
- `[FAKT]` `SetProgPhaser(ui, {[1]={relative,accel,decel,trans,width}, [2]=...})` tworzy phaser z krokami; `Store Preset 21.n
  /Overwrite /NoConfirm` zapisuje go. Preset w trybie Universal przechowuje **jednego reprezentanta** (phaser fixtury
  źródłowej); `At Preset 21.n` na dowolnych fixturach daje te same kroki i `rel_preset = Preset 21.n`.
- `[FAKT]` `width` kroku jest ograniczone do 100 (150 zapisuje się jako 100). Szerokości biblioteki sumują się do 200,
  więc ABE skaluje je tak, by największa wynosiła 100 (proporcje cyklu bez zmian). `[HIPOTEZA]` konsola gra szerokości
  jako proporcje; brak obserwacji wizualnej.
- `[FAKT]` Sekwencja efektu: `Group <ALL strefy>`, `At Preset 1.11` (baza), `At Preset 21.n` (kształt) **komendami**, potem
  `SetProgPhaser(ui, { phase = x })` z samym polem `phase` na każdym kanale, `Store Sequence N Cue 1 /Overwrite /NoConfirm`.
  Eksport: na fixturę `AbsPreset="uDimmer.FULL" RelPreset="u'FX Generic'.'Dim Sine'" Phase="-24" GridPos=i`.
  Warianty gorsze: `SetProgPhaser` z całą tabelą (gubi referencje, wpisuje kroki), z jawnymi uchwytami presetów
  (`AbsPreset="Dimmer.FULL"` bez `u`), `SetProgPhaser` z `rel_preset` bez przywołania komendą (zapis do cue gubi
  `rel_preset` i `phase`).
- `[FAKT]` Eksport sekwencji dołącza zależności (`DependencyExport > Dependency > Preset > PresetData`) — ich phasery
  (`Selective="Universal"`) nie należą do cue; przy liczeniu phaserów pomijać `DependencyExport`.
- `[TEST]` `GeneratePhasersForChannels(ui, {rel_preset|abs_preset|kroki, speed, phase})` wywołane w trzech wariantach
  (kroki + faza; `rel_preset`; `abs_preset` + `rel_preset`) nie zmieniło phaserów w programmerze (bez błędu). Znaczenie
  parametru `ui_channel_index` i warunki działania pozostają nieustalone; ABE go nie używa.
- `[TEST]` Receptury 2.5 (Edit Recipe Mode dla phaser recipes, „Turn into Phaser Recipe”): według dokumentacji MA to UI;
  odpowiedników komend/Lua nie sprawdzano.

### 10.6 Receptury (standard recipe) tworzone komendami — działa (2.5.1.1, showfile ABE, 2026-10-25) `[FAKT]`
Test na sekwencji 9990 (usunięta, `ma3_diff` identyczny), wyniki z eksportu XML (`Export Sequence N "x" /NoConfirm`).
```
Store Sequence N Cue 1 Part 1.1 /Overwrite /NoConfirm       -> pusta linia StandardRecipe (programmer pusty)
Assign Group 1000 At Sequence N Cue 1 Part 1.1               -> Selection="Default.Groups.Viper ALL"
Assign Preset 21.2 At Sequence N Cue 1 Part 1.1              -> Preset="…PresetPools.FX Generic.Dim Sine"
Set Sequence N Cue 1 Part 1.1 Property "PhaseFromX" "0"      -> przyjęte (też "PhaseToX")
Store Sequence N Cue 1 Part 1.2 …  (druga linia receptury: Assign Group + Assign Preset 1.11 = baza FULL)
Cook Sequence N /Overwrite /NoConfirm
```
- Po `Cook`: 15 phaserów (fixtury grupy) z `AbsPreset=uDimmer.FULL`, `RelPreset=u'FX Generic'.'Dim Sine'`, fazami
  `0, -24 … -336` — identycznie jak w sekwencjach z `fx_dimmer`. `EditRecipe` NIE jest potrzebne do tworzenia linii.
- **Edycja** istniejącej receptury działa: `Assign Preset 21.17 At … Part 1.1` + `Set … "PhaseToX" "-180"` + `Cook /Overwrite`
  zmieniły `RelPreset` na `Dim Saw` i fazy na `0 … -180`; baza `uDimmer.FULL` została.
- Rozstaw faz: `PhaseToX = -360` daje krok 360/n (koniec zakresu nie wchodzi, 0 … -336 dla n=15), a `-180` daje 180/(n-1)
  (koniec wchodzi, 0 … -180). MA3 traktuje ±360 jako pełny obrót.
- `Store` z **niepustego programmera** na `Part 1.1` tworzy `StandardRecipe` o nazwie `[Int. Preset 1]` (wewnętrzny preset z
  15 phaserami, bez `Selection`/`Preset`) — to nie jest receptura z odwołaniem; w trybie `EditRecipe` + `Group` + `At Preset`
  linia wychodzi pusta (bez Selection/Preset).
- `EditRecipe` (słowo kluczowe) odpowiada `OK: EditRecipe Programmer` za każdym razem (przełącznik; stanu z logu nie widać).
- **Phaser recipe komendami — działa** (2.5.1.1, 2026-10-25). Komendy odczytane z System Monitor po ręcznym zrobieniu
  receptury w GUI (GUI loguje wykonywane komendy) i odtworzone z `ma3_send_command`; wynik identyczny z GUI (eksport XML):
  ```
  Store Type 'PhaserRecipe' Programmer 0.1 /Merge /PhaserData='No'   (tworzy PhaserRecipe w programmerze)
  Assign Group 1000 At Programmer 0.1 /Embed                         (GUI: "At PhaserRecipe 1" — poza oknem edycji -> Illegal object)
  Assign Shape 1 At Programmer 0.1 /Embed                            (Shape 1 'Sine' z puli Shapes; powstają 2 kroki)
  Store Sequence N Cue 1 /Overwrite /NoConfirm                       (zapis; linia = "Sequence N Cue 1 Part 0.1")
  Assign Preset 1.1  At Sequence N Cue 1 Part 0.1.1.1.1 /Embed       (krok 1, Value Source 1 = Dimmer OFF)
  Assign Preset 1.11 At Sequence N Cue 1 Part 0.1.1.2.1 /Embed       (krok 2 = Dimmer FULL)
  Set Sequence N Cue 1 Part 0.1 Property "PhaseFromX" "0"  /  "PhaseToX" "-360"
  Cook Sequence N /Overwrite /NoConfirm
  ```
  Adres kroków: `Part 0.<linia>.<PhaserRecipeSteps=1>.<krok>.<Value Source>`. Efekt: `PhaserRecipe` (`Selection=Viper ALL`,
  `Shape=Shapes.Sine`, kroki `Preset=Dimmer.OFF` / `Dimmer.FULL`), po `Cook` 15 phaserów z `Phase` 0, −24 … −336.
  Phaser recipe używa puli **Shapes** (wbudowane kształty), a nie naszych presetów z puli 21 `FX Generic`.
- `EditRecipe` przełącza tryb, ale do powyższych komend nie jest potrzebny (adres `Programmer 0.1` zastępuje kontekst okna).

- **Odczyt linii receptury z Lua** (używane przez `CheckEffectRecipes`): `ObjectList("Sequence N Cue 1 Part 0.1")[1]`, potem
  `handle.Get(handle, "SELECTION" | "SHAPE" | "SPEEDFROMX" | "PHASETOX")`. `Get` zwraca **adresy obiektów**: `SELECTION` = `"Group 1000"`,
  `SHAPE` = `"Shape 1"` (nie nazwy); `SPEEDFROMX` = `"60.00 BPM"`, `PHASETOX` = `"-360.00"`.
- **Kierunek wachlarza Pan zależy od strefy** (2026-10-25): komenda `Attribute "Pan" At <max> Thru <min>` z tymi samymi liczbami
  daje w Z01/Z05 pierwszą fixturę na `max`, a w Z02–Z04 na `min` (użytkownik ustawił tam referencje lustrzanie: max=−63, min=+63).
  Weryfikacja sprawdza więc końce wachlarza i odwrócenie FAN OUT względem FAN IN, a kierunek względem kolejności selekcji
  tylko zgłasza (`INFO`). Przyczyna odwrócenia w Z02–Z04 niezbadana `[TEST]`.
- Nazwy sekwencji są unikalne w puli: przy kolizji MA dopisuje `#2` do nazwy (po skasowaniu duplikatu `Label` nadaje nazwę bez sufiksu).

#### Porównanie standard recipe (A) vs phaser recipe (B) na Z01, 2.5.1.1, 2026-10-25 `[FAKT]` (sekwencje 9993–9996)
- Oba cook'ują się do **dwukrokowych phaserów Dimmer na każdej fixturze** z tą samą fazą (0, −24 … −336) i amplitudą 0 → 99,6.
  A: `AbsPreset=uDimmer.FULL` + `RelPreset='FX Generic'.'Dim Sine'` (kroki `Absolute 99.6/Relative −100` i `Relative 0`).
  B: kroki `Integrated="Dimmer.OFF"` → `Dimmer.FULL`, `Accel/Decel −100 Proportional`, bez `RelPreset`.
- **Prędkość:** `Set … Property "SpeedFromX" "120"` + `Cook` działa w obu (`Speed="33554432"` w phaserze) — identycznie.
- **Zmiana kształtu** na istniejącej recepturze: A `Assign Preset 21.17 At … Part 1.1`, B `Assign Shape 3 At Sequence N Cue 1 Part 0.1 /Embed`;
  w B kroki (presety) zostają, zmienia się tylko kształt (`Ramp Up`: drugi krok `Trans 0`).
- Pula **Shapes** (22 wbudowane): 1 Sine, 2 Linear, 3 Ramp Up, 4 Ramp Down, 5 Snap, 6 Trapeze, 7 Chase, 8 Sine 1/2, 9 Linear 1/2,
  10 Ramp Up 1/2, 11 Ramp Down 1/2, 12 Snap 1/2, 13 Strobe, 14 Circle, 15 Circle Inverted, 16 Eight, 17 Eight Inverted,
  18 Relative Sine, 19 Flyout, 20 Flyout Inverted, 21 Wipe In, 22 Wipe Out.
- **Dodanie kroku:** `Insert Sequence N Cue 1 Part 0.1.1.3` dodaje 3. krok; `Assign Preset 1.6 At … Part 0.1.1.3.1 /Embed` ustawia jego wartość.
  Test 3 kroków (`Dimmer.OFF`, `FULL`, `50%`) + `Assign Shape 7` (Chase): ugotowane 3 kroki na fixturze, `Width` 6,67 / 93,3 / 93,3.
- **Pan jako kroki (B):** `Assign Preset 2.23/2.24 …Part 0.1.1.<krok>.1` przyjęte, 15 phaserów Pan, kroki `Integrated="Position.'PAN MAX REF'"`
  → `'PAN MIN REF'` z wartościami `+63°` / `−63°`. **To nie anomalia:** w trakcie sesji użytkownik sam ustawił `2.23` na +63° (w prawo)
  i `2.24` na −63° (w lewo); poprzednio miałem tam testowe 100°/0°. Kroki zgadzają się więc z aktualną zawartością presetów.
  ABE nie zakłada symetrii: `2.23` = jeden koniec zakresu, `2.24` = drugi (dowolne wartości).

### 10.5 Jednostki Pan, `Thru` między presetami, zakres z funkcji kanału (2.5.1.1, 2026-10-25) `[FAKT]`
- `Attribute "Pan" At <n>` bierze **stopnie fizyczne** (0 = środek). Dla Mac Viper `PHYSICALFROM = 270`, `PHYSICALTO = -270`;
  `GetProgPhaser(ui,false)[1].absolute` to procent zakresu (UI): `0 → 50 %`, `100° → 68.5185 %`, wzór
  `stopnie = PHYSICALTO + procent/100·(PHYSICALFROM − PHYSICALTO)`. Odczyt: `GetChannelFunction(ui, attrIndex)` i
  `cf.Get(cf, "PHYSICALFROM")`. `(Max Pan)` ze starego kodu odpowiadało ChannelSetowi „max” tej funkcji.
- `Attribute "Pan" At Preset 2.23 Thru Preset 2.24` **nie** rozkłada wartości po selekcji (wszystkie fixtury dostały wartość
  drugiego presetu): `Thru` między presetami przeznacza numery presetów, nie wartości.
- `At Absolute 100` zapisane w referencji dało ten sam odczyt co `At 100` (obie formy = stopnie).
- Rozwiązanie w ABE: odczyt referencji 2.23/2.24 z programmera w stopniach i `At <max> Thru <min>` (zob. ABE-T15).
- Przy okazji: `Dump()` obiektu zwraca tekst (`cf.Dump(cf)`), kilkuliniowe `Echo` bywa obcinane w przechwyceniu `run_test` do ostatniej linii; pełny tekst jest w System Monitor.
- Odmowy komend w 2.5 mają inną treść niż w 2.4: `Object not found: …` zamiast `Illegal object`.

### 10.4 Regresja 2.5: `position_derived` zawiesza Build All (naprawione, zob. ABE-T15 i 10.5)
- `[FAKT]` Komenda `Attribute "Pan" At Absolute Physical (Max Pan) Thru (Min Pan)` (używana w FAN IN/OUT i X_ w
  `Presets/Position.ts`) na 2.5.1.1 **nie kończy się**: w System Monitor jest `begin`, brak `OK:`/błędu, korutyna
  wtyczki/handlera czeka bez końca (kolejne polecenia OSC działają). Skutek: Build All (tryb 40) i „Build everything” w
  GUI zatrzymują się na `PRESET BUILD -> FAN IN LOW`; sekcje po `position_derived` nie są wykonywane. Na 2.4.2.2
  przechodziło. Nie naprawiono (poza zakresem T14). Sekcje uruchamiane pojedynczo (tryb 43) działają.
- `[FAKT]` (obserwacja użytkownika, 2026-10-25) W trakcie zawieszenia MA3 wyświetla okno z prośbą o podanie wartości „max pan”.
  `[HIPOTEZA]` 2.5 traktuje `(Max Pan)` / `(Min Pan)` w nawiasach jako nierozpoznaną zmienną i pyta o jej wartość zamiast
  użyć fizycznego zakresu atrybutu; Lua czeka na odpowiedź w oknie. Kierunek naprawy do sprawdzenia (`[TEST]`, z kimś przy
  MA3): jawne liczby fizyczne Pan (z danych fixtury) zamiast `(Max Pan)`/`(Min Pan)`, albo wyliczenie wartości w kodzie.

### 10.7 Color picker: presety Color per strefa i makra klikania (2.5.1.1, showfile ABE, 2026-10-25) `[FAKT]`
- Pula Color ma pojemność **1000** (`ma3_snapshot`), więc presety stref są `4.<id strefy * 100 + slot>` (slot 1 = wybrany, 2 = fx;
  3/4 zarezerwowane na bump/flash), dla stref 1–9. Makra: `100*id + kolor` (COLOR), `+20` (FX), „wszystkie strefy” `50/70 + kolor`.
- `Copy Preset 4.<n> At Preset 4.<cel> /Overwrite /NoConfirm` tworzy/nadpisuje preset docelowy (bez odmowy, pula 18 -> 19).
- Makro tworzone składnią z `PositionMacro.ts` (`Store Macro N /Overwrite`, `Store Macro N.k`, `Set Macro N.k Property "Command" '...'`)
  + `Assign Appearance <101+n> At Macro N`: 288 makr, zero odmów w System Monitor. `Go Macro 112` (Z01 Blue) przenosi zawartość:
  `Preset 4.101` czyta się potem jako RGB 0/0/100 (`CheckColorPicker` wykrył niezgodność po podstawieniu złego appearance).
- Niezmiennik weryfikacji: appearance presetu strefy wskazuje kolor `n` (`APPEARANCE` -> numer), RGB presetu = RGB globalnego `4.n`.
- `Get(…, "APPEARANCE")` zwraca tekst z numerem (parsowany pierwszą liczbą).
- **Projekt wzorowany na starym TSZ Color Picker (2026-10-25):** kolor wybrany per strefa = **sekwencja** `zone.start+400+kolor` (recepta standard: GRID + globalny kolor; cue command kopiuje kolor do presetu strefy; `PreferCueAppearance` + wygląd „nieaktywny” `200+n` na sekwencji i pełny `100+n` na cue; kolejny kolor wyłącza poprzedni). „Wszystkie strefy” = makro `50+n` (`Go Sequence a + b + …`, bez stanu). FX Color globalny = makro `70+n`: kopiuje do presetów FX wszystkich stref, zmienia appearance własny i całego zakresu makr FX (`Assign Appearance 201 Thru 218 At Macro 71 Thru 88`, potem własny pełny). Makra per strefa z pierwszej wersji usunięte (`Delete Macro N /NoConfirm`).
- `[FAKT]` na 2.5.1.1 (eksport XML sekwencji): `Set Sequence N Property "PreferCueAppearance" "Yes"`, `"Priority" "Lowest"` oraz `Assign Appearance A At Sequence N` / `… Cue 1` są zapisywane; `Set Sequence N Cue 1 Property "Command" '…'` ląduje jako `Command` części cue; `Set … Cue 1 Property "CueFade" "2"` -> `CueInFade="2.000"`. `OffWhenOverridden` jest przyjęte, ale eksport go nie pokazuje (działanie potwierdzone zachowaniem, niżej).
- `[FAKT]` `Go Sequence 1403`: cue command rozdzielony `;` wykonuje wszystkie trzy komendy (`Copy`, `Label`, `Assign Appearance`), wpisy `(Sequence 1403 'Z01 COL Red'.Cue 1.Part 0)OK: …` w System Monitor. Start `Go Sequence 1412` powoduje `OSC Output: /14.14.1.7.1403 … Off` w tej samej chwili: poprzedni kolor wyłącza się sam, więc przycisk wraca do wyglądu nieaktywnego (to, co robiło `OffWhenOverridden` w starym pluginie).
- `[FAKT]` `Copy Preset A At Preset B /Overwrite` zmienia nazwę celu na unikalną (`White#2`), jeśli nazwa jest zajęta: po kopii zawsze `Label` (jest w liście komend kliknięcia).
- `[FAKT]` `Store Macro N /Overwrite` nie czyści linii powyżej nowych: linie istniejącego makra czyścimy komendą `Delete Macro N.1 Thru /NoConfirm` (przyjęta) i zapisujemy je od nowa. **Nie kasować samego makra**: `Delete Macro N` usuwa też jego kafelek z każdego layoutu (po takim przebiegu z layoutu 10 zniknęło 36 przycisków makr, sekwencje zostały, bo były tylko nadpisywane przez `Store … /Overwrite`). Naprawa: parametr sekcji `color_layout` `ABE_Cfg_color_layout_repair = 1` dokłada brakujące przyciski makr (po udanym przebiegu wraca do 0).
- **Layout koloru (sekcja `color_layout`, layout 10 „COLOR PICKER”, 2026-10-25) `[FAKT]`:** 171 elementów (rząd ALL = makra `50+n`, rząd na strefę = sekwencje `zone.start+400+n`, rząd FX = makra `70+n`, etykiety), kafelki 50x50, kolumna etykiet 150, wiersze w dół (`posy` -50 na wiersz). Składnia z 1.8 działa: `Assign Sequence|Macro N At Layout L` dodaje element na końcu, potem `Set Layout L.k posx|posy|positionw|positionh|visibilitybar|visibilityindicatorbar|visibilityborder|visibilityicon|visibilityobjectname <wartość>` i `'Action' 'Go+'`; eksport XML: 162 x `Go+` + 9 etykiet, obiekty 36 makr + 126 sekwencji.
- `[FAKT]` Pusty element (etykieta, `Store Layout L.k`) odrzuca `visibilitybar`, `visibilityindicatorbar` i `'Action'` („Illegal property”); przyjmuje `posx/posy/positionw/positionh`, `visibilityborder/icon/objectname`, `bordersize`, `'CustomTextText'`, `'CustomTextSize'`. Te same ustawienia kafelka z obiektem są przyjmowane.
- Sekcja buduje layout tylko gdy jest pusty (<= 1 element); ręcznie ułożony layout zostaje, przebudowa wymaga parametru `ABE_Cfg_color_layout_rebuild = 1` (po udanej przebudowie wraca do 0). Przy błędzie w trakcie budowy layout jest czyszczony, żeby następny przebieg zbudował go od nowa.
- **Obrazy w appearance przycisków koloru (2026-10-25) `[FAKT]`:** grafiki ze starego pickera są w bibliotece MA3 (`gma3_library/media/images/tsz_*.png` + `.png.xml`) i są białymi maskami tintowanymi przez `ImageR/G/B`. Import do puli Images (pula 3): `UpdateContent Image 'Images'`, `Import Image "Images".<n> /File "<nazwa>.png.xml" /Path "<biblioteka>" /nc` (OK), potem `Assign Image 3.<n> At Appearance <a>` (OK; eksport appearance pokazuje zależność `ShowData.MediaPools.Images.<nazwa>` i `MediaFileName="CUSTOM/<nazwa>.png"`). `Set Appearance 'ImageMode' 'Image'` -> „Illegal value”, działa `'Bar'` (jak w starym pluginie). ABE używa 4 obrazów pod 3.901–3.904: `tsz_col_single_inactive` (okrąg), `tsz_col_single_active` (okrąg z gwiazdką), `tsz_col_fx_active` (okrąg „FX”), `tsz_col_all_active` (strzałka). Appearance: `200+n` okrąg (sekwencja nieaktywna), `300+n` gwiazdka (cue = wybrany), `400+n` FX, `500+n` strzałka (ALL); presety nadal mają paski `100+n`. Przycisk wybrany/niewybrany to appearance sekwencji vs cue, tint = RGB koloru.
- `[FAKT]` Niedostępne w bibliotece: wariant „błyskawica” `col_fx_active_a` (jest tylko w `Desktop/images/tsz__color_picker__v2_2_2_dev.zip`). Pliki obrazów NIE są osadzone w ABE (korzysta z biblioteki MA3 na tym komputerze); na innym komputerze brak plików = appearance zostaje paskiem koloru, z notatką w wyniku sekcji.
- `[TEST]` do potwierdzenia okiem na konsoli: wygląd przycisków (aktywny/nieaktywny) na layoucie, płynność przejścia kolorów (CueFade 1 s).
- **Odczyt elementów layoutu (sonda `ABE_Debug=44`, `Debug/LayoutProbe.ts`, MA3 2.5.1.1, 2026-11-05) `[FAKT]`:** `Layouts[10]` to `10 'COLOR PICKER'` (nazwa dziecka z apostrofami: `ma3_inspect` jej nie przyjmie, stąd sonda w pluginie). `layout[k]` zwraca element z `Dump()`: `OBJECT = "88 'ALL FX Zircon Cool Blue 6'"` (numer + nazwa obiektu), `ASSIGNTYPE = "Macro"`, `POSX`, `POSY`, `WIDTH`, `HEIGHT`, `ACTION`, `VISIBILITY*`, `CUSTOMTEXTTEXT`. Czyli stan layoutu można odczytać i porównać z planem. `[FAKT]` (sync na żywo, 2026-11-05): `Delete Layout 10.k /NoConfirm` pojedynczego elementu i `Set Layout 10.k posx/posy` na istniejącym elemencie działają. Pułapka: `Get(el, "POSY")` zwraca ujemną współrzędną jako wartość 16-bitowa bez znaku (-300 → 65236), choć `Dump()` pokazuje -300; odczyt normalizuje wartości > 32767.
- `[FAKT]` `ma3_run_test` przyjmuje tylko tryby 1–43 (walidacja mostu); tryb 44: `SetGlobalVar "ABE_Debug" "44"` + `Plugin "abe-showfile-framework"`, wynik w System Monitor, potem **koniecznie** `SetGlobalVar "ABE_Debug" "0"`.

#### Efekty koloru (sekcja `fx_color`, 2.5.1.1, 2026-10-25) `[FAKT]`
- Receptura phasera na grupie GRID strefy, kroki = `Preset 4.<id*100+1>` i `4.<id*100+2>`; sekwencja `zone.start + 300 + nr kształtu`, kolor bazowy `zone.start + 300` (standard recipe: GRID + `4.<id*100+1>`).
- Eksport XML (`Export Sequence N "x" /NoConfirm` -> `gma3_library/datapools/sequences/x.xml`): `PhaserRecipeValueSource Preset="…PresetPools.Color.Viper Color"` i `…Viper FX Color`, czyli krok **wskazuje obiekt presetu** (referencja), nie kopię wartości. Podmiana zawartości presetu makrem powinna więc zmieniać efekt; sam wygląd na świetle `[TEST]`.
- Strefa z grupami DOMAIN (Z06): jedna sekwencja, kilka linii receptury (`Store Type 'PhaserRecipe' Programmer 0.2 …`, ścieżki `Part 0.2…`); eksport pokazuje dwa `PhaserRecipe` z tymi samymi krokami, `CheckEffectRecipePlan` potwierdza grupy 6011 i 6014.
- Standard recipe z kilkoma liniami: `Store Sequence N Cue 1 Part 1.2 /Overwrite /NoConfirm` + `Assign Group` + `Assign Preset` (Z06: grupy 6011 + 6014).
- Walidator `ma3_obj_dump` przyjmuje tylko linię receptury (`Part 0.k`), nie krok (`Part 0.1.1.1.1` -> `invalid recipe path`); kroki sprawdzać eksportem XML.
- Efekty Dimmer (`fx_dimmer`) też na grupie GRID strefy (Z06: 6011 + 6014): run `42/0`, verify `324/0`.
- **Przełączanie linii receptury GRID <-> LINEAR `[FAKT]` (2.5.1.1, 2026-10-25):** `Assign Group <linear> At Sequence N Cue 1 Part 0.k`
  (np. `Assign Group 1002 At Sequence 1301 Cue 1 Part 0.1`) jest przyjęte; linia dostaje nazwę `[1002 'Viper LINEAR'/1 'Sine']`, kroki
  (`Viper Color`/`Viper FX Color`) zostają, eksport pokazuje zależność od `Viper LINEAR`. Powrót tą samą komendą z numerem GRID. Stary FX Setter
  robił to przez `recipe.selection = FromAddr("Groups.<n+1>", DataPool())` + `Cook Sequence N /Overwrite` (LINEAR = GRID + 1);
  `Cook` nie był tu potrzebny. Weryfikacja sekcji akceptuje GRID albo LINEAR na linii. Ponowne uruchomienie sekcji przywraca GRID.
- Wyjście `ma3_run_test` bywa obcięte przed końcem sekcji: wynik sekcji brać z System Monitor (`SECTION … run -> executed=… failed=…`).

## 11. Sekwencje 3-cue na presetach pozycji (sonda 2026-11-05, MA3 2.5.1.1) `[FAKT]`
- `Store Sequence N Cue c Part 1.l` + `Assign Group` + `Assign Preset 2.n` tworzy sekwencję z receptą pozycji; N musi mieścić się w puli (99901 odrzucone: „Cannot Create Object”, 9901 działa).
- Go+ po ostatnim cue zawija do pierwszego (HIGH → LOW → MID), odczyt z nazw cue w System Monitorze.
- `List` zwraca pustą listę w odpowiedzi mostu; treść jest w `sysmon.log`.
- `[TEST]` nie sprawdzone: `OffWhenOverridden` między sekwencjami POS tej samej strefy.

### 11.1 Load + Go+ Loaded (sonda 2026-11-05, MA3 2.5.1.1, sekwencje 9902/9903 usunięte po teście) `[FAKT]`
- `Load Sequence N Cue c` (można kilka w jednej linii `;`) przyjęte (OK), wysyła OSC `Load` i NIE odpala cue.
- `Go+ Loaded` jedną komendą odpala wszystkie załadowane cue naraz (OSC `Goto` dla każdej sekwencji w tym samym ms).
- `[TEST]` (oczy na światłach): czy fade/delay cue są respektowane przy `Go+ Loaded`; czy po GO stan "loaded" się czyści.

### 11.2 Właściwość `Action` elementu layoutu (sonda ABE_Debug=44, 2026-11-05) `[FAKT]`
- Odczyt `element.Action` zwraca liczbę (enum). Przyjęte przez `Set Layout L.i 'Action' '<x>'` i odczytane wstecz: nazwy `Go+` (3), `Go-` (4), `Pause` (18), `Off` (8); liczby 3, 4, 5, 6, 8 (0 = None).
- Odrzucone (odczyt `<Object: PoolDefault>`, czyli bez zmiany/niepoprawne): `Load`, `Loaded`, `Preload`, `Toggle`, `Flash`, `Swop`, `Go`, `Goto`, `Select`, `Learn`, `Temp`, `On`, `Kill`, `Release`, `Top`, `Rate`. Wniosek: kafelek layoutu nie ma akcji "Load" pod tymi nazwami; tryb PRESELECT nie da się zrobić przełączeniem `Action`.
- Elementy typu LABEL odpowiadają "Illegal property" na `Action`. Log odrzuceń (`ma3_refused`) nie wykrywa złej wartości enum: trzeba odczytu wstecz.
- `[HIPOTEZA]` liczby 5, 6 to inne akcje (nazwy nieustalone).

## 12. Style natywnych komponentów UI okien pluginu (sonda ABE_Debug=45, 2026-11-05, MA3 2.5.1.1) `[FAKT]`
Sonda: `src/ABE_Showfile/Debug/UiProbe.ts` (okno tymczasowe, Dump + próba ustawienia kandydatów, okno usuwane; nic nie zapisuje w show). Uruchomienie: `SetGlobalVar "ABE_Debug" "45"; Call Plugin 1`, potem `SetGlobalVar "ABE_Debug" "0"`. Wynik w sysmon.log (`UIPROBE`).
- Klasy tworzone przez `Append`: BaseInput, TitleBar, TitleButton, CloseButton, DialogFrame, UILayoutGrid, Button, UIObject. `Label` i `Edit` -> nil (nie istnieją).
- Właściwości stylu `Button` (Dump): TEXTURE, FONT, LOWDPIFONT, TEXT, TOOLTIP, BACKCOLOR, TEXTCOLOR, TEXTSHADOWCOLOR, MIXINBACKCOLOR, HIGHLIGHTEDCOLOR, TEXTVERTICAL, TEXTAUTOADJUST, FRAMEWIDTH, PADDING, TRANSPARENT, HASHOVER, SEPARATOR, HASPRESSEDANIMATION, TEXTSHADOW, ENABLED, VISIBLE; Icon (TitleButton/CloseButton/Button).
- **Kolory i czcionki to uchwyty (handle) obiektów, nie wartości RGB.** BACKCOLOR = `18 'Button'.1 'Background'` (wpis motywu kolorów). `Set BackColor "1,0,0,1"` -> `Could not resolve object address` (wartość zostaje nil). Podobnie TextColor i Font. Czyli kolor przycisku = wskazanie istniejącego wpisu motywu (pula Colors), nie dowolny RGB.
- **Icon** przyjmuje nazwę: `Icon = "star"` -> `Root 19.2.1.148` (działa na TitleButton, CloseButton, Button; nie na TitleBar/DialogFrame/UILayoutGrid).
- **Text** i **TextAlignmentH** (Left/Center) ustawiają się zwykłym stringiem. `Image`, `Appearance`, `FontSize` nie istnieją jako właściwości UI.
- Obraz z pul (`3.941`) jako Texture: `Could not resolve handle` (potrzebna pełna ścieżka uchwytu, nie ustalona).
- `[TEST]` do zrobienia: ustawianie BACKCOLOR/TEXTCOLOR pełną ścieżką wpisu motywu (np. inny wpis z puli kolorów), MIXINBACKCOLOR (czy przyjmuje RGBA), Font przez ścieżkę, Texture przez ścieżkę, FRAMEWIDTH/PADDING/TEXTSHADOW.
- Pułapka TSTL: `continue` wewnątrz `catch` generuje nieprawidłowy `goto` (Lua: `no visible label`), plugin się wtedy nie ładuje. Używać flagi.

## 13. Fade sekwencji layoutów (T26, 2026-11-05)
- `[FAKT]` (sekcja 10, eksport XML) `Set Sequence N Cue c Property "CueFade" "<s>"` -> `CueInFade="<s>"`; sprawdzone dla Cue 1 (kolor). W pliku funkcji Lua 2.5.1.1 nie ma wpisu o CueFade (to właściwość obiektu, nie funkcja).
- `[HIPOTEZA]` ta sama właściwość działa dla Cue 2..n (POS 3 wysokości, przełącznik dimmera) - kod ABE wysyła ją w pętli po cue.
- `[HIPOTEZA]` fade działa na całe cue (wszystkie linie recepty, wszystkie atrybuty), nie per grupa/atrybut. Dlatego wyjątek koła barw jest na poziomie STREFY (sekwencja koloru = grupy jednej strefy): `CueFade "0"`.
- `[HIPOTEZA]` nazwy atrybutów koła barw to `Color1`/`Color2`/`ColorWheel*` (bez `ColorRGB_*`); model ABE klasyfikuje tylko role COLOR / COLOR_RGB, koła barw osobno nie rozpoznaje. Auto-podpowiedź `(?)` w GUI FADE jest tylko wskazówką.
- `[TEST]` sonda bezpieczna (nie uruchomiona): tymczasowa sekwencja (np. 9904), `Store Sequence 9904 Cue 1`, `Store ... Cue 2`, `Set Sequence 9904 Cue 2 Property "CueFade" "2"`, odczyt `Sequence 9904 Cue 2` (`CueInFade`) / `ma3_obj_dump`, potem `Delete Sequence 9904 /NoConfirm`. Potem oczy na światłach: płynność Goto między cue POS oraz brak obrotu koła przy strefie z `ABE_FadeNoCol_Zxx=1`.
- `[TEST]` czy `Go+ Loaded` / `Goto Sequence N Cue c` respektują CueFade (pkt 11.1).
- Zmienne: `ABE_Fade_L<layout>` (sekundy, 0/brak = bez zmian; kolor 10 zachowuje historyczny 1 s), `ABE_FadeNoCol_Z<strefa>` ("1" = ignoruj fade koloru). Kod: `Presets/FadeSettings.ts`, `Core/FadeState.ts`, GUI: główne menu `FADE >`.
- (T26, doprecyzowanie) Zmienna `ABE_Fade_Default` = wartość dla całego pliku; layout bez własnego `ABE_Fade_L<n>` idzie za nią; przycisk "USTAW WSZYSTKIE" przepisuje ją do layoutów 10-15. Przyciski 0/0.5/1/2 s + pole `LineEdit` (`Content`, wzór: paleta w Shell) + SET. Fade wpięty też w sekwencje efektów (layout 11 dim, 12 kolor z wyjątkiem koła barw), 14 i 15. `[TEST]` pole `LineEdit` na stronie FADE (jak na stronie palety) oraz efekt na konsoli.

## 14. PRESELECT — sonda ABE_Debug=46 (2026-11-05, MA3 2.5.1.1)
- `[FAKT]` `Root().Temp.RunningPlaybacksCollect` jest nil w 2.5.1.1 — stary sposób odczytu aktywnych sekwencji (virtual_preselect.lua) nie działa. Stan preselectu trzymamy sami w global vars.
- `[FAKT]` element layoutu wystawia `.Object` (np. "Macro 53") i `.AssignType` (np. "Macro") — odczyt działa.
- `[FAKT]` `Assign Appearance N At Macro X` jako linia makra działa (ColorPicker.ts, makra FX) — kafelek-makro może zmieniać swój wygląd.
- `[TEST]` niejednoznaczne: `Lua "SetVar(...)"` z linii komend nie zmieniło zmiennej (zła składnia lub opóźnione wykonanie); odczyt `.Appearance` makra dał nil. Dlatego mechanizm preselectu opieramy na gołych komendach w liniach makra (`SetGlobalVar`, `Assign Appearance`, `Go`/`Off`), bez wywołań Lua.
- Kod sondy: Debug/PreselectProbe.ts (tryb 46, tymczasowe makro 9990 usuwane na końcu).

## 15. PRESELECT — mechanizm wdrożony i zweryfikowany na konsoli (2026-11-06, MA3 2.5.1.1)
- `[FAKT]` Sekcja `preselect` zbudowała layouty lustrzane 110–115 (kafelki-makra) i layout sterujący 116; `preselect:verify` = executed 33 / failed 0.
- `[FAKT]` Kafelek-makro (np. 5001) wykonuje linie: `SetGlobalVar "ABE_Presel_<layout>_<grupa>" "<seq>:<cue>"`, `Assign Appearance 980 At Macro <rodzeństwo>` (ciemna czerwień = OFF) i `Assign Appearance 981 At Macro <ten kafelek>` (czerwień = ON). Działa z makra (log sysmon).
- `[FAKT]` Makro sterujące: `SetGlobalVar "ABE_PreselArg" "<n>"` + `SetGlobalVar "ABE_Preselect" "<akcja>"` + `Call Plugin 1` → `Main` czyta `ABE_Preselect` przed `ABE_Debug`, czyści zmienną i wykonuje akcję (log: `[ABE] PRESELECT clear: ...`, `look_save: slot 1 <- 1 wyborów`). Sprawdzone: CLEAR (makro 6903), kafelek 5001, SAVE 1 (makro 6911).
- `[HIPOTEZA/TEST]` niezweryfikowane na lampach: TAKE (Off reszty + Goto), COMBINE (Goto), LOOK TAKE/ADD, zachowanie CueFade przy `Goto`, wygląd czerwieni, kolejność Off→Goto (migotanie).
- Ograniczenia: looki nie zapisują jeszcze masterów playbacków; brak CAPTURE realnego stanu (brak `RunningPlaybacksCollect`).
- Numeracja: makra kafelków 5000+(layout−10)*300+k, sterujące 6900+ (TAKE 6901, COMBINE 6902, CLEAR 6903, SAVE 6911..18, LOOK TAKE 6921..28, LOOK ADD 6931..38), appearance 980/981.

## 16. Executory, faderów i działające sekwencje — sonda 47 (2026-11-06, MA3 2.5.1.1, read-only + jeden zapis fadera 201)

- **[FAKT]** `DataPool().Pages[1]` to `Page` (`Count`=390), ale jego dzieci NIE są dostępne przez `page[i]` (nil); lista dzieci: `page:Children()`. Wygodny dostęp: globalna funkcja `GetExecutor(n)` (n = numer executora na bieżącej stronie, np. 201); dla pustego slotu zwraca nil.
- **[FAKT]** Executor ma m.in. `NO`, `NAME`, `OBJECT` (np. `Sequence 2`), `FADER` (`Master`), `KEYPRESS` (`Go+`), `EXEC` (`Page 1.201`). Na stronie 1 w showfile'u: 201 (Sequence 2), 203 (Sequence 3), 208 (MOVE SPEED).
- **[FAKT]** Odczyt fadera: `executor:GetFader({})` → liczba 0..100 (tokeny `{token="FaderMaster"}` i `{token="Master"}` dają to samo). Pole `e.Object` zwraca obiekt sekwencji.
- **[FAKT]** Zapis fadera: komenda `Fader 201 At 40` (numer executora BEZ strony) jest wykonywana (`OK: Fader 201 At 40`); formy `Fader 1.201 At 40` i `Executor 1.201 At 40` są odrzucane (`Cannot Create Object`). `executor:SetFader(e, {value=40})` też jest przyjęte bez błędu (nie rozstrzygnięto, które z dwóch zadziałało, bo oba wywołano w jednej próbie). Nowa wartość jest widoczna w `GetFader` dopiero w KOLEJNYM wywołaniu Lua (odczyt w tym samym wywołaniu zwraca starą). Fader 201 przywrócony do 48.753.
- **[FAKT]** `Sequence` ma właściwości `CurrentCue`, `LoadedCue`, `SpeedMaster`, `RateMaster`, `PlaybackMaster` (None w testowanej sekwencji). `CurrentCue` jest nil dla nigdy nie uruchomionej sekwencji; dla innych sekwencji jest obiektem cue (`name`, `no`; numer cue ×1000, 1000 = cue 1).
- **[HIPOTEZA/TEST]** `CurrentCue ≠ nil` ⇔ sekwencja działa. Sonda 47 widziała w showfile'u 12+ sekwencji z `CurrentCue` (np. 3, 1190, 1201–1207); czy `Off Sequence` zeruje `CurrentCue`, nie sprawdzono (wymagałoby wyłączenia czegoś na lampach). CAPTURE opiera się na tej hipotezie.
- **Zastosowanie:** looki (`SAVE`) zapisują teraz mastery executorów z fader (`PB|<nr>|<wartość>`), recall (`LOOK n TAKE/ADD`) ustawia je komendą `Fader <nr> At <wartość>`; wyłączenie: `SetGlobalVar "ABE_PreselMasters" "0"`. Makro `CAPTURE` (6904) wczytuje stan z działających sekwencji layoutów 10–15. Tryb debug 47 (`Debug/ExecutorProbe.ts`) jest tylko do odczytu.

## 17. PRESELECT — fade, preview, eksport looków (T29, 2026-11-06)
- `[FAKT]` (§13) `Set Sequence N Cue c Property "CueFade" "<s>"` działa; PRESELECT wpisuje go tuż przed `Goto` (wyłącznik `ABE_PreselFade=0`). `[TEST]` czy `Goto Sequence N Cue c` respektuje CueFade.
- `[FAKT]` `io.open` w sandboxie wtyczki działa (potwierdzone 2026-11-06) (eksport looków do `ProgramData/ABE_MA3_Bridge/presel_looks.txt`); zawsze działa log `[ABE] LOOKEXPORT`.
- Nie ma potwierdzonego API do zmiany tekstu etykiety elementu layoutu w locie, dlatego PREVIEW jest w Echo i w zmiennej `ABE_PreselPreview`.
