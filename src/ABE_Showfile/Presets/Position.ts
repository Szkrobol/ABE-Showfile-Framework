import { ABEFixture } from "../Fixtures/Types";
import { ABEPresetDefinition } from "./Types";
import { ABECalibratedPosition, ABEPositionCalibration, ResolveCalibratedPosition } from "./PositionCalibration";

export type ABEPositionMode = "ABSOLUTE" | "ALIGN" | "MAGIC" | "MANUAL";
export type ABEPositionAlign = "OFF" | "LEFT" | "RIGHT" | "CENTER" | "OUTER" | "INNER";

export interface ABEPositionTarget {
    key: string;
    name: string;
    mode: ABEPositionMode;
    align: ABEPositionAlign;
    requiresUserRange: boolean;
}

export interface ABEPositionPlan {
    fixture: ABEFixture;
    targets: ABEPositionTarget[];
    definitions: ABEPresetDefinition[];
}

export interface ABEPositionPresetCommand {
    fixtureSelection: string;
    valueCommand: string;
    storeCommand: string;
}

export interface ABEPositionCaptureStep {
    key: string;
    name: string;
    selectionCommand: string;
    valueCommand?: string;
    storeCommand: string;
    clearCommand: string;
}

function CreateTarget(key: string, name: string, mode: ABEPositionMode, align: ABEPositionAlign, requiresUserRange: boolean): ABEPositionTarget {
    return { key, name, mode, align, requiresUserRange };
}

function EscapeCommandString(value: string): string {
    let result = "";
    for (let i = 0; i < value.length; i++) {
        const character = value.charAt(i);
        if (character === "\\") result += "\\\\";
        else if (character === '"') result += '\\"';
        else result += character;
    }
    return result;
}

function FormatNumber(value: number): string {
    return String(Math.round(value * 1000) / 1000);
}

export function GetPositionTargets(): ABEPositionTarget[] {
    return [
        CreateTarget("DOWN", "DOWN", "ABSOLUTE", "OFF", true),
        CreateTarget("MID", "MID", "ABSOLUTE", "OFF", true),
        CreateTarget("UP", "UP", "ABSOLUTE", "OFF", true),
        CreateTarget("FAN_IN", "FAN IN", "ALIGN", "INNER", true),
        CreateTarget("FAN_OUT", "FAN OUT", "ALIGN", "OUTER", true),
        CreateTarget("CENTER", "CENTER", "ALIGN", "CENTER", true),
        CreateTarget("X", "X", "ALIGN", "OUTER", true),
        CreateTarget("FAN_3", "3 FAN", "MAGIC", "CENTER", true),
        CreateTarget("SOLO_1", "SOLO 1", "MANUAL", "OFF", true),
        CreateTarget("SOLO_2", "SOLO 2", "MANUAL", "OFF", true),
    ];
}

export function BuildPositionPlan(fixture: ABEFixture, definitions: ABEPresetDefinition[]): ABEPositionPlan {
    return { fixture, targets: GetPositionTargets(), definitions };
}

/** MA3 command syntax for real programmer PAN/TILT values. */
export function BuildCalibratedPositionCommand(fixture: ABEFixture, position: ABECalibratedPosition): ABEPositionPresetCommand {
    return {
        fixtureSelection: "Fixture " + String(fixture.number),
        valueCommand: 'Attribute "Pan" At ' + FormatNumber(position.pan) + '; Attribute "Tilt" At ' + FormatNumber(position.tilt),
        storeCommand: "",
    };
}

export function BuildPositionPresetCommand(fixture: ABEFixture, definition: ABEPresetDefinition, presetNumber: number): ABEPositionPresetCommand {
    return {
        fixtureSelection: "Fixture " + String(fixture.number),
        valueCommand: "",
        storeCommand: "Store Preset 2." + String(presetNumber) + ' \"' + EscapeCommandString(definition.name) + '\" /Overwrite /NoConfirmation',
    };
}

export function BuildPositionCaptureStep(fixture: ABEFixture, definition: ABEPresetDefinition, presetNumber: number): ABEPositionCaptureStep {
    const command = BuildPositionPresetCommand(fixture, definition, presetNumber);
    return {
        key: definition.key,
        name: definition.name,
        selectionCommand: "ClearAll; Fixture " + String(fixture.number),
        storeCommand: command.storeCommand,
        clearCommand: "ClearAll",
    };
}

function GetTargetZBounds(
    targets: { fixtureNumber: number; x: number; y: number; z: number }[],
): { min: number; mid: number; max: number } | null {
    if (targets.length === 0) return null;

    let min = targets[0].z;
    let max = targets[0].z;
    for (let i = 1; i < targets.length; i++) {
        if (targets[i].z < min) min = targets[i].z;
        if (targets[i].z > max) max = targets[i].z;
    }

    return {
        min,
        mid: (min + max) / 2,
        max,
    };
}

/**
 * Build one complete preset-store transaction for a fixture set.
 *
 * When a fixture has manual DOWN/MID/UP calibration, TILT is interpolated
 * from those three real programmer values. PAN keeps the existing geometry
 * calibration for now; this lets us improve vertical accuracy without
 * pretending that three straight points contain horizontal fan information.
 */
export function BuildAutomaticPositionCaptureStep(
    fixtures: ABEFixture[],
    definition: ABEPresetDefinition,
    presetNumber: number,
    targets: { fixtureNumber: number; x: number; y: number; z: number }[],
    calibrations: { fixtureNumber: number; calibration: ABEPositionCalibration }[],
): ABEPositionCaptureStep {
    let valueCommand = "";
    let first = true;
    const bounds = GetTargetZBounds(targets);

    for (let i = 0; i < targets.length; i++) {
        const target = targets[i];
        let calibration: ABEPositionCalibration | undefined;

        for (let c = 0; c < calibrations.length; c++) {
            if (calibrations[c].fixtureNumber === target.fixtureNumber) {
                calibration = calibrations[c].calibration;
                break;
            }
        }

        if (calibration === undefined) continue;

        const position = ResolveCalibratedPosition(
            { x: target.x, y: target.y, z: target.z },
            calibration,
            bounds === null ? undefined : bounds.min,
            bounds === null ? undefined : bounds.mid,
            bounds === null ? undefined : bounds.max,
        );

        if (!first) valueCommand += "; ";
        first = false;
        valueCommand +=
            "Fixture " + String(target.fixtureNumber) +
            "; Attribute \"Pan\" At " + FormatNumber(position.pan) +
            "; Attribute \"Tilt\" At " + FormatNumber(position.tilt);
    }

    return {
        key: definition.key,
        name: definition.name,
        selectionCommand: "ClearAll",
        valueCommand,
        storeCommand: "Store Preset 2." + String(presetNumber) + ' \"' + EscapeCommandString(definition.name) + '\" /Overwrite /NoConfirmation',
        clearCommand: "ClearAll",
    };
}

export function ReportPositionPlan(plan: ABEPositionPlan): void {
    Echo("[ABE] POSITION ENGINE -> " + plan.fixture.name);
    for (let i = 0; i < plan.targets.length; i++) {
        const target = plan.targets[i];
        Echo("[ABE]   " + target.name + "  mode=" + target.mode + "  align=" + target.align + "  range=" + String(target.requiresUserRange));
    }
}
