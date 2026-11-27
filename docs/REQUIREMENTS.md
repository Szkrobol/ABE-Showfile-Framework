# REQUIREMENTS — wymagania projektu ABE Showfile Framework

> Statusy: `ZATWIERDZONE` (zaakceptowane przez użytkownika) / `OTWARTE` (do rozstrzygnięcia).
> Rola pliku: wymagania (ten plik) vs decyzje architektoniczne (`docs/DECISIONS.md`) vs stan implementacji (`docs/CURRENT_STATUS.md`).
> Nie dopisuj wymagań bez akceptacji użytkownika; kwestie niepewne oznaczaj jako `OTWARTE`.
> Poziom pewności szczegółów: `[FAKT]` / `[HIPOTEZA]` / `[TEST]` (konwencja w `AGENTS.md`).

## Konwencje wpisów

- **ID** — skrót wymagania (R1, R2, ...).
- **Status** — `ZATWIERDZONE` (zaakceptowane przez użytkownika) lub `OTWARTE` (kwestia do rozstrzygnięcia).
- **Źródło** — dokument/rozmowa, w której wymaganie zostało zatwierdzone.
- **Status implementacji** — `WDRÓŻONE` / `W TRAKCIE` / `ODŁOŻONE` (szczegóły w `docs/CURRENT_STATUS.md`).
- **Uwagi** — powiązania z decyzjami i stanem implementacji.

## Wymagania zatwierdzone

### R1 — Patch jest źródłem prawdy
- **Status:** ZATWIERDZONE. **Źródło:** `copilot-instructions.md` (zasada projektu), potwierdzona przez użytkownika.
- **Treść:** Framework nie tworzy i nie nadpisuje patchu — odkrywa i waliduje istniejący patch showfile'a.
- **Status implementacji:** WDRÓŻONE (`Fixtures/Discovery.ts`, `Fixtures/Validation.ts`).

### R2 — Shutter1 wykluczony z generatora Beam
- **Status:** ZATWIERDZONE (użytkownik, 2026-10-10). **Źródło:** ustalenie użytkownika z 2026-10-10.
- **Treść:** `Shutter1` pozostaje w osobnym podsystemie Strobe/Shutter i jest wykluczony z generatora Beam.
- **Uwagi:** decyzja D9 (`docs/DECISIONS.md`); wcześniejsza uwaga o uwzględnieniu `Shutter1` w Beam
  została rozstrzygnięta na rzecz wykluczenia.
- **Status implementacji:** WDRÓŻONE (`Presets/Beam.ts:707-708`, commit `96f33d9`).

### R3 — Wartości presetów z rzeczywistych ChannelSetów (z rozróżnieniem placeholderów)
- **Status:** ZATWIERDZONE (użytkownik, 2026-10-10). **Źródło:** ustalenie użytkownika z 2026-10-10.
- **Treść:** Wartości presetów pobiera się z rzeczywistych ChannelSetów fixture'a, jeśli są dostępne.
  Nie zakłada się uniwersalnych wartości dla wszystkich fixture types. Niedostępność ChannelSetów
  musi być obsłużona i udokumentowana. Wymaganie nie obejmuje **celowo pustych placeholderów**
  (Iris, rotacja prism/gobo, Focus) — dla nich nie wymusza się ChannelSetów.
- **Uwagi:** decyzje D7/D8/D17 (`docs/DECISIONS.md`); Beam i Gobo używają ChannelSetów, Strobe — do wdrożenia.
- **Status implementacji:** W TRAKCIE.

### R4 — Strobe: docelowo wymagana funkcja execute (odłożona)
- **Status:** ZATWIERDZONE (użytkownik, 2026-10-10) — jako wymaganie docelowe. **Źródło:** ustalenie użytkownika z 2026-10-10.
- **Treść:** Generator Strobe ma docelowo posiadać funkcję `execute`. Brak tej funkcji dziś to
  **niedokończona praca odłożona na później**, nie świadoma decyzja o rezygnacji.
  Zachowanie funkcji `execute` nie jest jeszcze ustalone — nie jest częścią tego wymagania.
- **Uwagi:** nie jest decyzją projektową (usunięta D18 w `docs/DECISIONS.md`);
  stan implementacji: `docs/CURRENT_STATUS.md` (Strobe).
- **Status implementacji:** ODŁOŻONE (`Presets/Strobe.ts` — tylko `BuildStrobePlan`).

### R5 — Dimmer i Color są presetami globalnymi i uniwersalnymi
- **Status:** ZATWIERDZONE (użytkownik, 2026-10-12). **Źródło:** polecenie użytkownika z 2026-10-12.
- **Treść:** Dimmer ma presety od OFF do FULL co 10% („w pełni uniwersalne i na początku poola jak przy Position”).
  Color jest globalny (jedna paleta w puli 4 dla wszystkich stref). Żaden z nich nie ma numerów strefowych.
- **Uwagi:** decyzje D21, D22, D23; zadania ABE-T07, ABE-T08, ABE-T09 w `docs/TASKS.md`.
- **Status implementacji:** WDRÓŻONE (generowanie zweryfikowane na MA3); odczyt wartości po przywołaniu i test
  wizualny koloru — W TRAKCIE.

## Kwestie otwarte (nie są wymaganiami)

- **O1. Pool presetów 4.x** — nieużywany przez żaden generator; `[HIPOTEZA]` rezerwacja pod Color/Strobe,
  brak dowodu w kodzie.
- **O2. Nazwy presetów a typ fixture** — `GetFixtureLabel()` używa nazwy strefy, nie typu fixture;
  możliwe kolizje nazw przy wielu typach w strefie (szczegóły: `docs/CURRENT_STATUS.md`, pkt 4.2).
- **O3. Interpretacja commita `e650189`** — kwestia historyczna (intencja autora niepotwierdzona),
  **nie** wymaganie funkcjonalne; opis diffu: `docs/CURRENT_STATUS.md`, pkt 4.10.