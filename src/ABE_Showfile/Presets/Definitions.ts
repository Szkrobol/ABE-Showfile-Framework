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
    PRESET_POSITION_SOLO_1,
    PRESET_POSITION_SOLO_2,
} from "./Numbers";


function CreatePositionDefinition(
    key: string,
    name: string,
    offset: number,
): ABEPresetDefinition {
    return {
        key,
        name,
        category: "POSITION",
        offset,
        enabled: true,
    };
}


export function GetPositionDefinitions(
    fixture: ABEFixture,
): ABEPresetDefinition[] {

    if (!fixture.capabilities.pan || !fixture.capabilities.tilt) {
        return [];
    }

    return [
        CreatePositionDefinition("DOWN", "DOWN", PRESET_POSITION_DOWN),
        CreatePositionDefinition("MID", "MID", PRESET_POSITION_MID),
        CreatePositionDefinition("UP", "UP", PRESET_POSITION_UP),
        CreatePositionDefinition("FAN_IN", "FAN IN", PRESET_POSITION_FAN_IN),
        CreatePositionDefinition("FAN_OUT", "FAN OUT", PRESET_POSITION_FAN_OUT),
        CreatePositionDefinition("CENTER", "CENTER", PRESET_POSITION_CENTER),
        CreatePositionDefinition("X", "X", PRESET_POSITION_X),
        CreatePositionDefinition("FAN_3", "3 FAN", PRESET_POSITION_FAN_3),
        CreatePositionDefinition("SOLO_1", "SOLO 1", PRESET_POSITION_SOLO_1),
        CreatePositionDefinition("SOLO_2", "SOLO 2", PRESET_POSITION_SOLO_2),
    ];
}
