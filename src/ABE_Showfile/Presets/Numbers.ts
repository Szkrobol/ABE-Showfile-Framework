import {
    ABEZone,
} from "../Core/Zones";

/*
 * Position presets are GLOBAL in the Preset pool.
 *
 * 1..8 are semantic position slots shared by the whole showfile.
 * 500..502 are the three ABE reference presets used as fixture-type
 * calibration/source data.
 *
 * Zone-based numbering remains in place for other ABE object families.
 */

export const PRESET_POSITION_STRAIGHT_LOW = 1;
export const PRESET_POSITION_STRAIGHT_MID = 2;
export const PRESET_POSITION_STRAIGHT_UP = 3;
export const PRESET_POSITION_FAN_IN = 4;
export const PRESET_POSITION_FAN_OUT = 5;
export const PRESET_POSITION_CENTER = 6;
export const PRESET_POSITION_X = 7;
export const PRESET_POSITION_FAN_3 = 8;

export const PRESET_POSITION_REFERENCE_DOWN = 500;
export const PRESET_POSITION_REFERENCE_MID = 501;
export const PRESET_POSITION_REFERENCE_UP = 502;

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

/* Reserved scratch slots used only while a zone contributes to the global position presets. */
export const PRESET_POSITION_TEMP_START = 900;
export const PRESET_POSITION_TEMP_END = 903;

export function GetZonePresetNumber(
    zone: ABEZone,
    offset: number,
): number {
    return zone.start + offset;
}

export function GetGlobalPositionPresetNumber(offset: number): number {
    return offset;
}
