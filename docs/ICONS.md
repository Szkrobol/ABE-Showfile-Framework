# Biblioteka ikon (tsz_*) — mapa

Źródło: folder `stare grafiki i appearances/` (images, appearances). [FAKT 2026-11-05] `images/` jest IDENTYCZNY (nazwy + rozmiary, 0 różnic)
z biblioteką systemową `C:/ProgramData/MALightingTechnology/gma3_library/media/images` (tam, skąd importuje plugin, `GetImageLibraryPath`).
Nic nie trzeba kopiować ani przestawiać.

## Format
- Obraz: `tsz_<nazwa>_(active|inactive).png` (200x200, czarne koło/kwadrat z białym znakiem) + `.png.xml` (`<UserImage Name FileName AddAlpha="No"/>`).
  Import: `Import Image "Images".<n> /File "<plik>.png.xml" /Path "<biblioteka>" /nc` [FAKT, MA3 2.5.1.1].
- Appearance XML (`appearances/tsz_*_active|inactive.xml`): `<Appearance Name Color="1,1,1,1" MediaFileName="CUSTOM/<plik>.png">` + `DependencyExport`
  (obraz osadzony w FileContent). ABE NIE importuje tych XML; tworzy własne appearances (`Store Appearance`, `Assign Image ... At Appearance`, ImageR/G/B).
- Podfolder `tsz__color_picker__v2_2_2_dev/` (67 par c1..c?) = stary picker kolorów (nieużywany).
- 326 nazw bazowych tsz_*; reszta appearances to systemowe (group a..h, macro, master, view, sequence ...).

## Rodziny (nazwa bazowa, bez _active/_inactive)
- Pozycje: straight_up/down, fan_in_down, fan_out_up/down, fan2..6_up/down (strzałki z cyfrą), special_pos1/2, up, down, up_down, up_down_in, inside_out, outside_in, left_right(_in), circle, eight, spot, sweep
- Fala/ruch: sine, sine2, saw(2/4/8), pan_sine, tilt_sine, tilt_plus_sine, pan_snap, tilt_snap, zoom_sine, iris_*, step2/4/8/16, peak2..16, snap_on/off(2/4/8/16)
- Układ: odd_even(_b), y_odd_even(_b), lr_block(_b), ud_block(_b), left_right, up_down, fly_in/out, wings
- Dimmer/strobe: dimmer, dimmer_off, strobe, strobe_off, nstrobe, rstrobe, blind, open, off
- Czas/mnożnik: t0s,t1s,t2s,t5s, factor_x0/x0p5/x1/x2
- Beam: gobo11/12/13/21/22/23 (tylko te pliki istnieją w bibliotece; użyte w layout 15), prism(1/2), frost(_light/_medium), zoom_*, iris_*, rot_off/slow/fast
- UI: stop, take, clear, custom (EDIT), assign, recall, live, capture, combine, swap, toggle, selector, screen1..3, creative1..3, c1..c3, ambient, auto_col/int/pos, groups, wings

## Użycie w ABE
- Layouty 11/12: `Presets/FxIcons.ts` (obrazy 3.921+, appearances 601+/651+).
- Layout 13 POS: obrazy 3.941..3.950, appearances 701..710 (off) i 721..738 (cue: 6 rodzajów x LOW/MID/HIGH, potem single).
  [wg screena użytkownika 2026-11-05] CENTER=fan_out_up, STRAIGHT=straight_down, FAN IN=fan_in_down, FAN OUT=fan_out_down, X=tsz_x (nowa),
  BACKLIGHT=ambient (ikona użytkownika, fale), 3 FAN=fan3_up, BACKLIGHT 2=straight_up (tymczasowo), SPECIAL 1/2=special_pos1/2.
  Wysokość: LOW niebieski, MID bursztyn, HIGH biały (tint appearance cue); wyłączony = szary.

## Nowe ikony (generowane, `assets/icons/`)
- `tsz_x`, `tsz_backlight` (lampa u góry, wiązki zbiegają się do obiektu), `tsz_low` / `tsz_mid` / `tsz_high` (trzy poziomy, pełny = wybrana wysokość).
  Format jak biblioteka: `_inactive` czarne koło + biały znak, `_active` czarny znak na przezroczystym tle, 200x200 + `.png.xml`.
  Skopiowane (bez nadpisywania) do `C:/ProgramData/MALightingTechnology/gma3_library/media/images`; folder `stare grafiki i appearances/` nietknięty.
- Podpięte: X (slot 5) i BACKLIGHT (slot 7). Znaczniki LOW/MID/HIGH NIE są podpięte (kafelek ma jeden obraz; wysokość = tint) — gotowe do ew. użycia jako osobne przyciski.

## Braki
- BACKLIGHT 2 bez własnej ikony (fan_out_down). Wygląd nowych ikon niezweryfikowany na konsoli MA3 (import `.png.xml`).

## Ikony RIG FX i PRESELECT (2026-11-06)
- RIG FX (layout 16): kafelki efektów używają appearances `FxIcons` wg pierwszego kształtu (`GetEffectIconKey`: Dim, a dla "Move Circle" klucz CIRCLE → domyślna STEP4); przełącznik dimmera BULB/DIM_OFF; STOP = `tsz_stop`. CIRCLE/EIGHT/FLY_* nadal bez własnej ikony.
- PRESELECT (layout 116): `Presets/PreselectIcons.ts` — obrazy 3.991..3.995 (`tsz_take`, `tsz_combine`, `tsz_clear`, `tsz_capture`=SAVE, `tsz_recall`=LOOK TAKE), appearances 561..565 (tint: zielony/bursztyn/czerwony/niebieski/zielony). LOOK ADD używa COMBINE. Kafelki lustrzane 110–115 zostają czerwonym paskiem (980/981).
- Biblioteka ma tylko wersje `_inactive` dla take/combine/clear/capture (biała maska + tint appearance, jak ikony FX).
