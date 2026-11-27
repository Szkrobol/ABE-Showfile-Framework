# EFFECTS_DESIGN — propozycja sekcji efektów (ABE)

> Status: **PROPOZYCJA — nic nie jest zatwierdzone.** Każda decyzja oznaczona `OTWARTE` wymaga akceptacji
> użytkownika przed wpisem do `docs/REQUIREMENTS.md` / `docs/DECISIONS.md`.
> Oznaczenia: `[FAKT]` — w kodzie lub w eksporcie starego show; `[HIPOTEZA]` — niezweryfikowane; `[TEST]` — do
> sprawdzenia na MA3 (tylko w showfile ABE, po zgodzie, nigdy w `Show_do_inspiracji`).
> Źródło wiedzy: analiza wcześniejszego showfile (dokument lokalny, nieopublikowany).

## 1. Cel
Odtworzyć w ABE warstwę efektów starego show (per grupa × kategoria: IFX, PFX, CFX, COL, POS, …) i poprawić to, co
w starym show jest niedoskonałe (szum float, duplikaty kroków, mieszanie wartości i referencji). Efekty mają być
generowane z sekcji (plan / run / verify), tak jak reszta ABE.

## 2. Model danych (proponowany) `[FAKT]` z eksportu starego show
- **Phaser** = jedna funkcja atrybutu w czasie, z listą **kroków**. Krok: atrybut, wartość końcowa, narastanie,
  opadanie, czas przejścia, szerokość.
- **Referencje zamiast liczb:** kolor kroku = obiekt koloru grupy (`gColor.'Group X FX Color'`) lub kolor
  użytkownika (`uColor.'Group X Release Color'`); poziom zwolnienia = globalny `Specials:Release`.
- **Układ:** sekwencja na (grupa, kategoria, wariant), np. `Group E CFX 4`, z phaserami na atrybutach danej kategorii.

**Proponowany model w ABE (do zatwierdzenia `OTWARTE` O1):**
- wartość kroku to zawsze jawna liczba (0–100, zgodnie z R3) **albo** jawna referencja do obiektu — nigdy oba w jednym
  polu; brak wartości float-owych (zaokrąglenie do ustalonej precyzji);
- `Specials:Release` tworzony raz, globalnie, jako część sekcji `effects_release` (nie w każdej sekwencji);
- kroki nie są duplikowane (deduplikacja w planie przed zapisem).

## 3. Stan obecny ABE `[FAKT]`
- ABE czyta phasery z programmera (`Core/ProgrammerRead.ts`, `GetProgPhaser`), ale **nigdzie ich nie tworzy**.
- `Presets/Strobe.ts` ma plan (`BuildStrobePlan`) bez `execute` (T03/T04, odłożone).
- Architektura sekcji (`Sections/`) pozwala dodać kolejne sekcje bez zmian w GUI (zob. `Sections/Registry.ts`).
- Gotowe elementy do ponownego użycia: `Presets/Builder.ts` (`ExecutePresetCapturePlan`), kolory
  (`Presets/Color.ts`, Appearance 101–118), grupy per strefa (`Groups/Manager.ts`), rejestr (`Core/Registry.ts`).

## 4. Największa niewiadoma: jak tworzyć phasery `[TEST]`
W repo **nie ma zweryfikowanego sposobu tworzenia phaserów ani sekwencji z kroków**:
- `TSZ FX Setter` generuje XML wyłącznie do importu **obrazów** (`Import Image … /File`), nie efektów.
- `TSZ Virtual Preselect`, `TSZ Bump Stack` nie zawierają `Import` ani konstrukcji phaserów.
- Struktura XML sekwencji z eksportu (`Sequence` → `Cue` → `Part` → `Phaser` → `Step`) jest znana `[FAKT]`.

Opcje (wymagają testu, żadna nie jest zatwierdzona):
- **A. Generowanie XML + `Import`** (np. `Import Sequence … /File "…" /Path "…" /nc` — składnia analogiczna do
  obrazów, `[TEST]`). Najbliższe strukturze starego show; pliki można sprawdzić przed importem.
- **B. Komendy `Cmd`** (`Attribute … At …`, programmer → `Store`). Prostsze, ale nie wiadomo, czy da się zbudować
  phaser z krokami referencyjnymi `[HIPOTEZA: nie]`.
- **C. Obiekty Lua (`DataPool`/`Sequence` API)** — niezweryfikowane (`ma3_inspect` nie czyta numerycznych ścieżek).

**Proponowany test (T14a, dopiero po zgodzie):** w showfile ABE utworzyć jedną sekwencję z jednym phaserem
(`Dimmer`, 2 kroki) metodą A, sprawdzić `ma3_snapshot`/`ma3_inspect dump=true`, potem usunąć. Brak zapisu do
`Show_do_inspiracji`.

## 5. Proponowane sekcje (kolejność zależności)
| ID | Co robi | Zależy od | Bramka |
|---|---|---|---|
| `effects_release` | globalny `Specials:Release` + konwencja nazw | — | test T14a (metoda zapisu) |
| `effects_colors` | obiekty kolorów grup `FX Color` / `Release Color` (z istniejących presetów Color) | `effects_release` | decyzja O2 |
| `effects_ifx` / `effects_cfx` / `effects_pfx` / `effects_col` | sekwencje per grupa i kategoria, parametry: kroki, czasy, wariant | powyższe | T14a + O3 |
| `effects_pos` | pozycje Straight/Fan/Special per grupa | `position_derived` (istnieje) | O3 |

Poza zakresem tej propozycji (decyzja `OTWARTE` O4): Haze/Blower/Safety, MFX, zoom/strobe/prism/iris/gobo-rotation
w efektach, makra MATRICKS.

## 6. Decyzje do podjęcia przez użytkownika (`OTWARTE`)
- **O1.** Model wartości kroku: jawna liczba **albo** referencja — akceptacja modelu z §2.
- **O2.** Źródło kolorów: czy `FX Color` / `Release Color` mają być z istniejących presetów Color (4.x), czy osobnym
  zestawem obiektów grupy?
- **O3.** Zakres pierwszej iteracji: które kategorie (IFX, CFX, PFX, COL, POS) i które grupy (A–H)?
- **O4.** Czy Haze/Blower/Safety i MFX zostają poza zakresem?
- **O5.** Zgoda na test T14a (zapis jednej sekwencji testowej w showfile ABE, po usunięciu zapis wraca do stanu
  wyjściowego — potwierdzone `ma3_diff`).

## 7. Weryfikacja (kiedy zaczniemy implementację)
- `npm run typecheck` / `npm run test` bez zmian; build i deploy tylko za zgodą.
- Test T14a: `ma3_snapshot` przed/po, `ma3_diff` pokazuje dokładnie dodaną i usuniętą sekwencję.
- Dla każdej sekcji: `plan` bez zapisu, `run` na jednej grupie, `verify` porównuje wartości kroków z planem,
  nie tylko istnienie obiektów (w odróżnieniu od obecnej weryfikacji grup i wyglądów).
- Porównanie z oryginałem: wartości z `reference/old-show/` (eksport) jako wzorzec, bez zapisu do oryginału.

---

## 8. Aktualizacja: sekwencje budowane z receptur (recipes) — zamiast zwykłych cue

Kierunek użytkownika: każda sekwencja efektu ma być zbudowana z **receptur**, nie z ręcznie zapisanych cue. Stary show
już tak działał, a kod użytkownika też `[FAKT]`.

### 8.1 Dowody z kodu i z eksportu
- **Stary show:** makra `Cook Sequence 1001 Thru 1700 /Overwrite` (oraz 2001–2700, 3001–3700, … 8001–8700) — jedno
  „gotowanie” bloku sekwencji każdej grupy `[FAKT]` (`reference/old-show/macros/all_macros.xml`).
- **TSZ FX Setter:** edycja obiektu receptury `recipe:Set(name, value)` (np. faza +30), potem
  `CmdIndirect("Cook Sequence " .. idx .. " /Overwrite")` — przebudowa sekwencji z receptury `[FAKT]`
  (`TSZ FX Setter/MA3 1.8/main_fx_setter.lua`, linie ~2700–2740).
- **TSZ Bump Stack:** zapis linii receptury `Store Sequence N Cue C Part P.<linia> /Overwrite`, potem
  `Set`/`Assign … At <ścieżka>` dla każdej właściwości; w recepturze m.in. `pool`, `idx`, `relative`, `X/Y`,
  `XGroup`, `XWings`, `XBlock` `[FAKT]` (`TSZ Bump Stack/MA3 1.8/main_bumpstack.lua`, `storeRecipe`, `setRecipeProperties`).
- **Eksport starego show:** 1111 `StandardRecipe` i 2 `PhaserRecipe` w sekwencjach; sekwencje grup mają pod spodem
  cue z `Part` i `Phaser`/`Step` (wynik receptury „cooked”) `[FAKT]`.

### 8.2 Co mówi dokumentacja MA3 (wersja 2.4 — nasza wersja to 2.4.2.2)
Źródła: [recipes 2.4](https://help.malighting.com/grandMA3/2.4/HTML/recipes.html), [nowości 2.4](https://help.malighting.com/grandMA3/2.4/HTML/rn_features-2-4.html), [edit recipe mode 2.5](https://help.malighting.com/grandMA3/2.5/HTML/edit-recipe-mode.html).
- Receptura = jedna lub więcej **linii receptury**; „cooking” wpisuje wartości do cue part, presetu lub programmera.
- **Standard recipe** — linia z jednym krokiem; **phaser recipe** — linia z co najmniej dwoma krokami (od 2.4).
- Cooking: `Merge` zachowuje istniejące wartości, `Overwrite` je zastępuje i **usuwa** wartości, których receptura nie
  dotyka. Wartości zapisane w cue part mają wyższy priorytet niż receptura.
- **Ograniczenie 2.4:** „Currently phaser recipes cannot be created using the edit recipe mode.” Edit recipe mode działa
  tylko dla standard recipes. Phaser recipes można zapisać do sekwencji/cue part (2.4), ale **nie wiadomo, czy da się je
  utworzyć komendami** — to jest dokładnie test `[TEST]`.
- Phaser recipes tracą powiązanie z kształtami, gdy używa się PSR (ograniczenie 2.4).

### 8.3 Wniosek dla ABE: nowa opcja D (receptury) zastępuje B i C
| Opcja | Stan dowodów | Ocena |
|---|---|---|
| **D. Receptury: `Store Sequence N Cue C Part P.<linia> /Overwrite` + `Set` na właściwościach + `Cook Sequence N /Overwrite`** | **zweryfikowane w kodzie użytkownika i w starym show** (standard recipes) | **preferowana** — zgodna z kierunkiem; przebudowa z jednej receptury |
| D2. Phaser recipes (kroki, wartości referencyjne) | dokumentacja 2.4: możliwe w cue part, ale nie w edit recipe mode; komendy `[TEST]` | najpierw test T14a |
| A. Import XML | składnia sekwencji nieznana | odłożone, bo recipes dają to samo bez plików |
| C. Lua object API | odczyt działa, tworzenie nie | tylko jako uzupełnienie `Set` na recepturach |

Opcja D przenosi sterowanie do receptur: zmiana koloru czy fazy to edycja linii i `Cook`, nie przepisywanie cue.

### 8.4 Co to zmienia w propozycji sekcji (§5)
- `effects_release` → receptura `Specials:Release` jako obiekt (zamiast stałej wartości w każdym kroku).
- `effects_colors` → obiekty kolorów grupy używane przez referencje w recepturach.
- Każda sekcja efektów: **plan** = lista linii receptur (bez zapisu), **run** = `Store` linii + `Set` + `Cook`,
  **verify** = odczyt linii receptury i porównanie z planem (nie tylko istnienie sekwencji).
- Odtwarzanie „Cook Sequence 1001 Thru 1700” z starego show: ABE musi unikać nadpisywania sekwencji ręcznie
  zapisanych (`/Overwrite` kasuje wartości, których receptura nie dotyka — trzeba to sprawdzić przed zapisem).

## 9. Porównanie wyborów (dla decyzji O1–O5)

### O1. Wartości kroku: liczby czy referencje
- **Liczby jawne** — łatwa weryfikacja, brak zależności od innych obiektów, zgodne z R3. Minus: zmiana koloru wymaga
  przebudowy wszystkich efektów, które go używają.
- **Referencje** — jedna zmiana w obiekcie koloru aktualizuje wszystkie efekty (siła starego show). Minus: trudniejsza
  weryfikacja; brakujący obiekt psuje efekt po cichu.
- **Hybryda** (liczby domyślnie, referencje dla kolorów i `Specials:Release`) — najlepszy kompromis; wymaga reguł.

### O2. Źródło kolorów
- **Presety Color 4.x** — sprawdzone wartości i Appearance, bez nowych obiektów; wspólna paleta, bez strojenia per grupa.
- **Osobne obiekty per grupa** — strojenie per grupa jak w starym show; więcej obiektów do zarządzania i weryfikacji.
- **Oba** (presety jako baza, nadpisania per grupa) — najelastyczniejsze, najwięcej pracy.

### O3. Zakres pierwszej iteracji
- **Jedna kategoria, jedna grupa** (np. CFX, grupa E) — najmniejszy dowód całego przepływu: plan → Store → Set → Cook → verify.
- **Wszystkie kategorie, jedna grupa** — pełny projekt na jednej grupie; średnio dużo pracy.
- **Wszystkie grupy, jedna kategoria** — szybko pokazuje skalę, ale szersza powierzchnia błędu.
- Zalecenie: najpierw jedna kategoria na jednej grupie (przepływ receptur to największe ryzyko).

### O4. Haze, Blower, Safety, MFX
- **Wyłączyć** — bezpieczniej: dymy i wentylatory to urządzenia fizyczne z limitami czasowymi; MFX ma nieznane znaczenie.
- **Włączyć** — pełniejsze odwzorowanie, ale trudne do przetestowania bez sprzętu i ryzykowne przy błędnym kroku.
- Zalecenie: wyłączyć do potwierdzenia zachowania.

### O5. Zgoda na test T14a (w showfile ABE, nie w oryginale)
- **Zatwierdzić** — rozstrzyga kluczowe pytanie: czy `Store`/`Set`/`Cook` działają dla linii receptur dla naszej wersji 2.4.2.2
  i czy da się dodać krok fazowy (phaser). Zapis jest odwracalny (`ma3_snapshot`/`ma3_diff`).
- **Nie zatwierdzać** — nic nie zostanie zapisane, ale decyzje o architekturze pozostaną niesprawdzone.
- Ryzyko: `/Overwrite` w `Cook` usuwa wartości — test musi być na pustej sekwencji testowej w showfile ABE.

## 10. Co dalej (propozycja)
1. Zatwierdzenie O5 → test T14a: jedna sekwencja testowa w showfile ABE; linia standard recipe (`Store`, `Set`, `Cook`),
   potem próba linii phaser; `ma3_diff` przed/po; sekwencja usunięta.
2. Decyzje O1–O4 po wyniku testu (wynik zmienia dostępne opcje, np. jeśli phaser recipes nie da się utworzyć komendami,
   efekty fazowe trzeba zostawić ręcznie lub zrobić przez GUI).
3. Dopiero potem sekcja `effects_release` jako pierwszy krok implementacji.

## 11. Wynik testu T14a (2026-10-15) — skrót
Szczegóły: `docs/GRANDMA3_REFERENCE.md` §9.
- **Potwierdzone:** `Store Sequence … Cue … Part P.L /Overwrite`, `Assign Group N At <linia>`, `Cook Sequence N /Overwrite`,
  usunięcie sekwencji bez śladu (diff identyczny).
- **Odrzucone:** `Set … "Phase" 30` (Illegal property), selekcja fixtury jako cel `Assign` (Illegal object).
- **Nierozstrzygnięte:** tworzenie phaser recipe (kroki fazowe) — `At Phaser 1` nie jest dowodem; edycja właściwości
  receptury bez Lua; zawartość ugotowanej sekwencji (wymaga odczytu).
- **Konsekwencja dla decyzji:** pierwszy krok implementacji to receptury standardowe z selekcją grup (bez kroków
  fazowych), a edycja wartości wymaga znalezienia drogi innej niż `Set` lub Lua. Decyzje O1–O5 pozostają otwarte.

## 12. Aktualizacja po T14b — wartości receptur bez Lua
- **Droga bez Lua działa:** wartość ustawiona w programmerze → `Store Sequence N Cue C Part P.L /Overwrite /NoConfirm`
  → `Cook Sequence N /Overwrite /NoConfirm`. Dwie linie z różnymi wartościami (30 i 70) dały poprawne phasery w eksporcie.
- Zapis linii z programmera tworzy phasery per pozycja siatki — czyli dokładnie strukturę starego show.
- Rozwiązuje to problem `Set "Phase"` (Illegal property) dla zakresu „wartość na linię”. Kroki fazowe (zmiana w czasie
  w obrębie jednej linii) nadal wymagają osobnej metody — `Attribute At Phaser` nie zostało potwierdzone.
- **Proponowana wąska operacja mostu** (`recipe_set`, tylko linie `Sequence N Cue C Part P.L`, allow-lista właściwości,
  bez ogólnego Lua) NIE została wdrożona: klasyfikator zablokował zmianę pliku `handler.lua` jako „Create RCE Surface”.
  Nie jest konieczna do dalszej pracy na wartościach (działa droga z programmera).
- **Rekomendacja na T14:** do implementacji wystarczy droga z programmera; kroki fazowe — osobny test (np. Effect/Phaser
  w GUI lub `Export` istniejącego phasera z starego show i porównanie komend).

## 13. Odkrycie z eksportu sekwencji: efekty to KSZTAŁT Z BIBLIOTEKI + PRZESUNIĘCIE FAZY `[FAKT]`
Źródło: `ABE_TEST_all_sequences.xml` (oryginał), analiza tylko do odczytu.
- **Phasery nie są rysowane krok po kroku.** 9231 z 42768 phaserów ma `RelPreset="'FX Generic'.'<nazwa>'"` — odwołanie
  do presetu relatywnego z biblioteki. Najczęstsze: `Stop IFX` (2370), `02 Rel Dim Sine 1/2` (942), a także
  `Rel Dim Peak 1/16|1/8|1/4`, `Rel Dim Saw 1/4`, `Rel Dim SnapOn/SnapOff`, `Rel Dim Step 1/16|1/8|1/2`, `Pan Sine`, `Tilt Sine`.
  Nazwa koduje kształt i szybkość.
- **Kroki (`Step`) to wynik „ugotowania”** i odzwierciedlają kształt presetu; w pliku są już jako wartości
  (`Relative`, `Accel`, `Decel`, `Trans`, `Width`).
- **Rozstrzelenie grupy = `Phase`.** Wartości: 0 (2893×), −60, −180, 180, 60, 120, −36, −72, −120, 90, −108, −144 … Są to
  ułamki 360° (−36 = 360/10, −60 = 360/6, −90 = 360/4, −180 = 360/2) — czyli „fala” przechodzi przez zadaną liczbę
  fixtur w grupie.
- **`GridPos`** (`*262144` = 2^18, `*524288` = 2^19 …) — maska/pozycja w siatce; każdy fixture ma osobny phaser z innym `Phase`.

### 13.1 Wniosek: nowa, prostsza opcja E dla ABE
**E. Receptura = referencja do presetu relatywnego z biblioteki + `Phase` per fixture.** Zamiast tworzyć kroki, ABE
wybiera (kształt, szybkość, rozstrzelenie) i zapisuje to jako linię receptury. Zalety: mniej danych, łatwa zmiana kształtu
w jednym miejscu, zgodne ze starym show (ten sam wzorzec), zgodne z kierunkiem „recipes”.
Ryzyka i pytania (do testu, `[TEST]`):
1. Czy da się zapisać odwołanie do presetu relatywnego z programmera / komendą (`Preset "FX Generic"."…"` lub `RelPreset`)?
2. Czy bibliotekę `FX Generic` trzeba najpierw zaimportować do showfile ABE (nie jest tam domyślnie)? Jeśli tak — to osobna
   decyzja: import biblioteki do ABE vs. własne kształty.
3. Jak ustawić `Phase` na linii receptury (w T14 `Set "Phase"` odrzucone; działa ustawianie `XGroup`, `X`… przez `recipe_set`).

### 13.2 Zaktualizowane pytania dla użytkownika
- **O6.** Czy ABE ma używać presetów z biblioteki `FX Generic` (wymaga importu do showfile) czy budować własne kształty?
- **O7.** Zakres kształtów na start: tylko `Dim Sine` i `Stop`, czy też Peak/Saw/Step?

## 14. Implementacja na MA3 2.5.1.1 (2026-10-25) — phaser recipes — wynik, nie decyzja
> Status: zaimplementowane i zweryfikowane na konsoli jako **propozycja**; decyzje O1–O7 nadal czekają na akceptację
> (zob. `docs/TASKS.md` ABE-T14). Fakty i dowody: `docs/GRANDMA3_REFERENCE.md` §10.6. Poprzednie podejście (pula 21 `FX Generic`
> + sekwencje z phaserami per fixtura) zostało wycofane na polecenie użytkownika po porównaniu na Z01.

**Model:** efekt = **phaser recipe** w sekwencji: grupa `ALL` strefy + **Shape** z wbudowanej puli Shapes + kroki z presetów
(Dimmer: `1.1` OFF → `1.11` FULL) + `PhaseFromX 0` / `PhaseToX -360` (pełny obrót po fixturach) + `SpeedFromX 60` BPM. Przepis
komend jest w `Presets/EffectRecipes.ts` (`BuildEffectRecipeCommands`), sekcja `fx_dimmer` (`Sections/Effects.ts`).

| Element | Wartość |
|---|---|
| Numeracja sekwencji | `strefa + 200 + nr kształtu w puli Shapes` (np. 1201 = Z01 Sine), nazwa `FX Z01 Dim Sine` |
| Kształty Dimmer (start) | Sine (1), Ramp Up (3), Ramp Down (4), Snap (5), Chase (7), Sine 1/2 (8) |
| Kroki | z presetów; więcej kroków = `Insert … Part 0.1.1.<k>` + `Assign Preset` (sprawdzone na 3) |
| Weryfikacja (`CheckEffectRecipes`) | sekwencja + nazwa, linia `Part 0.1`: `SELECTION=Group G`, `SHAPE=Shape S`, `SPEEDFROMX`, `PHASETOX` |

**Zweryfikowane (2026-10-25):** `fx_dimmer` run 42/0 (7 stref × 6 kształtów), verify 294/0, trzy przebiegi = identyczny snapshot, eksport
1201: 1 `PhaserRecipe`, kroki `Dimmer.OFF`/`Dimmer.FULL`, `Shape=Shapes.Sine`, 15 phaserów z fazą 0…−336; Build All
`sections=12 failed=0`; Verify All `PASS passed=751 failed=0`. Testy jednostkowe 37/37.

**Ograniczenia i ryzyka:**
- Brak oględzin wizualnych (porównanie A/B na Z01 wykazało różnicę w typie krzywej Free vs Proportional — hipoteza).
- Tylko rodzina Dimmer. Pan (kroki `Position.'PAN MAX REF'` → `'PAN MIN REF'`) i Color to następny krok; kształty z puli Shapes są uniwersalne.
- Adresy kroków są indeksowe (`Part 0.1.1.<krok>.1`) — jedna funkcja `GetEffectStepPath`.
- Sekwencje efektów nadpisywane (`/Overwrite`); jeśli użytkownik przypisze je do executorów, ponowny przebieg ich nie usuwa.

**Decyzje do zatwierdzenia (propozycje, nie wpisane do `DECISIONS.md`):**
1. Efekty = phaser recipes z puli Shapes + kroki z presetów; pula 21 `FX Generic` wycofana (usunięta ze showfile'a, `All 1`/Selective przywrócone).
2. Numeracja sekwencji efektów `strefa + 200 + nr kształtu` i zestaw 6 kształtów Dimmer na start.
3. Faza `-360` (pełny obrót) rozłożona na grupę `ALL` strefy; prędkość startowa 60 BPM.
