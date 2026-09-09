import {
    ABEZone,
} from "../Core/Zones";


/*
 * Presets use the same zone-based numbering principle as every
 * other ABE object pool: one independent 1000-number block per zone.
 *
 * The offsets below are semantic slots inside the PRESET pool only.
 * They never affect Group, Macro, MAtricks or other pool numbering.
 */

export const PRESET_POSITION_DOWN = 0;
export const PRESET_POSITION_MID = 1;
export const PRESET_POSITION_UP = 2;
export const PRESET_POSITION_FAN_IN = 3;
export const PRESET_POSITION_FAN_OUT = 4;
export const PRESET_POSITION_CENTER = 5;
export const PRESET_POSITION_X = 6;
export const PRESET_POSITION_FAN_3 = 7;
export const PRESET_POSITION_SOLO_1 = 8;
export const PRESET_POSITION_SOLO_2 = 9;


export function GetZonePresetNumber(
    zone: ABEZone,
    offset: number,
): number {
    return zone.start + offset;
}
