import {
    ABEZone,
} from "../Core/Zones";

/*
 * Position presets are GLOBAL in the Preset pool.
 *
 * 1..22 are semantic position slots shared by the whole showfile.
 *
 * 1..3 and 11 are the four calibration/source presets. They are NOT generated
 * by the position engine. The user stores them per Zone Master Group with
 * /Merge. This makes the real fixture Pan/Tilt values the source of truth.
 *
 * Zone-based numbering remains in place for other ABE object families.
 */

export const PRESET_POSITION_STRAIGHT_LOW = 1;
export const PRESET_POSITION_STRAIGHT_MID = 2;
export const PRESET_POSITION_STRAIGHT_UP = 3;
export const PRESET_POSITION_FAN_IN_LOW = 4;
export const PRESET_POSITION_FAN_IN_MID = 5;
export const PRESET_POSITION_FAN_IN_HIGH = 6;
export const PRESET_POSITION_FAN_OUT_LOW = 7;
export const PRESET_POSITION_FAN_OUT_MID = 8;
export const PRESET_POSITION_FAN_OUT_HIGH = 9;
export const PRESET_POSITION_CENTER_LOW = 10;
export const PRESET_POSITION_CENTER_MID = 11;
export const PRESET_POSITION_CENTER_HIGH = 12;
export const PRESET_POSITION_X_LOW = 13;
export const PRESET_POSITION_X_MID = 14;
export const PRESET_POSITION_X_HIGH = 15;
export const PRESET_POSITION_FAN_3_LOW = 16;
export const PRESET_POSITION_FAN_3_MID = 17;
export const PRESET_POSITION_FAN_3_HIGH = 18;
export const PRESET_POSITION_BACKLIGHT = 19;
export const PRESET_POSITION_BACKLIGHT_2 = 20;
export const PRESET_POSITION_SPECIAL_1 = 21;
export const PRESET_POSITION_SPECIAL_2 = 22;

/* Calibration/source slots. These are the real ABE position presets. */
export const PRESET_POSITION_CALIBRATION_LOW = PRESET_POSITION_STRAIGHT_LOW;
export const PRESET_POSITION_CALIBRATION_MID = PRESET_POSITION_STRAIGHT_MID;
export const PRESET_POSITION_CALIBRATION_HIGH = PRESET_POSITION_STRAIGHT_UP;
export const PRESET_POSITION_CALIBRATION_CENTER = PRESET_POSITION_CENTER_MID;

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

/* Gobo presets are zone-local and generated from fixture-defined channel sets. */
export const PRESET_GOBO_START_OFFSET = 100;

/* Reserved scratch slots used only while a zone contributes to global positions. */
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

export function GetGoboPresetStart(
    zone: ABEZone,
): number {
    return GetZonePresetNumber(zone, PRESET_GOBO_START_OFFSET);
}
