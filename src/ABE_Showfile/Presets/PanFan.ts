/*
 * Pan fan commands built from the operator's Pan range references (2.23 PAN MAX REF / 2.24 PAN MIN REF).
 * Pure functions: no MA3 globals, unit-tested. `Thru` between two presets fans preset NUMBERS, not values
 * (verified 2026-10-25 on 2.5.1.1: all fixtures got the second preset), so the values are read from the
 * programmer (Presets/PanReference.ts) and written into `At <max> Thru <min>`.
 */

export interface ABEPanReference { max: number; min: number; }

const PLACEHOLDER_MAX = "<PAN MAX REF>";
const PLACEHOLDER_MIN = "<PAN MIN REF>";

/**
 * Position inside the attribute range (UI percent from GetProgPhaser) -> physical value. PHYSICALTO is at 0 %,
 * PHYSICALFROM at 100 % (Mac Viper Pan on 2.5.1.1: from 270, to -270; 68.5185 % <-> 100 degrees).
 */
export function PercentToPhysical(percent: number, physicalFrom: number, physicalTo: number): number {
    return physicalTo + (percent / 100) * (physicalFrom - physicalTo);
}

export function FormatPan(value: number): string {
    return String(Math.round(value * 10) / 10);
}

function Fan(from: string, to: string): string {
    return 'Attribute "Pan" At ' + from + " Thru " + to;
}

/** FAN IN: from the max reference to the min reference across the selection. */
export function PanFanInCommand(pan: ABEPanReference | null): string {
    if (pan === null) return Fan(PLACEHOLDER_MAX, PLACEHOLDER_MIN);
    return Fan(FormatPan(pan.max), FormatPan(pan.min));
}

/** FAN OUT: the reverse of FAN IN. */
export function PanFanOutCommand(pan: ABEPanReference | null): string {
    if (pan === null) return Fan(PLACEHOLDER_MIN, PLACEHOLDER_MAX);
    return Fan(FormatPan(pan.min), FormatPan(pan.max));
}

/** One end of the range for every selected fixture (X pattern: alternating ends). */
export function PanValueCommand(value: number | null, end: "max" | "min"): string {
    if (value === null) return 'Attribute "Pan" At ' + (end === "max" ? PLACEHOLDER_MAX : PLACEHOLDER_MIN);
    return 'Attribute "Pan" At ' + FormatPan(value);
}

/*
 * How the Pan read from a recalled fan sits against the operator's references: "forward" = first fixture at `first`
 * and last at `last`; "reversed" = the other way round (the fan runs against the selection order, e.g. in a mirrored
 * zone); "mismatch" = the ends are not the reference values at all. Only the values are asserted, not the direction.
 */
export function ClassifyFanEnds(values: number[], first: number, last: number, tolerance: number): "forward" | "reversed" | "mismatch" {
    if (values.length < 2) return "mismatch";
    const a = values[0];
    const b = values[values.length - 1];
    if (Math.abs(a - first) <= tolerance && Math.abs(b - last) <= tolerance) return "forward";
    if (Math.abs(a - last) <= tolerance && Math.abs(b - first) <= tolerance) return "reversed";
    return "mismatch";
}

/** Derived position keys whose value depends on the Pan range references. */
export function PositionKeyNeedsPan(key: string): boolean {
    return key.indexOf("X_") === 0 || key.indexOf("FAN_OUT_") === 0 || key.indexOf("FAN_IN_") === 0 || key.indexOf("FAN_3_") === 0;
}
