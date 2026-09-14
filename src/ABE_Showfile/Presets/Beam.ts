import {
    ABEFixture,
} from "../Fixtures/Types";
import {
    ABEPresetCaptureStep,
} from "./Types";
import {
    GetZonePresetNumber,
} from "./Numbers";
import {
    GetZoneGroupNumber,
    GROUP_ROLE_MASTER,
} from "../Groups/Numbers";

/*
 * Beam presets are deliberately small and universal.
 *
 * The values below are normalized MA3 attribute values. They are useful for
 * continuous beam parameters such as Zoom and Frost and do not depend on a
 * fixture's DMX resolution.
 *
 * Prism is kept as a simple OFF/ON control for the first implementation. If a
 * fixture exposes a more complex prism/channel-set implementation, that can be
 * promoted to a ChannelSet-driven beam module later without changing the
 * Registry identity model.
 */
export const PRESET_BEAM_ZOOM_NARROW = 100;
export const PRESET_BEAM_ZOOM_MID = 101;
export const PRESET_BEAM_ZOOM_WIDE = 102;
export const PRESET_BEAM_FROST_OPEN = 103;
export const PRESET_BEAM_FROST_FULL = 104;
export const PRESET_BEAM_PRISM_OFF = 105;
export const PRESET_BEAM_PRISM_ON = 106;

interface ABEBeamDefinition {
    key: string;
    attribute: string;
    name: string;
    value: number;
    offset: number;
    capability: "zoom" | "frost" | "prism";
}

function GetDefinitions(): ABEBeamDefinition[] {
    return [
        { key: "ZOOM_NARROW", attribute: "Zoom", name: "BEAM ZOOM NARROW", value: 0, offset: PRESET_BEAM_ZOOM_NARROW, capability: "zoom" },
        { key: "ZOOM_MID", attribute: "Zoom", name: "BEAM ZOOM MID", value: 50, offset: PRESET_BEAM_ZOOM_MID, capability: "zoom" },
        { key: "ZOOM_WIDE", attribute: "Zoom", name: "BEAM ZOOM WIDE", value: 100, offset: PRESET_BEAM_ZOOM_WIDE, capability: "zoom" },
        { key: "FROST_OPEN", attribute: "Frost", name: "BEAM FROST OPEN", value: 0, offset: PRESET_BEAM_FROST_OPEN, capability: "frost" },
        { key: "FROST_FULL", attribute: "Frost", name: "BEAM FROST FULL", value: 100, offset: PRESET_BEAM_FROST_FULL, capability: "frost" },
        { key: "PRISM_OFF", attribute: "Prism", name: "BEAM PRISM OFF", value: 0, offset: PRESET_BEAM_PRISM_OFF, capability: "prism" },
        { key: "PRISM_ON", attribute: "Prism", name: "BEAM PRISM ON", value: 100, offset: PRESET_BEAM_PRISM_ON, capability: "prism" },
    ];
}

function HasCapability(fixture: ABEFixture, capability: ABEBeamDefinition["capability"]): boolean {
    return fixture.capabilities[capability];
}

export function BuildBeamCapturePlan(
    fixture: ABEFixture,
): ABEPresetCaptureStep[] {
    const result: ABEPresetCaptureStep[] = [];
    const masterGroup = GetZoneGroupNumber(fixture.zone, GROUP_ROLE_MASTER);
    const definitions = GetDefinitions();

    for (let i = 0; i < definitions.length; i++) {
        const definition = definitions[i];
        if (!HasCapability(fixture, definition.capability)) continue;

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

export function ReportBeamCapturePlan(
    fixture: ABEFixture,
): void {
    const steps = BuildBeamCapturePlan(fixture);

    Echo("[ABE] BEAM PRESET PLAN -> " + fixture.name);
    Echo("[ABE]   STEPS=" + String(steps.length));

    for (let i = 0; i < steps.length; i++) {
        const step = steps[i];
        Echo("[ABE]   " + step.name);
        Echo("[ABE]     SELECT: " + String(step.selectionCommand));
        Echo("[ABE]     VALUE: " + String(step.valueCommand));
        Echo("[ABE]     STORE: " + String(step.storeCommand));
    }
}
