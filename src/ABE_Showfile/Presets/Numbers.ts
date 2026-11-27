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

/*
 * Further layouts (T22..): 11 DIM FX, 12 COL FX, 13 POS, 14 POS FX, 15 BEAM/OPT (10 = COLOR PICKER). Row layout of the FX
 * layouts: label, BULB (zone dimmer FULL), the shapes, STOP (Off of the zone's effect sequences). Their macros sit at
 * 300 + zoneId * 10 + kind (1 bulb, 2 stop dimmer effects, 3 stop colour effects); 301 / 302 stop every zone of that family.
 */
export const LAYOUT_DIM_FX_NUMBER = 11;
export const LAYOUT_DIM_FX_NAME = "DIM FX";
export const LAYOUT_COL_FX_NUMBER = 12;
export const LAYOUT_COL_FX_NAME = "COL FX";
export const LAYOUT_POS_NUMBER = 13;
export const LAYOUT_POS_NAME = "POS";
/* POS sequences: zone.start + 500 + slot (1..10, Presets/PosLayout.ts); free next to 190 / 200+ / 300+ / 400+ */
export const POS_SEQUENCE_OFFSET = 500;
export const FX_MACRO_BASE = 300;
/* FX EDIT: ONE macro per layout (command-line trick -> plugin window). Numbers clear of the per-effect EDIT macros of the first try. */
export const FX_EDIT_MACRO_DIM = 3390;
export const FX_EDIT_MACRO_COL = 3590;
/* first try (removed from the layouts on the next build): base + zoneId * 10 + slot */
export const FX_EDIT_LEGACY_BASE_DIM = 3400;
export const FX_EDIT_LEGACY_BASE_COL = 3600;
export const FX_MACRO_KIND_BULB = 1;
export const FX_MACRO_KIND_STOP_DIM = 2;
export const FX_MACRO_KIND_STOP_COL = 3;
export const FX_MACRO_STOP_ALL_DIM = 301;
export const FX_MACRO_STOP_ALL_COL = 302;

export function GetFxMacroNumber(zoneId: number, kind: number): number {
    return FX_MACRO_BASE + zoneId * 10 + kind;
}

/*
 * Icons of the FX layouts (Presets/FxIcons.ts): library images imported into the Images pool at 3.920+, one tinted appearance
 * per icon for "off" (600+) and "on" (650+). The images are the operator's own tsz_*.png masks.
 */
/* Speed masters (Master 3.<n>), one per effect family; each effect sequence of the family is assigned to it. */
export const SPEED_MASTER_DIM = 1;
export const SPEED_MASTER_COL = 2;
export const SPEED_MASTER_DIM_NAME = "DIM FX";
export const SPEED_MASTER_COL_NAME = "COL FX";

export const FX_IMAGE_BASE = 920;
export const FX_APPEARANCE_OFF_BASE = 600;
export const FX_APPEARANCE_ON_BASE = 650;

/* Layout 13 POS icons (FxIcons.ts): image per kind at 3.941..3.950; appearances 700+ clear of FX (600..664) and colour (100..536): off look = 700 + slot, cue look = 720 + (slot - 1) * 3 + height (1..3). */
export const POS_IMAGE_BASE = 940;
export const POS_APPEARANCE_OFF_BASE = 700;
export const POS_APPEARANCE_CUE_BASE = 720;

/*
 * Layout 15 BEAM/OPT (T24, Presets/BeamLayout*.ts): one single-cue sequence per zone and optics preset, zone.start + 600 + slot
 * (slot 1..99; free next to 190 / 200+ / 300+ / 400+ / 500+). Icons: images 3.961+ (clear of FX 921-934 and POS 941-950),
 * appearances off 800 + n / on 850 + n (clear of colour 101-536, FX 601-664 and POS 701-738).
 */
export const LAYOUT_OPT_NUMBER = 15;
export const LAYOUT_OPT_NAME = "BEAM OPT";
export const OPT_SEQUENCE_OFFSET = 600;
export const OPT_MAX_SLOTS = 99;
export const OPT_IMAGE_BASE = 960;
export const OPT_APPEARANCE_OFF_BASE = 800;
export const OPT_APPEARANCE_ON_BASE = 850;

/*
 * Layout 14 POS FX = MOVE FX (T25): Pan/Tilt effects as phaser recipes on the zone's GRID group (Presets/MoveFx.ts).
 * Sequences zone.start + 700 + slot (1..9): free next to 190 / 200+ / 300+ / 400+ / 500+ / 600+ (BEAM/OPT); was +600 until T27c; macros 300 + zoneId * 10 + 4 (stop), 303 (stop all);
 * Master 3.3 = speed of the family.
 */
export const LAYOUT_MOVE_FX_NUMBER = 14;
export const LAYOUT_MOVE_FX_NAME = "POS FX";
export const MOVE_FX_SEQUENCE_OFFSET = 700;
export const FX_MACRO_KIND_STOP_MOVE = 4;
export const FX_MACRO_STOP_ALL_MOVE = 303;
export const SPEED_MASTER_MOVE = 3;
export const SPEED_MASTER_MOVE_NAME = "MOVE FX";

/*
 * ABE-T26c ALL-RIG effects (Presets/RigFx.ts): layout 16 "RIG FX", sequences 9001..9099 (clear of zone.start + offsets, zones 0..7000 + 999),
 * macro 8001 = STOP RIG (clear of 1000..7000 position macros, 300.., 3390.., 5000-6999). Speed = Master 3.3 (the MOVE FX master).
 */
export const RIG_FX_LAYOUT_NUMBER = 16;
export const RIG_FX_LAYOUT_NAME = "RIG FX";
export const RIG_FX_SEQUENCE_BASE = 9000;
export const RIG_FX_MACRO_STOP = 8001;

/*
 * ABE-T26b PRESELECT: mirror layouts 110..115 (= source layout + 100) with macro tiles that only store a pick (no output), and the control
 * layout 116. Macros 5000 + (source layout - 10) * 300 + tile (the control macros 6900+); appearances 980 (off, dark red) / 981 (picked, red).
 * Numbering check: docs/NUMBERING_CHECK.md.
 */
export const PRESEL_LAYOUT_OFFSET = 100;
export const PRESEL_LAYOUT_CONTROL = 116;
export const PRESEL_FIRST_SOURCE_LAYOUT = 10;
export const PRESEL_LAST_SOURCE_LAYOUT = 15;
export const PRESEL_MACRO_BASE = 5000;
export const PRESEL_MACRO_PER_LAYOUT = 300;
export const PRESEL_MACRO_CONTROL_BASE = 6900;
export const PRESEL_APPEARANCE_OFF = 980;
export const PRESEL_APPEARANCE_ON = 981;
