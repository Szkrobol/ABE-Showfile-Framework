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
    PRESET_POSITION_FAN_IN,
    PRESET_POSITION_FAN_OUT,
    PRESET_POSITION_CENTER,
    PRESET_POSITION_X,
    PRESET_POSITION_FAN_3,
} from "./Numbers";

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
        CreatePositionDefinition("DOWN", "STRAIGHT LOW", PRESET_POSITION_STRAIGHT_LOW),
        CreatePositionDefinition("MID", "STRAIGHT MID", PRESET_POSITION_STRAIGHT_MID),
        CreatePositionDefinition("UP", "STRAIGHT UP", PRESET_POSITION_STRAIGHT_UP),
        CreatePositionDefinition("FAN_IN", "FAN IN", PRESET_POSITION_FAN_IN),
        CreatePositionDefinition("FAN_OUT", "FAN OUT", PRESET_POSITION_FAN_OUT),
        CreatePositionDefinition("CENTER", "CENTER", PRESET_POSITION_CENTER),
        CreatePositionDefinition("X", "X", PRESET_POSITION_X),
        CreatePositionDefinition("FAN_3", "3 FAN", PRESET_POSITION_FAN_3),
    ];
}
