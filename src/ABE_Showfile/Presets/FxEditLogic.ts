/*
 * FX EDIT (pure logic): the argument of the command-line trick and the step rules of the editor window.
 * Flow (like the old MBL FX Setter): the layout button puts `Call Plugin "abe-showfile-framework" "EDITFX:` into the command
 * line, a click on an effect appends `Sequence N`, Enter starts the plugin with that text as its argument.
 */

export const FX_EDIT_PREFIX = "EDITFX:";

export interface ABEFxEditProperty {
    name: string;
    label: string;
    kind: "phase" | "count" | "speed";
}

/* X column and Y column of the window; the last row is the speed. */
export const FX_EDIT_X: ABEFxEditProperty[] = [
    { name: "PhaseFromX", label: "X Phase from", kind: "phase" },
    { name: "PhaseToX", label: "X Phase to", kind: "phase" },
    { name: "XBlock", label: "X Block", kind: "count" },
    { name: "XGroup", label: "X Group", kind: "count" },
    { name: "XWings", label: "X Wings", kind: "count" },
    { name: "XShuffle", label: "X Shuffle", kind: "count" },
];
export const FX_EDIT_Y: ABEFxEditProperty[] = [
    { name: "PhaseFromY", label: "Y Phase from", kind: "phase" },
    { name: "PhaseToY", label: "Y Phase to", kind: "phase" },
    { name: "YBlock", label: "Y Block", kind: "count" },
    { name: "YGroup", label: "Y Group", kind: "count" },
    { name: "YWings", label: "Y Wings", kind: "count" },
    { name: "YShuffle", label: "Y Shuffle", kind: "count" },
];
export const FX_EDIT_SPEED: ABEFxEditProperty = { name: "SpeedFromX", label: "Speed", kind: "speed" };

export const FX_EDIT_PHASE_STEP = 30;
export const FX_EDIT_SPEED_STEP = 5;

/* The sequence number in the text the command line delivered ("EDITFX: Sequence 1201", "EDITFX:Sequence 1201"); null if none. */
export function ParseEditSequence(text: string): number | null {
    const at = text.indexOf(FX_EDIT_PREFIX);
    if (at < 0) return null;
    const rest = text.substring(at + FX_EDIT_PREFIX.length);
    const word = rest.indexOf("Sequence");
    if (word < 0) return null;
    let i = word + "Sequence".length;
    while (i < rest.length && rest.charAt(i) === " ") i++;
    let digits = "";
    while (i < rest.length) {
        const c = rest.charAt(i);
        if (c < "0" || c > "9") break;
        digits += c;
        i++;
    }
    if (digits.length === 0) return null;
    return Number(digits);
}

/* Test/automation form: "EDITFX:+PhaseToX Sequence 1201" = one click on + of that property (- for minus). */
export function ParseEditAction(text: string): { name: string; dir: number } | null {
    const at = text.indexOf(FX_EDIT_PREFIX);
    if (at < 0) return null;
    const rest = text.substring(at + FX_EDIT_PREFIX.length);
    const sign = rest.charAt(0);
    if (sign !== "+" && sign !== "-") return null;
    let name = "";
    for (let i = 1; i < rest.length; i++) {
        const c = rest.charAt(i);
        if (c === " ") break;
        name += c;
    }
    return name.length === 0 ? null : { name, dir: sign === "+" ? 1 : -1 };
}

function ToInt(value: string): number | null {
    const n = Number(value);
    if (n !== n) return null;
    return Math.floor(n);
}

/* Next value of a property after a click on - (dir -1) or + (dir +1); values are strings as MA3 keeps them. */
export function NextEditValue(prop: ABEFxEditProperty, current: string, dir: number): string {
    const n = ToInt(current);
    if (prop.kind === "phase") return String((n === null ? 0 : n) + dir * FX_EDIT_PHASE_STEP);
    if (prop.kind === "speed") {
        const next = (n === null ? 60 : n) + dir * FX_EDIT_SPEED_STEP;
        return String(next < 1 ? 1 : next);
    }
    /* count: "None" is off, the first usable value is 2 */
    if (n === null || n < 2) return dir > 0 ? "2" : "None";
    if (dir < 0 && n === 2) return "None";
    return String(n + dir);
}

/* The same effect in every zone: the sequence offset inside the zone block (201..299 dimmer, 301..399 colour) applied to all zone starts. */
export function ResolveEditTargets(sequence: number, zoneStarts: number[], allZones: boolean): number[] {
    if (!allZones) return [sequence];
    let offset = -1;
    for (let i = 0; i < zoneStarts.length; i++) {
        const o = sequence - zoneStarts[i];
        if ((o >= 201 && o <= 299) || (o >= 301 && o <= 399)) offset = o;
    }
    if (offset < 0) return [sequence];
    const result: number[] = [];
    for (let i = 0; i < zoneStarts.length; i++) result.push(zoneStarts[i] + offset);
    return result;
}
