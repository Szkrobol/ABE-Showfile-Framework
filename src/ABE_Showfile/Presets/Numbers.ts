import {
    ABEZone,
} from "../Core/Zones";


/*
 * Presets use the same zone-based numbering principle as every
 * other ABE object pool: one independent 1000-number block per zone.
 *
 * Offsets are semantic slots inside the PRESET pool only.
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

export const PRESET_DIMMER_0 = 10;
export const PRESET_DIMMER_10 = 11;
export const PRESET_DIMMER_20 = 12;
export const PRESET_DIMMER_30 = 13;
export const PRESET_DIMMER_40 = 14;
export const PRESET_DIMMER_50 = 15;
export const PRESET_DIMMER_60 = 16;
export const PRESET_DIMMER_70 = 17;
export const PRESET_DIMMER_80 = 18;
export const PRESET_DIMMER_90 = 19;
export const PRESET_DIMMER_100 = 20;

/* Reserved scratch slots used only while the native Position Macro runs. */
export const PRESET_POSITION_TEMP_START = 900;
export const PRESET_POSITION_TEMP_END = 903;


export function GetZonePresetNumber(
    zone: ABEZone,
    offset: number,
): number {
    return zone.start + offset;
}
