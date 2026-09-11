import { ABEFixture } from "../Fixtures/Types";
import { ABEPresetDefinition, ABEFixtureValueCommand, ABEPresetCaptureStep } from "./Types";
import { ABECalibratedPosition, ABEPositionCalibration, ResolveCalibratedPosition } from "./PositionCalibration";
import { ABEResolvedPosition } from "./PositionResolver";

export type ABEPositionMode = "ABSOLUTE" | "ALIGN" | "MAGIC" | "MANUAL";
export type ABEPositionAlign = "OFF" | "LEFT" | "RIGHT" | "CENTER" | "OUTER" | "INNER";

export interface ABEPositionTarget { key: string; name: string; mode: ABEPositionMode; align: ABEPositionAlign; requiresUserRange: boolean; }
export interface ABEPositionPlan { fixture: ABEFixture; targets: ABEPositionTarget[]; definitions: ABEPresetDefinition[]; }
export interface ABEPositionPresetCommand { fixtureSelection: string; valueCommand: string; storeCommand: string; }
export interface ABEPositionCaptureStep extends ABEPresetCaptureStep { key: string; name: string; selectionCommand: string; valueCommand?: string; storeCommand: string; clearCommand: string; }

function CreateTarget(key: string, name: string, mode: ABEPositionMode, align: ABEPositionAlign, requiresUserRange: boolean): ABEPositionTarget { return { key, name, mode, align, requiresUserRange }; }
function EscapeCommandString(value: string): string { let result = ""; for (let i = 0; i < value.length; i++) { const character = value.charAt(i); if (character === "\\") result += "\\\\"; else if (character === '"') result += '\\"'; else result += character; } return result; }
function FormatNumber(value: number): string { return String(Math.round(value * 1000) / 1000); }

/** Build a fixture selection in the same form as the proven manual MA3 test. */
function BuildFixtureSelection(fixtures: ABEFixture[]): string {
    if (fixtures.length === 0) return "Fixture";

    let contiguous = true;
    for (let i = 1; i < fixtures.length; i++) {
        if (fixtures[i].number !== fixtures[i - 1].number + 1) {
            contiguous = false;
            break;
        }
    }

    if (contiguous && fixtures.length > 1) {
        return "Fixture " + String(fixtures[0].number) + " Thru " + String(fixtures[fixtures.length - 1].number);
    }

    let result = "Fixture ";
    for (let i = 0; i < fixtures.length; i++) {
        if (i > 0) result += " + ";
        result += String(fixtures[i].number);
    }
    return result;
}

export function GetPositionTargets(): ABEPositionTarget[] { return [
    CreateTarget("DOWN", "DOWN", "ABSOLUTE", "OFF", true),
    CreateTarget("MID", "MID", "ABSOLUTE", "OFF", true),
    CreateTarget("UP", "UP", "ABSOLUTE", "OFF", true),
    CreateTarget("CENTER", "CENTER", "ABSOLUTE", "CENTER", true),
]; }
export function BuildPositionPlan(fixture: ABEFixture, definitions: ABEPresetDefinition[]): ABEPositionPlan { return { fixture, targets: GetPositionTargets(), definitions }; }

export function BuildCalibratedPositionCommand(fixture: ABEFixture, position: ABECalibratedPosition): ABEPositionPresetCommand {
    return { fixtureSelection: "Fixture " + String(fixture.number), valueCommand: 'Attribute "Pan" At ' + FormatNumber(position.pan) + '; Attribute "Tilt" At ' + FormatNumber(position.tilt), storeCommand: "" };
}
export function BuildPositionPresetCommand(fixture: ABEFixture, definition: ABEPresetDefinition, presetNumber: number): ABEPositionPresetCommand {
    return { fixtureSelection: "Fixture " + String(fixture.number), valueCommand: "", storeCommand: "Store Preset 2." + String(presetNumber) + ' "' + EscapeCommandString(definition.name) + '" /Overwrite /NoConfirmation' };
}
export function BuildPositionCaptureStep(fixture: ABEFixture, definition: ABEPresetDefinition, presetNumber: number): ABEPositionCaptureStep {
    const command = BuildPositionPresetCommand(fixture, definition, presetNumber);
    return { key: definition.key, name: definition.name, selectionCommand: "ClearAll; Fixture " + String(fixture.number), storeCommand: command.storeCommand, clearCommand: "ClearAll" };
}

function GetTargetZBounds(targets: { fixtureNumber: number; x: number; y: number; z: number }[]): { min: number; mid: number; max: number } | null { if (targets.length === 0) return null; let min = targets[0].z; let max = targets[0].z; for (let i = 1; i < targets.length; i++) { if (targets[i].z < min) min = targets[i].z; if (targets[i].z > max) max = targets[i].z; } return { min, mid: (min + max) / 2, max }; }
function GetFixtureZBounds(fixtures: ABEFixture[]): { min: number; mid: number; max: number } | null { let min = 0; let max = 0; let count = 0; for (let i = 0; i < fixtures.length; i++) { const position = fixtures[i].position; if (!position.available || position.z === null) continue; if (count === 0) { min = position.z; max = position.z; } else { if (position.z < min) min = position.z; if (position.z > max) max = position.z; } count++; } if (count === 0) return null; return { min, mid: (min + max) / 2, max }; }

function GetReferencePresetName(key: string): string | null {
    if (key === "DOWN") return "ABE_REF_DOWN";
    if (key === "MID") return "ABE_REF_MID";
    if (key === "UP") return "ABE_REF_UP";
    if (key === "CENTER") return "ABE_REF_MID";
    return null;
}

function GetGeneratedPositionReference(key: string): string {
    if (key === "FAN_IN") return "ABE_REF_MID";
    if (key === "FAN_OUT") return "ABE_REF_MID";
    if (key === "X") return "ABE_REF_MID";
    if (key === "FAN_3") return "ABE_REF_MID";
    return "ABE_REF_MID";
}

/**
 * Build a reference-based position preset using exactly the proven MA3 command
 * sequence: select the complete fixture block, apply the named reference preset,
 * then store the result. The resolver is intentionally NOT involved here.
 */
export function BuildReferencePositionCaptureStep(fixtures: ABEFixture[], definition: ABEPresetDefinition, presetNumber: number, targets?: ABEResolvedPosition[]): ABEPositionCaptureStep {
    void targets;

    const referencePreset = GetReferencePresetName(definition.key);
    const selection = BuildFixtureSelection(fixtures);

    return {
        key: definition.key,
        name: definition.name,
        selectionCommand: "ClearAll; " + selection,
        valueCommand: referencePreset === null ? undefined : 'At Preset 2."' + referencePreset + '"',
        storeCommand: "Store Preset 2." + String(presetNumber) + ' "' + EscapeCommandString(definition.name) + '" /Overwrite /NoConfirmation',
        clearCommand: "ClearAll",
    };
}

/**
 * Build a generated position with MA3 doing the Pan distribution. This deliberately
 * uses native MA3 range semantics instead of calculating Pan/Tilt values in ABE.
 *
 * FAN OUT: Mid reference, then Pan Max -> Min across the selection.
 * FAN IN:  Mid reference, then Pan Min -> Max across the selection.
 *
 * The expressions (Max Pan) and (Min Pan) are evaluated by MA3 for the selected
 * fixture type, just like the proven Position Wizard macro.
 */
export function BuildNativePositionCaptureStep(fixtures: ABEFixture[], definition: ABEPresetDefinition, presetNumber: number): ABEPositionCaptureStep {
    const selection = BuildFixtureSelection(fixtures);
    const reference = GetGeneratedPositionReference(definition.key);
    let valueCommand = 'At Preset 2."' + reference + '"';

    if (definition.key === "FAN_OUT") {
        valueCommand += '; Attribute "Pan" At Absolute Physical (Max Pan) Thru (Min Pan)';
    }
    else if (definition.key === "FAN_IN") {
        valueCommand += '; Attribute "Pan" At Absolute Physical (Min Pan) Thru (Max Pan)';
    }
    else if (definition.key === "X") {
        valueCommand += '; Attribute "Pan" At Absolute Physical (Max Pan) Thru (Min Pan)';
    }
    else if (definition.key === "FAN_3") {
        valueCommand += '; Attribute "Pan" At Absolute Physical (Max Pan) Thru (Min Pan)';
    }

    return {
        key: definition.key,
        name: definition.name,
        selectionCommand: "ClearAll; " + selection,
        valueCommand,
        storeCommand: "Store Preset 2." + String(presetNumber) + ' "' + EscapeCommandString(definition.name) + '" /Overwrite /NoConfirmation',
        clearCommand: "ClearAll",
    };
}

export function BuildAutomaticPositionCaptureStep(fixtures: ABEFixture[], definition: ABEPresetDefinition, presetNumber: number, targets: { fixtureNumber: number; x: number; y: number; z: number }[], calibrations: { fixtureNumber: number; calibration: ABEPositionCalibration }[]): ABEPositionCaptureStep {
    let valueCommand = "";
    const fixtureValues: ABEFixtureValueCommand[] = [];
    const bounds = GetFixtureZBounds(fixtures) ?? GetTargetZBounds(targets);
    for (let i = 0; i < targets.length; i++) { const target = targets[i]; let calibration: ABEPositionCalibration | undefined; for (let c = 0; c < calibrations.length; c++) { if (calibrations[c].fixtureNumber === target.fixtureNumber) { calibration = calibrations[c].calibration; break; } } if (calibration === undefined) continue; const position = ResolveCalibratedPosition({ x: target.x, y: target.y, z: target.z }, calibration, bounds === null ? undefined : bounds.min, bounds === null ? undefined : bounds.mid, bounds === null ? undefined : bounds.max); fixtureValues.push({ fixtureNumber: target.fixtureNumber, pan: position.pan, tilt: position.tilt }); if (valueCommand !== "") valueCommand += "; "; valueCommand += "Fixture " + String(target.fixtureNumber) + "; Attribute \"Pan\" At " + FormatNumber(position.pan) + "; Attribute \"Tilt\" At " + FormatNumber(position.tilt); }
    const finalSelection = BuildFixtureSelection(fixtures);
    return { key: definition.key, name: definition.name, selectionCommand: "ClearAll", fixtureValues, finalSelectionCommand: finalSelection, valueCommand: valueCommand === "" ? finalSelection : valueCommand + "; " + finalSelection, storeCommand: "Store Preset 2." + String(presetNumber) + ' "' + EscapeCommandString(definition.name) + '" /Overwrite /NoConfirmation', clearCommand: "ClearAll" };
}

export function ReportPositionPlan(plan: ABEPositionPlan): void { Echo("[ABE] POSITION ENGINE -> " + plan.fixture.name); for (let i = 0; i < plan.targets.length; i++) { const target = plan.targets[i]; Echo("[ABE]   " + target.name + "  mode=" + target.mode + "  align=" + target.align + "  range=" + String(target.requiresUserRange)); } }
