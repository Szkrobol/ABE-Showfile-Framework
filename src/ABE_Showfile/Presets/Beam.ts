import {
    ABEFixture,
} from "../Fixtures/Types";
import {
    ABEPresetCaptureStep,
} from "./Types";
import {
    GetZonePresetNumber,
    PRESET_BEAM_ZOOM_NARROW,
    PRESET_BEAM_ZOOM_MID,
    PRESET_BEAM_ZOOM_WIDE,
    PRESET_BEAM_FROST_OPEN,
    PRESET_BEAM_FROST_FULL,
    PRESET_BEAM_PRISM_OFF,
    PRESET_BEAM_PRISM_ON,
} from "./Numbers";
import {
    GetZoneGroupNumber,
    GROUP_ROLE_MASTER,
} from "../Groups/Numbers";

interface ABEBeamDefinition {
    key: string;
    attribute: string | null;
    name: string;
    value: number;
    offset: number;
}

function GetDefinitions(fixture: ABEFixture): ABEBeamDefinition[] {
    return [
        { key: "ZOOM_NARROW", attribute: fixture.capabilities.zoomAttribute, name: "BEAM ZOOM NARROW", value: 0, offset: PRESET_BEAM_ZOOM_NARROW },
        { key: "ZOOM_MID", attribute: fixture.capabilities.zoomAttribute, name: "BEAM ZOOM MID", value: 50, offset: PRESET_BEAM_ZOOM_MID },
        { key: "ZOOM_WIDE", attribute: fixture.capabilities.zoomAttribute, name: "BEAM ZOOM WIDE", value: 100, offset: PRESET_BEAM_ZOOM_WIDE },
        { key: "FROST_OPEN", attribute: fixture.capabilities.frostAttribute, name: "BEAM FROST OPEN", value: 0, offset: PRESET_BEAM_FROST_OPEN },
        { key: "FROST_FULL", attribute: fixture.capabilities.frostAttribute, name: "BEAM FROST FULL", value: 100, offset: PRESET_BEAM_FROST_FULL },
        { key: "PRISM_OFF", attribute: fixture.capabilities.prismAttribute, name: "BEAM PRISM OFF", value: 0, offset: PRESET_BEAM_PRISM_OFF },
        { key: "PRISM_ON", attribute: fixture.capabilities.prismAttribute, name: "BEAM PRISM ON", value: 100, offset: PRESET_BEAM_PRISM_ON },
    ];
}

export function BuildBeamCapturePlan(fixture: ABEFixture): ABEPresetCaptureStep[] {
    const result: ABEPresetCaptureStep[] = [];
    const masterGroup = GetZoneGroupNumber(fixture.zone, GROUP_ROLE_MASTER);
    const definitions = GetDefinitions(fixture);

    for (let i = 0; i < definitions.length; i++) {
        const definition = definitions[i];
        if (definition.attribute === null || definition.attribute.length === 0) continue;

        const presetNumber = GetZonePresetNumber(fixture.zone, definition.offset);
        result.push({
            key: definition.key,
            name: definition.name,
            selectionCommand: "ClearAll; Group " + String(masterGroup),
            valueCommand:
                "Attribute \"" + definition.attribute + "\" At " + String(definition.value),
            storeCommand:
                "Store Preset 3." + String(presetNumber) +
                ' \"' + definition.name +
                '\" /Overwrite /NoConfirmation',
            clearCommand: "ClearAll",
        });
    }

    return result;
}

export function ReportBeamCapturePlan(fixture: ABEFixture): void {
    const steps = BuildBeamCapturePlan(fixture);
    Echo("[ABE] BEAM PRESET PLAN -> " + fixture.name);
    Echo("[ABE]   ZOOM ATTRIBUTE=" + String(fixture.capabilities.zoomAttribute));
    Echo("[ABE]   FROST ATTRIBUTE=" + String(fixture.capabilities.frostAttribute));
    Echo("[ABE]   PRISM ATTRIBUTE=" + String(fixture.capabilities.prismAttribute));
    Echo("[ABE]   STEPS=" + String(steps.length));

    for (let i = 0; i < steps.length; i++) {
        const step = steps[i];
        Echo("[ABE]   " + step.name);
        Echo("[ABE]     VALUE: " + String(step.valueCommand));
        Echo("[ABE]     STORE: " + String(step.storeCommand));
    }
}
