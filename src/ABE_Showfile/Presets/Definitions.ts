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
    PRESET_POSITION_CENTER,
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
        CreatePositionDefinition("CENTER", "CENTER", PRESET_POSITION_CENTER),
    ];
}
