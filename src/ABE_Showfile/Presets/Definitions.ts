import {
    ABEFixture,
} from "../Fixtures/Types";
import {
    ABEPresetDefinition,
} from "./Types";
import {
    PRESET_POSITION_STRAIGHT_LOW,
    PRESET_POSITION_STRAIGHT_MID,
    PRESET_POSITION_STRAIGHT_UP,
    PRESET_POSITION_FAN_IN_LOW,
    PRESET_POSITION_FAN_IN_MID,
    PRESET_POSITION_FAN_IN_HIGH,
    PRESET_POSITION_FAN_OUT_LOW,
    PRESET_POSITION_FAN_OUT_MID,
    PRESET_POSITION_FAN_OUT_HIGH,
    PRESET_POSITION_CENTER_LOW,
    PRESET_POSITION_CENTER_MID,
    PRESET_POSITION_CENTER_HIGH,
    PRESET_POSITION_X_LOW,
    PRESET_POSITION_X_MID,
    PRESET_POSITION_X_HIGH,
    PRESET_POSITION_FAN_3_LOW,
    PRESET_POSITION_FAN_3_MID,
    PRESET_POSITION_FAN_3_HIGH,
    PRESET_POSITION_BACKLIGHT,
    PRESET_POSITION_BACKLIGHT_2,
    PRESET_POSITION_SPECIAL_1,
    PRESET_POSITION_SPECIAL_2,
} from "./Numbers";
import { GetActivePalette } from "./Palette";

export interface ABEColorDefinition extends ABEPresetDefinition {
    category: "COLOR";
    swatch: string;
    gel: string;
}

function CreateColorDefinition(key: string, name: string, swatch: string, gel: string, offset: number): ABEColorDefinition {
    return { key, name, category: "COLOR", offset, enabled: true, swatch, gel };
}

/*
 * Color presets are GLOBAL semantic presets, just like Position presets. `offset` is the absolute
 * preset number in pool 4 (= the position in the palette, 1..N). The colour is expressed as a gel from the MA3 gel library
 * (`At Gel "<swatch>"."<gel>"`), so MA3 converts it per fixture type (RGB / CMY / wheel).
 * The colours come from the show's palette (Presets/Palette.ts; default = the 18 original colours, up to 36 are possible).
 */
export function GetColorDefinitions(): ABEColorDefinition[] {
    const palette = GetActivePalette();
    const result: ABEColorDefinition[] = [];
    for (let i = 0; i < palette.length; i++) {
        result.push(CreateColorDefinition(MakeColorKey(palette[i].name), palette[i].name, palette[i].swatch, palette[i].gel, i + 1));
    }
    return result;
}

/* "Lime Green" -> "LIME_GREEN" (a step key; letters and digits stay, anything else becomes '_'). */
function MakeColorKey(name: string): string {
    const upper = name.toUpperCase();
    let key = "";
    for (let i = 0; i < upper.length; i++) {
        const c = upper.charAt(i);
        const isAlnum = (c >= "A" && c <= "Z") || (c >= "0" && c <= "9");
        key += isAlnum ? c : "_";
    }
    return key;
}

function CreatePositionDefinition(key: string, name: string, offset: number): ABEPresetDefinition {
    return { key, name, category: "POSITION", offset, enabled: true };
}

/*
 * Positions are semantic/global presets. The fixture argument remains in the
 * API for compatibility with the existing preset manager, but the definitions
 * themselves are no longer tied to a Zone.
 */
export function GetPositionDefinitions(fixture: ABEFixture): ABEPresetDefinition[] {
    void fixture;

    return [
        CreatePositionDefinition("STRAIGHT_LOW", "STRAIGHT LOW", PRESET_POSITION_STRAIGHT_LOW),
        CreatePositionDefinition("STRAIGHT_MID", "STRAIGHT MID", PRESET_POSITION_STRAIGHT_MID),
        CreatePositionDefinition("STRAIGHT_HIGH", "STRAIGHT HIGH", PRESET_POSITION_STRAIGHT_UP),
        CreatePositionDefinition("FAN_IN_LOW", "FAN IN LOW", PRESET_POSITION_FAN_IN_LOW),
        CreatePositionDefinition("FAN_IN_MID", "FAN IN MID", PRESET_POSITION_FAN_IN_MID),
        CreatePositionDefinition("FAN_IN_HIGH", "FAN IN HIGH", PRESET_POSITION_FAN_IN_HIGH),
        CreatePositionDefinition("FAN_OUT_LOW", "FAN OUT LOW", PRESET_POSITION_FAN_OUT_LOW),
        CreatePositionDefinition("FAN_OUT_MID", "FAN OUT MID", PRESET_POSITION_FAN_OUT_MID),
        CreatePositionDefinition("FAN_OUT_HIGH", "FAN OUT HIGH", PRESET_POSITION_FAN_OUT_HIGH),
        CreatePositionDefinition("CENTER_LOW", "CENTER LOW", PRESET_POSITION_CENTER_LOW),
        CreatePositionDefinition("CENTER_MID", "CENTER MID", PRESET_POSITION_CENTER_MID),
        CreatePositionDefinition("CENTER_HIGH", "CENTER HIGH", PRESET_POSITION_CENTER_HIGH),
        CreatePositionDefinition("X_LOW", "X LOW", PRESET_POSITION_X_LOW),
        CreatePositionDefinition("X_MID", "X MID", PRESET_POSITION_X_MID),
        CreatePositionDefinition("X_HIGH", "X HIGH", PRESET_POSITION_X_HIGH),
        CreatePositionDefinition("FAN_3_LOW", "3 FAN LOW", PRESET_POSITION_FAN_3_LOW),
        CreatePositionDefinition("FAN_3_MID", "3 FAN MID", PRESET_POSITION_FAN_3_MID),
        CreatePositionDefinition("FAN_3_HIGH", "3 FAN HIGH", PRESET_POSITION_FAN_3_HIGH),
        CreatePositionDefinition("BACKLIGHT", "BACKLIGHT", PRESET_POSITION_BACKLIGHT),
        CreatePositionDefinition("BACKLIGHT_2", "BACKLIGHT 2", PRESET_POSITION_BACKLIGHT_2),
        CreatePositionDefinition("SPECIAL_1", "SPECIAL 1", PRESET_POSITION_SPECIAL_1),
        CreatePositionDefinition("SPECIAL_2", "SPECIAL 2", PRESET_POSITION_SPECIAL_2),
    ];
}
