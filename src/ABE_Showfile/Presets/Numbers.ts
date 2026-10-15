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

/*
 * Dimmer presets are GLOBAL and UNIVERSAL, like Position: Preset 1.1 .. 1.11 at the
 * beginning of the pool, OFF (0%) .. FULL (100%) in 10% steps, merged from every zone.
 */
export const PRESET_DIMMER_GLOBAL_OFF = 1;
export const PRESET_DIMMER_GLOBAL_10 = 2;
export const PRESET_DIMMER_GLOBAL_20 = 3;
export const PRESET_DIMMER_GLOBAL_30 = 4;
export const PRESET_DIMMER_GLOBAL_40 = 5;
export const PRESET_DIMMER_GLOBAL_50 = 6;
export const PRESET_DIMMER_GLOBAL_60 = 7;
export const PRESET_DIMMER_GLOBAL_70 = 8;
export const PRESET_DIMMER_GLOBAL_80 = 9;
export const PRESET_DIMMER_GLOBAL_90 = 10;
export const PRESET_DIMMER_GLOBAL_FULL = 11;

/*
 * Color presets are GLOBAL and merged from every compatible zone into the SAME Preset 4.x
 * objects (no zone-local Color numbers). Ported from origin/main (Color subsystem).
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
 * Color Appearance objects: one per colour, number = base + preset number (101..118). The built-in
 * appearances occupy 1..15 (Macro, Plugin, Group, ...), so origin/main's 1..18 would have overwritten them.
 */
export const APPEARANCE_COLOR_BASE = 100;

/* Gobo presets start at the beginning of the zone block. */
export const PRESET_GOBO_START_OFFSET = 0;

/* Dynamic Beam presets start at the beginning of the zone block. */
export const PRESET_BEAM_EFFECT_START = 0;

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

export function GetGlobalDimmerPresetNumber(offset: number): number {
    return offset;
}

export function GetGoboPresetStart(
    zone: ABEZone,
): number {
    return GetZonePresetNumber(zone, PRESET_GOBO_START_OFFSET);
}
