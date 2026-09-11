import {
    ABEFixture,
} from "../Fixtures/Types";
import {
    ABEPresetDefinition,
} from "./Types";
import {
    PRESET_POSITION_DOWN,
    PRESET_POSITION_MID,
    PRESET_POSITION_UP,
    PRESET_POSITION_FAN_IN,
    PRESET_POSITION_FAN_OUT,
    PRESET_POSITION_CENTER,
    PRESET_POSITION_X,
    PRESET_POSITION_FAN_3,
} from "./Numbers";

function CreatePositionDefinition(key: string, name: string, offset: number, enabled: boolean = true): ABEPresetDefinition {
    return { key, name, category: "POSITION", offset, enabled };
}

export function GetPositionDefinitions(fixture: ABEFixture): ABEPresetDefinition[] {
    if (!fixture.capabilities.pan || !fixture.capabilities.tilt) return [];

    return [
        CreatePositionDefinition("DOWN", "DOWN", PRESET_POSITION_DOWN),
        CreatePositionDefinition("MID", "MID", PRESET_POSITION_MID),
        CreatePositionDefinition("UP", "UP", PRESET_POSITION_UP),
        CreatePositionDefinition("FAN_IN", "FAN IN", PRESET_POSITION_FAN_IN),
        CreatePositionDefinition("FAN_OUT", "FAN OUT", PRESET_POSITION_FAN_OUT),
        CreatePositionDefinition("CENTER", "CENTER", PRESET_POSITION_CENTER, false),
        CreatePositionDefinition("X", "X", PRESET_POSITION_X, false),
        CreatePositionDefinition("FAN_3", "3 FAN", PRESET_POSITION_FAN_3, false),
    ];
}
