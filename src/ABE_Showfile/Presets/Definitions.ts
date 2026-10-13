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
    PRESET_COLOR_WHITE,
    PRESET_COLOR_SCARLET,
    PRESET_COLOR_RED,
    PRESET_COLOR_SURPRISE_PEACH,
    PRESET_COLOR_ORANGE,
    PRESET_COLOR_LIGHT_AMBER,
    PRESET_COLOR_YELLOW,
    PRESET_COLOR_LIME_GREEN,
    PRESET_COLOR_GREEN,
    PRESET_COLOR_SOFT_GREEN,
    PRESET_COLOR_SUMMER_BLUE,
    PRESET_COLOR_BLUE,
    PRESET_COLOR_PALE_VIOLET,
    PRESET_COLOR_VIOLET,
    PRESET_COLOR_ROSE_PINK,
    PRESET_COLOR_PINK,
    PRESET_COLOR_ZIRCON_WARM_AMBER_2,
    PRESET_COLOR_ZIRCON_COOL_BLUE_6,
} from "./Numbers";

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
 * preset number in pool 4. The colour is expressed as a gel from the MA3 gel library
 * (`At Gel "<swatch>"."<gel>"`), so MA3 converts it per fixture type (RGB / CMY / wheel).
 * Ported from origin/main (Presets/Definitions.ts).
 */
export function GetColorDefinitions(): ABEColorDefinition[] {
    return [
        CreateColorDefinition("WHITE", "White", "MA", "White", PRESET_COLOR_WHITE),
        CreateColorDefinition("SCARLET", "Scarlet", "Lee", "Scarlet", PRESET_COLOR_SCARLET),
        CreateColorDefinition("RED", "Red", "MA", "Red", PRESET_COLOR_RED),
        CreateColorDefinition("SURPRISE_PEACH", "Surprise Peach", "Lee", "Surprise Peach", PRESET_COLOR_SURPRISE_PEACH),
        CreateColorDefinition("ORANGE", "Orange", "MA", "Orange", PRESET_COLOR_ORANGE),
        CreateColorDefinition("LIGHT_AMBER", "Light Amber", "Lee", "Light Amber", PRESET_COLOR_LIGHT_AMBER),
        CreateColorDefinition("YELLOW", "Yellow", "MA", "Yellow", PRESET_COLOR_YELLOW),
        CreateColorDefinition("LIME_GREEN", "Lime Green", "Lee", "Lime Green", PRESET_COLOR_LIME_GREEN),
        CreateColorDefinition("GREEN", "Green", "MA", "Green", PRESET_COLOR_GREEN),
        CreateColorDefinition("SOFT_GREEN", "Soft Green", "Lee", "Soft Green", PRESET_COLOR_SOFT_GREEN),
        CreateColorDefinition("SUMMER_BLUE", "Summer Blue", "Lee", "Summer Blue", PRESET_COLOR_SUMMER_BLUE),
        CreateColorDefinition("BLUE", "Blue", "MA", "Blue", PRESET_COLOR_BLUE),
        CreateColorDefinition("PALE_VIOLET", "Pale Violet", "Lee", "Pale Violet", PRESET_COLOR_PALE_VIOLET),
        CreateColorDefinition("VIOLET", "Violet", "MA", "Violet", PRESET_COLOR_VIOLET),
        CreateColorDefinition("ROSE_PINK", "Rose Pink", "Lee", "Rose Pink", PRESET_COLOR_ROSE_PINK),
        CreateColorDefinition("PINK", "Pink", "MA", "Pink", PRESET_COLOR_PINK),
        CreateColorDefinition("ZIRCON_WARM_AMBER_2", "Zircon Warm Amber 2", "Lee", "Zircon Warm Amber 2", PRESET_COLOR_ZIRCON_WARM_AMBER_2),
        CreateColorDefinition("ZIRCON_COOL_BLUE_6", "Zircon Cool Blue 6", "Lee", "Zircon Cool Blue 6", PRESET_COLOR_ZIRCON_COOL_BLUE_6),
    ];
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
