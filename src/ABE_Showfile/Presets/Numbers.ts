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

/*
 * Manual Pan range references (operator-owned like the calibration presets; ABE never writes them). The fan
 * presets (FAN IN/OUT, 3 FAN) are built between the Pan stored in these two. The range depends on rig layout and
 * stage, so it is the operator's decision per show, not a value in the code.
 */
export const PRESET_POSITION_PAN_MAX_REF = 23;
export const PRESET_POSITION_PAN_MIN_REF = 24;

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
 * objects (no zone-local Color numbers). Preset 4.n = colour n of the palette (Presets/Palette.ts, 1..36 colours;
 * the default palette is the original 18: 1 White, 2 Scarlet, 3 Red ... 12 Blue ... 18 Zircon Cool Blue 6).
 */
export const PRESET_COLOR_WHITE = 1;
export const PRESET_COLOR_BLUE = 12;

/*
 * Color Appearance objects: one per colour, number = base + preset number (101..118). The built-in
 * appearances occupy 1..15 (Macro, Plugin, Group, ...), so origin/main's 1..18 would have overwritten them.
 */
export const APPEARANCE_COLOR_BASE = 100;

/*
 * Appearances of the colour BUTTONS (number = base + preset number), the old TSZ Color Picker look: a coloured image, the
 * colour being the tint (ImageR/G/B). The images are the operator's own (Images pool, see Presets/ColorImages.ts):
 *   200 + n  circle                 button not selected (sequence appearance)
 *   300 + n  circle with a star     selected colour (cue appearance)
 *   400 + n  circle "FX"            selected FX colour
 *   500 + n  arrow                  "all zones" button
 * The bars 101..118 above stay on the presets themselves. The factor dims the tint of the not-selected circle (1 = same
 * colour as the selected one, the star is then the only difference).
 */
export const APPEARANCE_COLOR_INACTIVE_BASE = 200;
export const APPEARANCE_COLOR_SELECTED_BASE = 300;
export const APPEARANCE_COLOR_FX_BASE = 400;
export const APPEARANCE_COLOR_ALL_BASE = 500;
export const APPEARANCE_COLOR_INACTIVE_FACTOR = 1;

/* Images pool (3): ABE's images sit at 3.901..3.904, clear of whatever the operator imports. */
export const COLOR_IMAGE_BASE = 900;

/*
 * Color picker (Presets/ColorPicker.ts): every zone gets its own Color presets that a click on a colour re-targets (copies
 * the global colour into them). The Color pool has only 1000 slots (1..18 are the global colours), so a zone's presets are
 * 4.<zone id * 100 + slot>, valid for zone ids 1..9. Slots 3 and 4 are reserved for bump and flash.
 */
export const COLOR_PICKER_SLOT_COLOR = 1;
export const COLOR_PICKER_SLOT_FX = 2;
export const COLOR_PICKER_SLOT_BUMP = 3;
export const COLOR_PICKER_SLOT_FLASH = 4;
export const COLOR_PICKER_MAX_ZONE_ID = 9;
export const COLOR_PICKER_DEFAULT_COLOR = PRESET_COLOR_WHITE;
export const COLOR_PICKER_DEFAULT_FX_COLOR = PRESET_COLOR_BLUE;

/*
 * Colour buttons (the design of the old TSZ Color Picker):
 *   - per zone and colour a SEQUENCE zone.start + 400 + colour: a standard recipe (GRID group + the global colour), cue
 *     command = copy the colour into the zone's presets; PreferCueAppearance with the dimmed appearance on the sequence
 *     and the full one on the cue, so the button shows whether it is on (the next colour overrides it and turns it off);
 *   - all zones at once: MACRO 50 + colour = `Go Sequence` of every zone's sequence of that colour;
 *   - the FX colour is global: MACRO 70 + colour copies the colour into every zone's FX preset and swaps the appearances
 *     of the FX macros itself (the macros pool has 1 and 1000..7000 taken by the position builds).
 * Macros 100 * z + colour and 100 * z + 20 + colour were the first version (removed on the next build).
 */
export const COLOR_PICKER_LAYOUT_NUMBER = 10;
export const COLOR_PICKER_LAYOUT_NAME = "COLOR PICKER";
export const COLOR_PICKER_SEQUENCE_OFFSET = 400;
export const COLOR_PICKER_FADE_SECONDS = 1;
export const COLOR_PICKER_MACRO_ALL_COLOR = 50;
export const COLOR_PICKER_MACRO_ALL_FX = 70;
export const COLOR_PICKER_MACRO_ALL_COLOR_HIGH = 150;
export const COLOR_PICKER_MACRO_ALL_COLOR_LOW_MAX = 20;
export const COLOR_PICKER_MACRO_FX_OFFSET = 20;

/*
 * A macro number depends only on the slot and the colour, never on the palette size (a number that moved with the size
 * deleted the macro and its layout tile). ALL colours 1..20 sit at 50 + n (51..70), the colours above 20 at 150 + n
 * (171..186); the global FX macros are always 70 + n (71..106).
 */
export function GetColorPickerAllColorMacroNumber(colorOffset: number): number {
    return colorOffset <= COLOR_PICKER_MACRO_ALL_COLOR_LOW_MAX
        ? COLOR_PICKER_MACRO_ALL_COLOR + colorOffset
        : COLOR_PICKER_MACRO_ALL_COLOR_HIGH + colorOffset;
}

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
