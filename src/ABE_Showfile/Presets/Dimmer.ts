import {
    ABEFixture,
} from "../Fixtures/Types";
import {
    ABEDimmerCaptureStep,
    ABEDimmerPresetDefinition,
} from "./Types";
import {
    PRESET_DIMMER_0,
    PRESET_DIMMER_10,
    PRESET_DIMMER_20,
    PRESET_DIMMER_30,
    PRESET_DIMMER_40,
    PRESET_DIMMER_50,
    PRESET_DIMMER_60,
    PRESET_DIMMER_70,
    PRESET_DIMMER_80,
    PRESET_DIMMER_90,
    PRESET_DIMMER_100,
    GetZonePresetNumber,
} from "./Numbers";


function CreateDefinition(
    key: string,
    name: string,
    level: number,
    offset: number,
): ABEDimmerPresetDefinition {
    return {
        key,
        name,
        category: "DIMMER",
        offset,
        enabled: true,
        level,
    };
}


export function GetDimmerDefinitions(): ABEDimmerPresetDefinition[] {
    return [
        CreateDefinition("DIM_0", "0%", 0, PRESET_DIMMER_0),
        CreateDefinition("DIM_10", "10%", 10, PRESET_DIMMER_10),
        CreateDefinition("DIM_20", "20%", 20, PRESET_DIMMER_20),
        CreateDefinition("DIM_30", "30%", 30, PRESET_DIMMER_30),
        CreateDefinition("DIM_40", "40%", 40, PRESET_DIMMER_40),
        CreateDefinition("DIM_50", "50%", 50, PRESET_DIMMER_50),
        CreateDefinition("DIM_60", "60%", 60, PRESET_DIMMER_60),
        CreateDefinition("DIM_70", "70%", 70, PRESET_DIMMER_70),
        CreateDefinition("DIM_80", "80%", 80, PRESET_DIMMER_80),
        CreateDefinition("DIM_90", "90%", 90, PRESET_DIMMER_90),
        CreateDefinition("DIM_100", "100%", 100, PRESET_DIMMER_100),
    ];
}


export function BuildDimmerCapturePlan(
    fixture: ABEFixture,
): ABEDimmerCaptureStep[] {
    const definitions = GetDimmerDefinitions();
    const result: ABEDimmerCaptureStep[] = [];

    if (!fixture.capabilities.dimmer) {
        return result;
    }

    for (let i = 0; i < definitions.length; i++) {
        const definition = definitions[i];
        const presetNumber = GetZonePresetNumber(
            fixture.zone,
            definition.offset,
        );

        result.push({
            key: definition.key,
            name: definition.name,
            level: definition.level,
            selectionCommand:
                "ClearAll; Group " + String(fixture.zone.start + 3),
            valueCommand:
                "At " + String(definition.level),
            storeCommand:
                "Store Preset 1." + String(presetNumber) +
                ' "' + definition.name +
                '" /Overwrite /NoConfirmation',
            clearCommand: "ClearAll",
        });
    }

    return result;
}


export function ReportDimmerCapturePlan(
    fixture: ABEFixture,
): void {
    const steps = BuildDimmerCapturePlan(fixture);

    Echo("[ABE] DIMMER PRESET PLAN -> " + fixture.name);

    for (let i = 0; i < steps.length; i++) {
        const step = steps[i];

        Echo(
            "[ABE]   " + step.name +
            " -> " + step.storeCommand,
        );
    }
}
