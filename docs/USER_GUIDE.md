# ABE Showfile — krótka instrukcja obsługi (operator)

Dla: operatora światła. Stan na 2026-11-06, grandMA3 2.5.1.1 onPC. Oznaczenia: **[FAKT]** sprawdzone na konsoli, **[TEST]** jeszcze niesprawdzone na lampach. Lista rzeczy do obejrzenia po nocnej sesji: [MORNING_CHECKLIST.md](MORNING_CHECKLIST.md).

## 1. Zasady
- Patch w showfile'u robisz ręcznie; ABE go tylko czyta. [FAKT]
- Plugin to `abe-showfile-framework` (Plugins, pula 1). Uruchom go z puli; otwiera się okno ABE.
- Przebudowa z `rebuild` **kasuje ręczne poprawki** layoutu. Bez `rebuild` layout jest tylko synchronizowany (dodaje/przesuwa/usuwa etykiety i kafelki). [FAKT]
- Zapisuj showfile MA3 sam przed i po większych zmianach.

## 2. Budowanie
W oknie ABE: strona SECTIONS — każda sekcja ma RUN i VERIFY. Albo BUILD EVERYTHING / VERIFY EVERYTHING. Sekcje (id): `groups`, `position_derived`, `position_macro`, `dimmer`, `color`, `color_appearance`, `gobo`, `gobo_rotation`, `beam`, `zoom`, `focus_placeholders`, `color_picker`, `fx_dimmer`, `fx_color`, `fx_move`, `layout_pos`, `layout_dim_fx`, `layout_col_fx`, `color_layout`, `layout_move_fx`, `layout_opt`, `preselect`, `layout_rig_fx`.

Z linii komend (np. do skryptów): `SetGlobalVar "ABE_Section" "<id>"` (albo `<id>:verify`), potem uruchom wtyczkę w trybie 43. Sprawdzenie całości: tryb 41 (Verify All). Wyniki w System Monitorze, linie `[ABE] VERIFY ...`. Ostatni Verify All: PASS 2489 / FAIL 21, z czego 12 nazw naprawiono; zostało 9 odchyleń ręcznych wartości (patrz §8).

## 3. Layouty
| Layout | Zawartość |
|---|---|
| 10 | COLOR PICKER |
| 11 | DIM FX |
| 12 | COL FX |
| 13 | POS |
| 14 | MOVE FX |
| 15 | BEAM / OPT |
| 16 | RIG FX — efekty na całym rigu (§7) |
| 110–115 | lustra PRESELECT dla 10–15 (kafelki-makra, nic nie odpalają) |
| 116 | sterowanie PRESELECT |

Kliknięcie kafelka w 10–15 uruchamia sekwencję (Go+). [FAKT] Numeracja: MOVE FX = start strefy + 700, BEAM/OPT = + 600.

## 4. PRESELECT krok po kroku
Cel: najpierw wybierasz, potem jednym przyciskiem puszczasz wszystko naraz.
1. Zbuduj: sekcja `preselect` (albo przycisk PRESELECT BUILD w oknie głównym). Wymaga wcześniej zbudowanych layoutów 10–15. [FAKT]
2. **Wybór:** klikasz kafelek na layoucie 110–115. Kafelek zapala się na czerwono, pozostałe w tym samym rzędzie gasną (jeden wybór na rząd). Nic nie świeci na scenie. [FAKT]
3. **TAKE** (layout 116): wybrane sekwencje dostają Goto, a reszta sekwencji layoutów, w których coś wybrałeś, dostaje Off. [TEST na lampach]
4. **COMBINE:** tylko Goto wybranych, bez wyłączania reszty (dokłada do tego, co gra). [TEST]
5. **CLEAR:** kasuje wybory i przywraca wygląd kafelków. [FAKT]
6. **SAVE n** (n = 1–8): zapisuje aktualne wybory i położenia faderów executorów do slotu looku. **LOOK n TAKE / LOOK n ADD:** odtwarza look (TAKE jak TAKE, ADD jak COMBINE). Zapis OK [FAKT]; odtwarzanie na lampach i ustawianie faderów [TEST]. Wyłączenie masterów w lookach: `SetGlobalVar "ABE_PreselMasters" "0"`.
7. **CAPTURE:** wczytuje wybory z aktualnie działających sekwencji layoutów 10–15. Opiera się na założeniu, że „działa” = sekwencja ma bieżące cue [TEST — porównaj z lampami].

Starsza ścieżka preselectu może współistnieć z tą.

## 5. Fade
Okno ABE → FADE: wartość domyślna dla całego pliku, osobna wartość dla każdego layoutu (przyciski 0 / 0.5 / 1 / 2 s lub własna wartość i SET), „USTAW WSZYSTKIE = DOMYSLNY”. Strefy z kołem barw można wyłączyć z fade (`ABE_FadeNoCol_Z<xx>` = 1), żeby koło nie kręciło się płynnie. Mechanizm to właściwość cue `CueFade` [FAKT dla Cue 1]. Czy `Goto` / `Go+ Loaded` respektują CueFade oraz pole własnej wartości w oknie: [TEST].

## 6. Efekty
Efekty dim/kolor/ruch to sekwencje z recepturami phasera na GRID (MA3 2.5). Po zmianie strefy lub kolorów wystarczy ponownie uruchomić odpowiednią sekcję; layout dopasuje się sam (bez `rebuild`).

## 7. RIG Group (layout 16)
1. Utwórz ręcznie grupę obejmującą cały rig, nazwaną **„RIG Group…”** (wielkość liter bez znaczenia; przy kilku bierze się najniższy numer).
2. Uruchom sekcję `layout_rig_fx`. Powstaje 8 efektów (6 kombinacji Dim+Move, 2 pojedyncze), przełącznik dimmera, STOP. Wspólny speed master: Master 3.3. [kod gotowy; na konsoli bez grupy sekcja kończy się notatką bez błędu — FAKT; sam efekt i dwie linie receptury Dim+Move na jednej grupie: TEST]
3. Efekt Dim działa tylko przy włączonym świetle — użyj przełącznika dimmera (sekwencja 9010: cue 1 ON, cue 2 OFF).

## 8. Najczęstsze problemy
| Objaw | Co robić |
|---|---|
| „Brak grupy 'RIG Group…'” | Utwórz grupę ręcznie, uruchom `layout_rig_fx` ponownie. |
| Sekcja nic nie robi / stare kafelki | Uruchom ponownie sekcję; `rebuild` tylko jeśli akceptujesz utratę ręcznych zmian. |
| Verify: nazwa sekwencji z `#2` | W MA3 już istniała sekwencja o tej nazwie. Usuń starą lub zmień nazwę: `Label Sequence <nr> "<nazwa>"`. [FAKT] |
| Verify: „Color Breathe SpeedFromX=27, oczekiwano 12”; „Dim Bounce PhaseToX=180, oczekiwano -180” | Ręcznie zmienione wartości (np. edytorem FX). Zostaw albo przebuduj sekcję (nadpisze zmiany). |
| PAN REF nil dla Z02 | Ustaw ręcznie presety Pan 2.23 / 2.24. Z06 i Z07 nie mają pana. |
| Okno nie otwiera się po wdrożeniu | Odśwież wtyczki (reload) i uruchom ponownie. Przy dziwnym zachowaniu: komunikaty `[ABE]` w System Monitorze. |
| Prompt blokujący ReloadUI | Zamknij prompt w MA3, dopiero potem odświeżaj. [FAKT, zob. pamięć projektu] |

## 9. Czego jeszcze nie ma
Ikony części kształtów (CIRCLE, EIGHT, FLY_*), potwierdzenie TAKE/COMBINE/LOOK na lampach, wygląd okna głównego (11 wierszy). Szczegóły w [MORNING_CHECKLIST.md](MORNING_CHECKLIST.md), [GRANDMA3_REFERENCE.md](GRANDMA3_REFERENCE.md) (§13–16) i [TASKS.md](TASKS.md).
