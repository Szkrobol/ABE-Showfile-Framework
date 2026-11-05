/*
 * Colour palette of the show (the colour set behind Color presets 4.1..4.N, the picker sequences, macros and layout).
 *
 * The palette is an ordered, contiguous list 1..N (N <= MAX_PALETTE_COLORS): entry n becomes Preset 4.n. Without any stored
 * variable the default palette is used (the 18 colours the project always had), so existing shows do not change.
 *
 * Stored in GlobalVars (like ABE_ZoneCount / ABE_Cfg_*): ABE_Palette_Count = N and ABE_Palette_01..36 = "swatch|gel|name".
 * Parsing/serialising is pure (no MA3 calls) so it is unit-tested; only LoadStoredPalette touches GlobalVars (in try/catch,
 * so outside MA3 it falls back to the default palette).
 */

export const MAX_PALETTE_COLORS = 36;
export const PALETTE_COUNT_VAR = "ABE_Palette_Count";
export const PALETTE_ENTRY_VAR_PREFIX = "ABE_Palette_";
const FIELD_SEPARATOR = "|";

export interface ABEPaletteEntry {
    name: string;
    swatch: string;
    gel: string;
}

export function GetDefaultPalette(): ABEPaletteEntry[] {
    return [
        { name: "White", swatch: "MA", gel: "White" },
        { name: "Scarlet", swatch: "Lee", gel: "Scarlet" },
        { name: "Red", swatch: "MA", gel: "Red" },
        { name: "Surprise Peach", swatch: "Lee", gel: "Surprise Peach" },
        { name: "Orange", swatch: "MA", gel: "Orange" },
        { name: "Light Amber", swatch: "Lee", gel: "Light Amber" },
        { name: "Yellow", swatch: "MA", gel: "Yellow" },
        { name: "Lime Green", swatch: "Lee", gel: "Lime Green" },
        { name: "Green", swatch: "MA", gel: "Green" },
        { name: "Soft Green", swatch: "Lee", gel: "Soft Green" },
        { name: "Summer Blue", swatch: "Lee", gel: "Summer Blue" },
        { name: "Blue", swatch: "MA", gel: "Blue" },
        { name: "Pale Violet", swatch: "Lee", gel: "Pale Violet" },
        { name: "Violet", swatch: "MA", gel: "Violet" },
        { name: "Rose Pink", swatch: "Lee", gel: "Rose Pink" },
        { name: "Pink", swatch: "MA", gel: "Pink" },
        { name: "Zircon Warm Amber 2", swatch: "Lee", gel: "Zircon Warm Amber 2" },
        { name: "Zircon Cool Blue 6", swatch: "Lee", gel: "Zircon Cool Blue 6" },
    ];
}

/* Variable name of the entry n (1-based): ABE_Palette_01 ... ABE_Palette_36. */
export function GetPaletteEntryVarName(n: number): string {
    return PALETTE_ENTRY_VAR_PREFIX + (n < 10 ? "0" : "") + String(n);
}

export function SerializePaletteEntry(entry: ABEPaletteEntry): string {
    return entry.swatch + FIELD_SEPARATOR + entry.gel + FIELD_SEPARATOR + entry.name;
}

/* "swatch|gel|name" -> entry; null when a field is missing/empty (the name may contain '|'-free text only). */
export function ParsePaletteEntry(text: string): ABEPaletteEntry | null {
    const first = text.indexOf(FIELD_SEPARATOR);
    if (first <= 0) return null;
    const second = text.indexOf(FIELD_SEPARATOR, first + 1);
    if (second <= first + 1) return null;
    const swatch = text.substring(0, first);
    const gel = text.substring(first + 1, second);
    const name = text.substring(second + 1);
    if (swatch === "" || gel === "" || name === "") return null;
    return { name, swatch, gel };
}

/* Why the palette is not valid (null = valid). Unique names are required: Color preset names are unique in the pool. */
export function ValidatePalette(palette: ABEPaletteEntry[]): string | null {
    if (palette.length < 1) return "paleta jest pusta";
    if (palette.length > MAX_PALETTE_COLORS) return "paleta ma " + String(palette.length) + " kolorów, limit " + String(MAX_PALETTE_COLORS);
    const seen: { [name: string]: boolean } = {};
    for (let i = 0; i < palette.length; i++) {
        const entry = palette[i];
        if (entry.name === "" || entry.swatch === "" || entry.gel === "") return "kolor " + String(i + 1) + " ma puste pole";
        if (seen[entry.name] === true) return "powtórzona nazwa koloru: " + entry.name;
        seen[entry.name] = true;
    }
    return null;
}

/*
 * Palette from the stored strings: `count` and `entries[n-1]` (empty/undefined = not stored). Anything incomplete or invalid
 * (missing entry, bad count, duplicate name) gives null so the caller falls back to the default palette.
 */
export function BuildPaletteFromStored(count: string, entries: string[]): ABEPaletteEntry[] | null {
    if (count === "") return null;
    const n = Number(count);
    if (n !== n || n < 1 || n > MAX_PALETTE_COLORS || Math.floor(n) !== n) return null;

    const palette: ABEPaletteEntry[] = [];
    for (let i = 0; i < n; i++) {
        const text = entries[i];
        if (text === undefined || text === "") return null;
        const entry = ParsePaletteEntry(text);
        if (entry === null) return null;
        palette.push(entry);
    }
    return ValidatePalette(palette) === null ? palette : null;
}

/* Characters that would break the stored "swatch|gel|name" text or the SetGlobalVar quoting. */
export function HasForbiddenPaletteChars(text: string): boolean {
    return text.indexOf(FIELD_SEPARATOR) >= 0 || text.indexOf("\"") >= 0 || text.indexOf("\\") >= 0;
}

/* Why the editor input cannot be saved (null = fine): ValidatePalette plus the characters the storage cannot hold. */
export function ValidatePaletteInput(palette: ABEPaletteEntry[]): string | null {
    for (let i = 0; i < palette.length; i++) {
        const entry = palette[i];
        if (HasForbiddenPaletteChars(entry.name) || HasForbiddenPaletteChars(entry.swatch) || HasForbiddenPaletteChars(entry.gel)) {
            return "kolor " + String(i + 1) + ": niedozwolony znak (| \" \\)";
        }
    }
    return ValidatePalette(palette);
}

/*
 * Commands that store the palette: the count, entries 1..N, and an emptied tail (entries N+1..36) so a smaller palette leaves
 * no stale variables. Empty palette -> no commands. `previousCount` limits the clearing to entries that could exist.
 */
export function BuildPaletteStoreCommands(palette: ABEPaletteEntry[], previousCount: number): string[] {
    const commands: string[] = [];
    if (palette.length === 0) return commands;
    commands.push("SetGlobalVar \"" + PALETTE_COUNT_VAR + "\" \"" + String(palette.length) + "\"");
    for (let i = 0; i < palette.length; i++) {
        commands.push("SetGlobalVar \"" + GetPaletteEntryVarName(i + 1) + "\" \"" + SerializePaletteEntry(palette[i]) + "\"");
    }
    for (let i = palette.length + 1; i <= previousCount && i <= MAX_PALETTE_COLORS; i++) {
        commands.push("SetGlobalVar \"" + GetPaletteEntryVarName(i) + "\" \"\"");
    }
    return commands;
}

/* Preset numbers ("4.n") of the palette slots above the current size: their registry entries are stale and must be dropped. */
export function GetStalePaletteRegistryNumbers(paletteSize: number): string[] {
    const result: string[] = [];
    for (let n = paletteSize + 1; n <= MAX_PALETTE_COLORS; n++) result.push("4." + String(n));
    return result;
}

/* Back to the default palette: the count is emptied (anything incomplete falls back to the default 18). */
export function BuildPaletteResetCommands(): string[] {
    return ["SetGlobalVar \"" + PALETTE_COUNT_VAR + "\" \"\""];
}

function ReadStoredVar(name: string): string {
    try {
        const value: any = GetVar(GlobalVars(), name);
        if (value !== null && value !== undefined) return String(value);
    } catch (err) {}
    return "";
}

/* null when nothing valid is stored (or outside MA3). */
export function LoadStoredPalette(): ABEPaletteEntry[] | null {
    const count = ReadStoredVar(PALETTE_COUNT_VAR);
    if (count === "") return null;
    const entries: string[] = [];
    const n = Number(count);
    for (let i = 1; n === n && i <= n && i <= MAX_PALETTE_COLORS; i++) entries.push(ReadStoredVar(GetPaletteEntryVarName(i)));
    return BuildPaletteFromStored(count, entries);
}

let paletteOverride: ABEPaletteEntry[] | null = null;

/* Replaces the active palette in memory (unit tests, later profile switching); null = back to stored/default. */
export function SetPaletteOverride(palette: ABEPaletteEntry[] | null): void {
    paletteOverride = palette;
}

/* The palette in force: override, else stored in the show, else the default 18. */
export function GetActivePalette(): ABEPaletteEntry[] {
    if (paletteOverride !== null) return paletteOverride;
    const stored = LoadStoredPalette();
    return stored !== null ? stored : GetDefaultPalette();
}
