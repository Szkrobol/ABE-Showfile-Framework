# EFFECTS_DESIGN — propozycja sekcji efektów (ABE)

> Status: **PROPOZYCJA — nic nie jest zatwierdzone.** Każda decyzja oznaczona `OTWARTE` wymaga akceptacji
> użytkownika przed wpisem do `docs/REQUIREMENTS.md` / `docs/DECISIONS.md`.
> Oznaczenia: `[FAKT]` — w kodzie lub w eksporcie starego show; `[HIPOTEZA]` — niezweryfikowane; `[TEST]` — do
> sprawdzenia na MA3 (tylko w showfile ABE, po zgodzie, nigdy w `Show_do_inspiracji`).
> Źródło wiedzy: `docs/OLD_SHOWFILE_ANALYSIS.md` §13–14 oraz `reference/old-show/`.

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
