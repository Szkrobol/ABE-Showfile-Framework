import {
    ABEZone,
} from "../Core/Zones";

/*
 * Position presets are GLOBAL in the Preset pool.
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

/*
 * Global semantic Color presets.
 *
 * Unlike zone-local Beam/Gobo presets, Color is merged into the same
 * Preset 4.x object for every compatible Zone.
 */
export const PRESET_COLOR_WHITE = 1;
export const PRESET_COLOR_SCARLET = 2;
export const PRESET_COLOR_RED = 3;
export const PRESET_COLOR_SURPRISE_PEACH = 4;
export const PRESET_COLOR_ORANGE = 5;
export const PRESET_COLOR_LIGHT_AMBER = 6;
export const PRESET_COLOR_YELLOW = 7;
export const PRESET_COLOR_LIME_GREEN = 8;
export const PRESET_COLOR_GREEN = 9;
export const PRESET_COLOR_SOFT_GREEN = 10;
export const PRESET_COLOR_SUMMER_BLUE = 11;
export const PRESET_COLOR_BLUE = 12;
export const PRESET_COLOR_PALE_VIOLET = 13;
export const PRESET_COLOR_VIOLET = 14;
export const PRESET_COLOR_ROSE_PINK = 15;
export const PRESET_COLOR_PINK = 16;
export const PRESET_COLOR_ZIRCON_WARM_AMBER_2 = 17;
export const PRESET_COLOR_ZIRCON_COOL_BLUE_6 = 18;

/*
 * Global semantic Appearance numbers for the base Color palette.
 * These are intentionally not zone-local because the Color presets are global.
 */
export const APPEARANCE_COLOR_WHITE = 1;
export const APPEARANCE_COLOR_SCARLET = 2;
export const APPEARANCE_COLOR_RED = 3;
export const APPEARANCE_COLOR_SURPRISE_PEACH = 4;
export const APPEARANCE_COLOR_ORANGE = 5;
export const APPEARANCE_COLOR_LIGHT_AMBER = 6;
export const APPEARANCE_COLOR_YELLOW = 7;
export const APPEARANCE_COLOR_LIME_GREEN = 8;
export const APPEARANCE_COLOR_GREEN = 9;
export const APPEARANCE_COLOR_SOFT_GREEN = 10;
export const APPEARANCE_COLOR_SUMMER_BLUE = 11;
export const APPEARANCE_COLOR_BLUE = 12;
export const APPEARANCE_COLOR_PALE_VIOLET = 13;
export const APPEARANCE_COLOR_VIOLET = 14;
export const APPEARANCE_COLOR_ROSE_PINK = 15;
export const APPEARANCE_COLOR_PINK = 16;
export const APPEARANCE_COLOR_ZIRCON_WARM_AMBER_2 = 17;
export const APPEARANCE_COLOR_ZIRCON_COOL_BLUE_6 = 18;

export const PRESET_GOBO_START_OFFSET = 0;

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
export const PRESET_BEAM_EFFECT_START = 0;

export const PRESET_POSITION_TEMP_START = 900;
export const PRESET_POSITION_TEMP_END = 903;

export function GetZonePresetNumber(zone: ABEZone, offset: number): number {
    return zone.start + offset;
}

export function GetGlobalPositionPresetNumber(offset: number): number {
    return offset;
}

export function GetGoboPresetStart(zone: ABEZone): number {
    return GetZonePresetNumber(zone, PRESET_GOBO_START_OFFSET);
}
