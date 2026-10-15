import {
    ABEFixture,
} from "../Fixtures/Types";
import {
    ABEDimmerCaptureStep,
    ABEDimmerPresetDefinition,
} from "./Types";
import {
    PRESET_DIMMER_GLOBAL_OFF,
    PRESET_DIMMER_GLOBAL_10,
    PRESET_DIMMER_GLOBAL_20,
    PRESET_DIMMER_GLOBAL_30,
    PRESET_DIMMER_GLOBAL_40,
    PRESET_DIMMER_GLOBAL_50,
    PRESET_DIMMER_GLOBAL_60,
    PRESET_DIMMER_GLOBAL_70,
    PRESET_DIMMER_GLOBAL_80,
    PRESET_DIMMER_GLOBAL_90,
    PRESET_DIMMER_GLOBAL_FULL,
    GetGlobalDimmerPresetNumber,
} from "./Numbers";
import {
    GROUP_ROLE_ALL,
    GetZoneGroupNumber,
} from "../Groups/Numbers";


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


/*
 * Global, universal Dimmer presets: Preset 1.1 (OFF) .. 1.11 (FULL), 10% steps.
 * `offset` of these definitions is the absolute preset number, not a zone offset.
 */
export function GetGlobalDimmerDefinitions(): ABEDimmerPresetDefinition[] {
    return [
        CreateDefinition("DIM_OFF", "OFF", 0, PRESET_DIMMER_GLOBAL_OFF),
        CreateDefinition("DIM_10", "10%", 10, PRESET_DIMMER_GLOBAL_10),
        CreateDefinition("DIM_20", "20%", 20, PRESET_DIMMER_GLOBAL_20),
        CreateDefinition("DIM_30", "30%", 30, PRESET_DIMMER_GLOBAL_30),
        CreateDefinition("DIM_40", "40%", 40, PRESET_DIMMER_GLOBAL_40),
        CreateDefinition("DIM_50", "50%", 50, PRESET_DIMMER_GLOBAL_50),
        CreateDefinition("DIM_60", "60%", 60, PRESET_DIMMER_GLOBAL_60),
        CreateDefinition("DIM_70", "70%", 70, PRESET_DIMMER_GLOBAL_70),
        CreateDefinition("DIM_80", "80%", 80, PRESET_DIMMER_GLOBAL_80),
        CreateDefinition("DIM_90", "90%", 90, PRESET_DIMMER_GLOBAL_90),
        CreateDefinition("DIM_FULL", "FULL", 100, PRESET_DIMMER_GLOBAL_FULL),
    ];
}


/* One representative fixture per zone that has a Dimmer (the zone is all that the plan needs). */
export function GetDimmerZoneRepresentatives(
    fixtures: ABEFixture[],
): ABEFixture[] {
    const result: ABEFixture[] = [];
    const seen: { [key: string]: boolean } = {};

    for (let i = 0; i < fixtures.length; i++) {
        const fixture = fixtures[i];

        if (!fixture.capabilities.dimmer) continue;
        if (seen[fixture.zone.key]) continue;

        seen[fixture.zone.key] = true;
        result.push(fixture);
    }

    return result;
}


/*
 * Every zone contributes its ALL group to the SAME global preset: the first zone stores with
 * /Overwrite (resets the preset), the following zones add themselves with /Merge.
 */
export function BuildGlobalDimmerCapturePlan(
    fixtures: ABEFixture[],
): ABEDimmerCaptureStep[] {
    const definitions = GetGlobalDimmerDefinitions();
    const zones = GetDimmerZoneRepresentatives(fixtures);
    const result: ABEDimmerCaptureStep[] = [];

    for (let d = 0; d < definitions.length; d++) {
        const definition = definitions[d];
        const presetNumber = GetGlobalDimmerPresetNumber(definition.offset);

        for (let z = 0; z < zones.length; z++) {
            const zone = zones[z].zone;
            const mode = z === 0 ? "/Overwrite" : "/Merge";

            result.push({
                key: definition.key + "_" + zone.key,
                name: definition.name,
                level: definition.level,
                selectionCommand:
                    "ClearAll; Group " +
                    String(GetZoneGroupNumber(zone, GROUP_ROLE_ALL)),
                valueCommand:
                    "At " + String(definition.level),
                storeCommand:
                    "Store Preset 1." + String(presetNumber) +
                    ' "' + definition.name + '" ' +
                    mode + " /NoConfirmation",
                clearCommand: "ClearAll",
            });
        }
    }

    return result;
}


