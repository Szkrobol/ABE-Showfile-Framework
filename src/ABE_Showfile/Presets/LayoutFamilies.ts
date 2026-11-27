/*
 * Zone x layout matrix (ABE-T21): which zones appear in which generated layout. Pure logic, no MA3 calls (the reader is injected).
 * A missing setting means ENABLED, so nothing has to be migrated. Disabling only removes the zone from the layout plan; presets,
 * sequences and macros are not touched.
 */

export type ABEFamily = "DIMFX" | "COL" | "COLFX" | "POS" | "POSFX" | "OPT";

export interface ABEFamilyInfo {
    code: ABEFamily;
    label: string;
    /* false = the layout of this family is not generated yet; the setting is stored but has no effect */
    implemented: boolean;
}

export const FAMILIES: ABEFamilyInfo[] = [
    { code: "DIMFX", label: "DIM FX", implemented: true },
    { code: "COL", label: "COL", implemented: true },
    { code: "COLFX", label: "COL FX", implemented: true },
    { code: "POS", label: "POS", implemented: true },
    { code: "POSFX", label: "POS FX", implemented: true },
    { code: "OPT", label: "BEAM/OPT", implemented: true },
];

export const FAMILY_VAR_PREFIX = "ABE_Fam_";

export function FamilyVarName(zoneId: number, family: ABEFamily): string {
    const id = zoneId < 10 ? "0" + String(zoneId) : String(zoneId);
    return FAMILY_VAR_PREFIX + "Z" + id + "_" + family;
}

/* reads the stored value of a variable name (null / "" when not set) */
export type ABEFamilyReader = (varName: string) => string | null;

export function IsFamilyEnabled(zoneId: number, family: ABEFamily, read: ABEFamilyReader): boolean {
    const value = read(FamilyVarName(zoneId, family));
    return value !== "0";
}

export function FilterZonesByFamily<T extends { id: number }>(zones: T[], family: ABEFamily, read: ABEFamilyReader): T[] {
    const result: T[] = [];
    for (const zone of zones) {
        if (IsFamilyEnabled(zone.id, family, read)) result.push(zone);
    }
    return result;
}

/* the global FX colour row is shown when at least one zone has COL FX on */
export function AnyFamilyEnabled<T extends { id: number }>(zones: T[], family: ABEFamily, read: ABEFamilyReader): boolean {
    return FilterZonesByFamily(zones, family, read).length > 0;
}
