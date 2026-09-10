import { ABEFixture } from "../Fixtures/Types";
import { ABEPresetDefinition } from "./Types";
import { ABECalibratedPosition, ABEPositionCalibration, ABEPositionReferenceCalibration, ResolveCalibratedPosition, ResolveReferencePosition } from "./PositionCalibration";
import { ABEResolvedPosition } from "./PositionResolver";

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

function BuildFixtureSelection(fixtures: { fixtureNumber: number }[]): string {
    let result = "";
    for (let i = 0; i < fixtures.length; i++) {
        if (i > 0) result += " + ";
        result += String(fixtures[i].fixtureNumber);
    }
    return "Fixture " + result;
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

function GetTargetZBounds(targets: { fixtureNumber: number; x: number; y: number; z: number }[]): { min: number; mid: number; max: number } | null {
    if (targets.length === 0) return null;
    let min = targets[0].z;
    let max = targets[0].z;
    for (let i = 1; i < targets.length; i++) {
        if (targets[i].z < min) min = targets[i].z;
        if (targets[i].z > max) max = targets[i].z;
    }
    return { min, mid: (min + max) / 2, max };
}

function GetResolvedTargetZBounds(targets: ABEResolvedPosition[]): { min: number; mid: number; max: number } | null {
    if (targets.length === 0) return null;
    let min = targets[0].point.z;
    let max = targets[0].point.z;
    for (let i = 1; i < targets.length; i++) {
        if (targets[i].point.z < min) min = targets[i].point.z;
        if (targets[i].point.z > max) max = targets[i].point.z;
    }
    return { min, mid: (min + max) / 2, max };
}

function GetFixtureZBounds(fixtures: ABEFixture[]): { min: number; mid: number; max: number } | null {
    let min = 0;
    let max = 0;
    let count = 0;

    for (let i = 0; i < fixtures.length; i++) {
        const position = fixtures[i].position;
        if (!position.available || position.z === null) continue;
        if (count === 0) {
            min = position.z;
            max = position.z;
        } else {
            if (position.z < min) min = position.z;
            if (position.z > max) max = position.z;
        }
        count++;
    }

    if (count === 0) return null;
    return { min, mid: (min + max) / 2, max };
}

function FindReference(
    references: { fixtureNumber: number; calibration: ABEPositionReferenceCalibration }[],
    fixtureNumber: number,
): ABEPositionReferenceCalibration | null {
    for (let i = 0; i < references.length; i++) {
        if (references[i].fixtureNumber === fixtureNumber) return references[i].calibration;
    }
    return null;
}

/**
 * Build a complete automatic position-store step from the three showfile-wide
 * reference presets. DOWN/MID/UP are exact reference values. Other vertical
 * targets are interpolated between them. Horizontal fan geometry is deliberately
 * not synthesized yet because the three straight references contain no X/Y fan
 * calibration information.
 *
 * Each fixture is programmed individually, then the complete fixture set is
 * selected again before Store. This is important: the last Fixture command in a
 * multi-fixture value sequence would otherwise leave only the last fixture
 * selected, producing an empty/placeholder preset or a preset containing only
 * one fixture.
 */
export function BuildReferencePositionCaptureStep(
    fixtures: ABEFixture[],
    definition: ABEPresetDefinition,
    presetNumber: number,
    targets: ABEResolvedPosition[],
    references: { fixtureNumber: number; calibration: ABEPositionReferenceCalibration }[],
): ABEPositionCaptureStep {
    const bounds = GetFixtureZBounds(fixtures) ?? GetResolvedTargetZBounds(targets);
    let valueCommand = "";

    for (let i = 0; i < targets.length; i++) {
        const target = targets[i];
        const calibration = FindReference(references, target.fixtureNumber);
        if (calibration === null) continue;

        let position: ABECalibratedPosition;
        if (definition.key === "DOWN") position = calibration.down;
        else if (definition.key === "MID") position = calibration.mid;
        else if (definition.key === "UP") position = calibration.up;
        else {
            if (bounds === null) continue;
            position = ResolveReferencePosition(
                target.point.z,
                bounds.min,
                bounds.mid,
                bounds.max,
                calibration,
            );
        }

        if (valueCommand !== "") valueCommand += "; ";
        valueCommand +=
            "Fixture " + String(target.fixtureNumber) +
            "; Attribute \"Pan\" At " + FormatNumber(position.pan) +
            "; Attribute \"Tilt\" At " + FormatNumber(position.tilt);
    }

    // Re-select every target fixture after programming their individual values.
    // Programmer values remain on the fixtures, while Store now sees the whole set.
    const finalSelection = BuildFixtureSelection(targets);

    return {
        key: definition.key,
        name: definition.name,
        selectionCommand: "ClearAll",
        valueCommand: valueCommand === "" ? finalSelection : valueCommand + "; " + finalSelection,
        storeCommand: "Store Preset 2." + String(presetNumber) + ' \"' + EscapeCommandString(definition.name) + '\" /Overwrite /NoConfirmation',
        clearCommand: "ClearAll",
    };
}

/** Legacy geometry-calibration builder retained for compatibility. */
export function BuildAutomaticPositionCaptureStep(
    fixtures: ABEFixture[],
    definition: ABEPresetDefinition,
    presetNumber: number,
    targets: { fixtureNumber: number; x: number; y: number; z: number }[],
    calibrations: { fixtureNumber: number; calibration: ABEPositionCalibration }[],
): ABEPositionCaptureStep {
    let valueCommand = "";
    const bounds = GetFixtureZBounds(fixtures) ?? GetTargetZBounds(targets);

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

        if (valueCommand !== "") valueCommand += "; ";
        valueCommand += "Fixture " + String(target.fixtureNumber) + "; Attribute \"Pan\" At " + FormatNumber(position.pan) + "; Attribute \"Tilt\" At " + FormatNumber(position.tilt);
    }

    const finalSelection = BuildFixtureSelection(targets);
    return {
        key: definition.key,
        name: definition.name,
        selectionCommand: "ClearAll",
        valueCommand: valueCommand === "" ? finalSelection : valueCommand + "; " + finalSelection,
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
