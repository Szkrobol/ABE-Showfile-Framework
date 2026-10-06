import { ABEZone } from "../Core/Zones";

/*
 * Color lives in Feature Group 4 / Preset pool.
 * The offsets are local to a Zone's 1000-number block.
 *
 * Presets and appearances use the same zone block, but are different
 * MA3 object pools, so the same semantic offset can be reused there.
 */
export const COLOR_PRESET_START_OFFSET = 200;
export const COLOR_APPEARANCE_START_OFFSET = 200;

/*
 * Macro pool is separate from the Preset pool. Keep the color-generation
 * macro inside the same Zone 1000 block.
 */
export const COLOR_MACRO_OFFSET = 50;

export function GetColorPresetNumber(zone: ABEZone, colorOffset: number): number {
    return zone.start + colorOffset;
}

export function GetColorAppearanceNumber(zone: ABEZone, colorOffset: number): number {
    return zone.start + COLOR_APPEARANCE_START_OFFSET + colorOffset;
}

export function GetColorMacroNumber(zone: ABEZone): number {
    return zone.start + COLOR_MACRO_OFFSET;
}
