/*
 * ABE-T26: cue fade time per layout + the colour-fade exception for colour-wheel zones. Pure logic, no MA3 calls (the reader is injected).
 *
 * Settings (global vars, strings; a missing / invalid / non-positive value = "0" = nothing changes):
 *   ABE_Fade_L<layout>      fade in seconds applied to every cue of the layout's sequences (layouts 10..15)
 *   ABE_FadeNoCol_Z<zone>   "1" = zone ignores fade on COLOUR sequences (colour-wheel fixtures: a spinning wheel looks bad)
 * Command form (docs/GRANDMA3_REFERENCE.md): `Set Sequence N Cue c Property "CueFade" "<s>"` [FAKT 2.5.1.1, exported as CueInFade].
 * The granularity of the exception is the ZONE, because colour sequences are built per zone (one sequence = one zone's groups).
 */

export type ABEFadeReader = (varName: string) => string | null;

export const FADE_VAR_PREFIX = "ABE_Fade_L";
export const FADE_NO_COLOUR_VAR_PREFIX = "ABE_FadeNoCol_Z";
export const FADE_MAX_SECONDS = 600;

export interface ABEFadeLayoutInfo {
    layout: number;
    label: string;
    /* true = the layout carries COLOUR sequences, so the colour-wheel exception applies */
    colour: boolean;
}

export const FADE_LAYOUTS: ABEFadeLayoutInfo[] = [
    { layout: 10, label: "COLOR PICKER", colour: true },
    { layout: 11, label: "DIM FX", colour: false },
    { layout: 12, label: "COL FX", colour: true },
    { layout: 13, label: "POS", colour: false },
    { layout: 14, label: "MOVE FX", colour: false },
    { layout: 15, label: "BEAM/OPT", colour: false },
];

export function FadeVarName(layout: number): string {
    return FADE_VAR_PREFIX + String(layout);
}

export function FadeNoColourVarName(zoneId: number): string {
    const id = zoneId < 10 ? "0" + String(zoneId) : String(zoneId);
    return FADE_NO_COLOUR_VAR_PREFIX + id;
}

/* "1.5" / "1,5" -> 1.5; anything invalid or <= 0 -> 0; capped at FADE_MAX_SECONDS; rounded to 0.1 s */
export function ParseFadeSeconds(raw: string | null): number {
    if (raw === null || raw === undefined) return 0;
    const value = Number(String(raw).replace(",", "."));
    if (!(value > 0)) return 0;
    const capped = value > FADE_MAX_SECONDS ? FADE_MAX_SECONDS : value;
    return Math.round(capped * 10) / 10;
}

export function FormatFadeSeconds(seconds: number): string {
    const rounded = Math.round(seconds * 10) / 10;
    return String(rounded);
}

export const FADE_DEFAULT_VAR = "ABE_Fade_Default";
export const FADE_BUTTON_STEPS = [0, 0.5, 1, 2];

export function GetDefaultFade(read: ABEFadeReader): number {
    return ParseFadeSeconds(read(FADE_DEFAULT_VAR));
}

function IsSet(raw: string | null): boolean {
    return raw !== null && raw !== undefined && raw !== "";
}

/* the layout's own value when set, otherwise the file-wide default (ABE_Fade_Default) */
export function GetLayoutFade(layout: number, read: ABEFadeReader): number {
    const raw = read(FadeVarName(layout));
    if (IsSet(raw)) return ParseFadeSeconds(raw);
    return GetDefaultFade(read);
}

/* true when neither the layout nor the default has been set by the user (builders may keep their historical value) */
export function IsFadeUnset(layout: number, read: ABEFadeReader): boolean {
    return !IsSet(read(FadeVarName(layout))) && !IsSet(read(FADE_DEFAULT_VAR));
}

/* next button step after `current` (cycles 0, 0.5, 1, 2); a custom typed value jumps to the first step above it */
export function NextFadeStep(current: number): number {
    for (let i = 0; i < FADE_BUTTON_STEPS.length; i++) {
        if (FADE_BUTTON_STEPS[i] > current) return FADE_BUTTON_STEPS[i];
    }
    return FADE_BUTTON_STEPS[0];
}

export function IsColourFadeIgnored(zoneId: number, read: ABEFadeReader): boolean {
    return read(FadeNoColourVarName(zoneId)) === "1";
}

/*
 * The CueFade to write for one sequence, or null = write nothing (keep MA3's / the builder's own value).
 * - colour sequence of an ignoring zone -> 0 (explicit, so a rebuild resets an earlier fade);
 * - otherwise the layout's fade when > 0;
 * - otherwise `fallback` (e.g. the colour picker's historical 1 s) or null.
 */
export function ResolveCueFade(
    layout: number, zoneId: number, isColourSequence: boolean, read: ABEFadeReader, fallback: number | null = null,
): number | null {
    if (isColourSequence && IsColourFadeIgnored(zoneId, read)) return 0;
    const fade = GetLayoutFade(layout, read);
    if (IsFadeUnset(layout, read)) return fallback;
    return fade;
}

/* CueFade for cues 1..cueCount of a sequence ("Sequence N") */
export function BuildCueFadeCommands(sequenceNumber: number, cueCount: number, seconds: number | null): string[] {
    const commands: string[] = [];
    if (seconds === null || seconds < 0) return commands;
    for (let c = 1; c <= cueCount; c++) {
        commands.push("Set Sequence " + String(sequenceNumber) + " Cue " + String(c) + " Property \"CueFade\" \"" + FormatFadeSeconds(seconds) + "\"");
    }
    return commands;
}

/*
 * Auto-hint only (the manual list decides): a fixture type "looks like" a colour-wheel fixture when it has a colour attribute of the
 * wheel kind (Color1 / Color2 / ColorWheel...) - and no ColorRGB_* attributes. [HIPOTEZA] MA3 attribute names of wheels:
 * to be confirmed by the probe below on the console.
 */
export function LooksLikeColourWheel(attributeNames: string[]): boolean {
    let wheel = false;
    for (const raw of attributeNames) {
        const name = raw.trim().toLowerCase();
        if (name.indexOf("colorrgb") === 0 || name.indexOf("colourrgb") === 0) return false;
        /* no regex literals: TSTL does not support them. Color<digit> / Colour<digit> / ColorWheel* / ColourWheel* */
        const prefixLength = name.indexOf("colour") === 0 ? 6 : (name.indexOf("color") === 0 ? 5 : 0);
        const next = prefixLength > 0 ? name.charAt(prefixLength) : "";
        const startsWithDigit = next !== "" && next >= "0" && next <= "9";
        if (startsWithDigit || name.indexOf("colorwheel") === 0 || name.indexOf("colourwheel") === 0) wheel = true;
    }
    return wheel;
}

/* zone ids whose fixtures all/any look like wheel fixtures: input rows {zoneId, attributeNames} per fixture */
export function SuggestWheelZones(rows: { zoneId: number; attributeNames: string[] }[]): number[] {
    const seen: { [id: number]: boolean } = {};
    const result: number[] = [];
    for (const row of rows) {
        if (seen[row.zoneId] === true) continue;
        if (LooksLikeColourWheel(row.attributeNames)) {
            seen[row.zoneId] = true;
            result.push(row.zoneId);
        }
    }
    return result.sort((a, b) => a - b);
}
