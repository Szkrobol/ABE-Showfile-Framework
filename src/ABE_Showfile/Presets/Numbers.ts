import {
    ABEZone,
} from "../Core/Zones";

/*
 * Position presets are GLOBAL in the Preset pool.
 *
 * 1..22 are semantic position slots shared by the whole showfile.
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

/*
 * Gobo presets are zone-local.
 * The first gobo of a zone starts exactly at the beginning of that zone's
 * 1000-number block. The number of generated gobo presets is discovery-driven.
 */
export const PRESET_GOBO_START_OFFSET = 0;

/*
 * Beam presets stay inside the same zone-local 1000 block.
 * Fixed semantic slots are followed by a discovery-driven EFFECT area.
 */
export const PRESET_BEAM_ZOOM_NARROW = 100;
export const PRESET_BEAM_ZOOM_MID = 101;
export const PRESET_BEAM_ZOOM_WIDE = 102;
export const PRESET_BEAM_FROST_OPEN = 103;
export const PRESET_BEAM_FROST_FULL = 104;
export const PRESET_BEAM_PRISM_OFF = 105;
export const PRESET_BEAM_PRISM_ON = 106;
export const PRESET_BEAM_FOCUS_NEAR = 107;
export const PRESET_BEAM_FOCUS_MID = 108;
export const PRESET_BEAM_FOCUS_FAR = 109;
export const PRESET_BEAM_IRIS_OPEN = 110;
export const PRESET_BEAM_IRIS_MID = 111;
export const PRESET_BEAM_IRIS_CLOSED = 112;
export const PRESET_BEAM_SHUTTER_OPEN = 113;
export const PRESET_BEAM_SHUTTER_CLOSED = 114;
export const PRESET_BEAM_STROBE_OPEN = 115;
export const PRESET_BEAM_STROBE_FULL = 116;
export const PRESET_BEAM_EFFECT_START = 120;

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
