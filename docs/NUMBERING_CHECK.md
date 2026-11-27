# Kontrola numeracji (2026-11-06)

Źródła: `Presets/Numbers.ts`, `Groups/Numbers.ts`, `Core/Zones.ts` (strefa: `start = id * 1000`, `end = start + 999`), `PositionMacro.ts`, `ColorEffects.ts`, `EffectRecipes.ts`, `DimSwitch.ts`. Tylko odczyt; kodu nie zmieniano. Oznaczenia: [FAKT] z kodu, [HIPOTEZA] niezweryfikowane.

## Sekwencje (per strefa: `zone.start + offset`)
| Zakres | Co | Źródło |
|---|---|---|
| +190 | przełącznik dimmera | DimSwitch.ts |
| +200 + nr kształtu | efekty dimmer (recepty) | EffectRecipes.ts |
| +300 + nr kształtu | efekty koloru | ColorEffects.ts |
| +400 + kolor (1..36) | przyciski pickera | Numbers.ts |
| +500 + slot (1..10) | POS | Numbers.ts |
| +600 + slot (1..99) | BEAM/OPT | Numbers.ts |
| +700 + slot (1..9) | MOVE FX (do 2026-11-06 +600, T27c) | Numbers.ts |

## Makra
| Numer | Co |
|---|---|
| 51..70 | ALL COLOR (50+n, n<=20) |
| 71..106 | FX koloru globalne (70+n, n 1..36) |
| 171..186 | ALL COLOR n>20 (150+n) |
| 301, 302, 303 | stop wszystkich: DIM / COL / MOVE |
| 300+zoneId*10+kind (kind 1 bulb, 2 stop dim, 3 stop col, 4 stop move) | zoneId 1..9 -> 311..394 |
| 1000 | ABE BUILD GLOBAL POSITIONS (jedyne makro pozycji w kodzie) |
| 3390, 3590 | FX EDIT dim / col |
| 3411..3499, 3611..3699 | stare EDIT (3400/3600 + zoneId*10 + slot), usuwane przy buildzie |
| 9990 | tymczasowe makro sondy 46 (usuwane) |
| planowane: 5000-5999 | PRESELECT (jeszcze nie w kodzie) |

## Appearance
| Zakres | Co |
|---|---|
| 1..15 | wbudowane MA3 |
| 101..136 | paski kolorów (100+n) |
| 201..236 / 301..336 / 401..436 / 501..536 | przyciski koloru: nieaktywny / wybrany / FX / ALL |
| 600+ ... / 650+ ... | ikony FX off / on (do ok. 664) |
| 701..710 | POS off; 721.. cue POS (720+(slot-1)*3+h) |
| 801+ / 851+ | OPT off (800+1+idx) / on (850+1+idx) |
| wolne: 540-599, 665-699, 751-799, 900+ | miejsce na czerwone appearance PRESELECT (planowane; w kodzie brak) |

## Obrazy (Images pool 3)
901..904 kolor (900+), 921..934 FX (920+), 941..950 POS (940+), 961.. OPT (960+). Wolne: 905-920, 935-940, 951-960.

## Layouty
10 COLOR PICKER, 11 DIM FX, 12 COL FX, 13 POS, 14 POS FX (MOVE FX), 15 BEAM OPT. Planowane PRESELECT 110..115 (layout+100): w kodzie brak, więc brak kolizji w kodzie; [HIPOTEZA] ręczne layouty użytkownika na 110+ nie są sprawdzone (wymaga odczytu z MA3).

## Presety / mastery / grupy
- Pozycje (pula 2): 1..22, referencje Pan 23, 24; tymczasowe zone.start+900..903.
- Dimmer globalny 1..11 (osobna pula). Kolor globalny 4.1..36; picker 4.<zoneId*100+slot> (slot 1..4, zoneId 1..9 -> 101..904).
- Mastery 3.1 DIM FX, 3.2 COL FX, 3.3 MOVE FX.
- Grupy w strefie: 0..7 role, 10+3*i domeny (MASTER/GRID/LINEAR), 20+2*i domeny ODD/EVEN, 100+ pozycyjne.

## Nakładania
1. **[FAKT] MOVE FX i BEAM/OPT: oba `zone.start + 600 + slot`.** MOVE FX slot 1..9 = 601..609 w tej samej sekwencji co OPT slot 1..9. Realna kolizja, jeśli strefa ma oba layouty. Propozycja: MOVE FX na +700 (wolne, w granicy +999); zmiana wymaga zgody i przebudowy.
2. **[FAKT, zależne od danych] Domeny a ODD/EVEN domen:** domena o indeksie 3 daje 19/20/21 (`10+3*i`), co pokrywa 20/21 (DOMAIN 1 ODD/EVEN). Dotyczy stref z >=4 domenami. Z06 ma 2 domeny (6011, 6014), więc bez skutku dziś.
3. **[FAKT, ryzyko] Offsety sekwencji +200 / +300 + numer kształtu:** bez nakładania tylko gdy numer kształtu w puli Shapes <= 99. Zakres nie sprawdzany [HIPOTEZA].
4. **[FAKT, ryzyko] Appearance FX (600+/650+) i OPT (800+/850+):** off i on rozdzielone o 50, więc nakładają się, jeśli liczba ikon >50. Dziś ikon jest ok. 14 (FX) i mniej niż 50 (OPT) - brak kolizji.
5. **Makra 71..106 (FX koloru) vs stare makra pickera 100*z+kolor:** stare 101..118 pokrywają się z 101..106. Stare są usuwane przy buildzie; [HIPOTEZA] kolejność usuwania/tworzenia nie sprawdzona, ryzyko skasowania nowego makra, jeśli czyszczenie leci po utworzeniu. Wymaga odczytu ColorPicker.ts (linie ok. 300-340).
6. **Makra 3390/3590 vs makra stref:** w kodzie jest tylko makro 1000 (komentarz o 1000..7000 w Numbers.ts jest historyczny). 3390/3590 i stare 3400+/3600+ nie kolidują z niczym w kodzie. Brak kolizji z 300+zoneId*10 (max 394).
7. **Makra 5000-5999 (PRESELECT) i appearance czerwone:** nie ma ich jeszcze w kodzie; zakres 5000-5999 jest wolny względem wszystkich powyższych. Czerwone appearance proponowane od 900 (wolne); sprawdzić jeszcze `stare grafiki i appearances/` i ręczne appearance w showfile.
8. **Brak nakładań:** 300+zoneId*10+kind vs 301..303 (zoneId>=1), layouty 10..15 vs 110..115, obrazy między sobą, picker 4.101..904 vs globalne 4.1..36.

## Do sprawdzenia na MA3 (nie z kodu)
Zajęte numery makr/appearance/layoutów 110+ i 5000+ ręcznie utworzone przez użytkownika.
