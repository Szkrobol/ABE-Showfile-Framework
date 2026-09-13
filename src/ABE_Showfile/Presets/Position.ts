import { ABEFixture } from "../Fixtures/Types";
import { ABEZone } from "../Core/Zones";
import {
    GROUP_ROLE_MASTER,
    GROUP_ROLE_FIX_ODD,
    GROUP_ROLE_FIX_EVEN,
    GetZoneGroupNumber,
} from "../Groups/Numbers";
import { ABEPresetDefinition, ABEFixtureValueCommand, ABEPresetCaptureStep } from "./Types";
import { ABECalibratedPosition, ABEPositionCalibration, ResolveCalibratedPosition } from "./PositionCalibration";
import { ABEResolvedPosition } from "./PositionResolver";
import {
    PRESET_POSITION_STRAIGHT_LOW,
    PRESET_POSITION_STRAIGHT_MID,
    PRESET_POSITION_STRAIGHT_UP,
    PRESET_POSITION_CENTER_MID,
} from "./Numbers";

export type ABEPositionMode = "ABSOLUTE" | "ALIGN" | "MAGIC" | "MANUAL";
export type ABEPositionAlign = "OFF" | "LEFT" | "RIGHT" | "CENTER" | "OUTER" | "INNER";

export interface ABEPositionTarget { key: string; name: string; mode: ABEPositionMode; align: ABEPositionAlign; requiresUserRange: boolean; }
export interface ABEPositionPlan { fixture: ABEFixture; targets: ABEPositionTarget[]; definitions: ABEPresetDefinition[]; }
export interface ABEPositionPresetCommand { fixtureSelection: string; valueCommand: string; storeCommand: string; }
export interface ABEPositionCaptureStep extends ABEPresetCaptureStep { key: string; name: string; selectionCommand: string; valueCommand?: string; storeCommand: string; clearCommand: string; }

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

function FormatNumber(value: number): string { return String(Math.round(value * 1000) / 1000); }

function BuildFixtureSelection(fixtures: ABEFixture[]): string {
    if (fixtures.length === 0) return "Fixture";
    let contiguous = true;
    for (let i = 1; i < fixtures.length; i++) {
        if (fixtures[i].number !== fixtures[i - 1].number + 1) { contiguous = false; break; }
    }
    if (contiguous && fixtures.length > 1) return "Fixture " + String(fixtures[0].number) + " Thru " + String(fixtures[fixtures.length - 1].number);
    let result = "Fixture ";
    for (let i = 0; i < fixtures.length; i++) {
        if (i > 0) result += " + ";
        result += String(fixtures[i].number);
    }
    return result;
}

function IsMultiInstanceSelection(fixtures: ABEFixture[]): boolean {
    for (let i = 0; i < fixtures.length; i++) {
        if (fixtures[i].profile.multiInstance) return true;
    }
    return false;
}

/**
 * Position programming must select physical fixture heads, never pixel
 * instances. Multi-instance zones use the dedicated FIX ODD/FIX EVEN groups;
 * normal fixtures continue to use MASTER.
 */
function GetPositionSelection(fixtures: ABEFixture[]): string {
    if (fixtures.length === 0) return "";
    if (IsMultiInstanceSelection(fixtures)) {
        const zone = fixtures[0].zone;
        return "Group " + String(GetZoneGroupNumber(zone, GROUP_ROLE_FIX_ODD)) +
            " + Group " + String(GetZoneGroupNumber(zone, GROUP_ROLE_FIX_EVEN));
    }
    return "Group " + String(GetZoneGroupNumber(fixtures[0].zone, GROUP_ROLE_MASTER));
}

export function GetPositionTargets(): ABEPositionTarget[] { return [
    { key: "STRAIGHT_LOW", name: "STRAIGHT LOW", mode: "ABSOLUTE", align: "OFF", requiresUserRange: true },
    { key: "STRAIGHT_MID", name: "STRAIGHT MID", mode: "ABSOLUTE", align: "OFF", requiresUserRange: true },
    { key: "STRAIGHT_HIGH", name: "STRAIGHT HIGH", mode: "ABSOLUTE", align: "OFF", requiresUserRange: true },
    { key: "FAN_IN_LOW", name: "FAN IN LOW", mode: "ALIGN", align: "INNER", requiresUserRange: true },
    { key: "FAN_IN_MID", name: "FAN IN MID", mode: "ALIGN", align: "INNER", requiresUserRange: true },
    { key: "FAN_IN_HIGH", name: "FAN IN HIGH", mode: "ALIGN", align: "INNER", requiresUserRange: true },
    { key: "FAN_OUT_LOW", name: "FAN OUT LOW", mode: "ALIGN", align: "OUTER", requiresUserRange: true },
    { key: "FAN_OUT_MID", name: "FAN OUT MID", mode: "ALIGN", align: "OUTER", requiresUserRange: true },
    { key: "FAN_OUT_HIGH", name: "FAN OUT HIGH", mode: "ALIGN", align: "OUTER", requiresUserRange: true },
    { key: "CENTER_LOW", name: "CENTER LOW", mode: "ABSOLUTE", align: "CENTER", requiresUserRange: true },
    { key: "CENTER_MID", name: "CENTER MID", mode: "ABSOLUTE", align: "CENTER", requiresUserRange: true },
    { key: "CENTER_HIGH", name: "CENTER HIGH", mode: "ABSOLUTE", align: "CENTER", requiresUserRange: true },
    { key: "X_LOW", name: "X LOW", mode: "ALIGN", align: "OFF", requiresUserRange: true },
    { key: "X_MID", name: "X MID", mode: "ALIGN", align: "OFF", requiresUserRange: true },
    { key: "X_HIGH", name: "X HIGH", mode: "ALIGN", align: "OFF", requiresUserRange: true },
    { key: "FAN_3_LOW", name: "3 FAN LOW", mode: "MAGIC", align: "OFF", requiresUserRange: true },
    { key: "FAN_3_MID", name: "3 FAN MID", mode: "MAGIC", align: "OFF", requiresUserRange: true },
    { key: "FAN_3_HIGH", name: "3 FAN HIGH", mode: "MAGIC", align: "OFF", requiresUserRange: true },
    { key: "BACKLIGHT", name: "BACKLIGHT", mode: "MANUAL", align: "OFF", requiresUserRange: false },
    { key: "BACKLIGHT_2", name: "BACKLIGHT 2", mode: "MANUAL", align: "OFF", requiresUserRange: false },
    { key: "SPECIAL_1", name: "SPECIAL 1", mode: "MANUAL", align: "OFF", requiresUserRange: false },
    { key: "SPECIAL_2", name: "SPECIAL 2", mode: "MANUAL", align: "OFF", requiresUserRange: false },
]; }

export function BuildPositionPlan(fixture: ABEFixture, definitions: ABEPresetDefinition[]): ABEPositionPlan { return { fixture, targets: GetPositionTargets(), definitions }; }

export function BuildCalibratedPositionCommand(fixture: ABEFixture, position: ABECalibratedPosition): ABEPositionPresetCommand {
    return { fixtureSelection: GetPositionSelection([fixture]), valueCommand: 'Attribute "Pan" At ' + FormatNumber(position.pan) + '; Attribute "Tilt" At ' + FormatNumber(position.tilt), storeCommand: "" };
}

export function BuildPositionPresetCommand(fixture: ABEFixture, definition: ABEPresetDefinition, presetNumber: number): ABEPositionPresetCommand {
    return { fixtureSelection: GetPositionSelection([fixture]), valueCommand: "", storeCommand: "Store Preset 2." + String(presetNumber) + ' "' + EscapeCommandString(definition.name) + '" /Overwrite /NoConfirmation' };
}

export function BuildPositionCaptureStep(fixture: ABEFixture, definition: ABEPresetDefinition, presetNumber: number): ABEPositionCaptureStep {
    const command = BuildPositionPresetCommand(fixture, definition, presetNumber);
    return { key: definition.key, name: definition.name, selectionCommand: "ClearAll; " + command.fixtureSelection, storeCommand: command.storeCommand, clearCommand: "ClearAll" };
}

function GetStraightPresetNumber(key: string): number {
    if (key.indexOf("_LOW") >= 0) return PRESET_POSITION_STRAIGHT_LOW;
    if (key.indexOf("_HIGH") >= 0) return PRESET_POSITION_STRAIGHT_UP;
    return PRESET_POSITION_STRAIGHT_MID;
}

export function BuildReferencePositionCaptureStep(
    fixtures: ABEFixture[],
    definition: ABEPresetDefinition,
    presetNumber: number,
    targets?: ABEResolvedPosition[],
): ABEPositionCaptureStep {
    void targets;

    if (fixtures.length === 0) {
        return {
            key: definition.key,
            name: definition.name,
            selectionCommand: "ClearAll",
            valueCommand: "",
            storeCommand: "",
            clearCommand: "ClearAll",
        };
    }

    const selection = GetPositionSelection(fixtures);
    const straightPreset = GetStraightPresetNumber(definition.key);
    let valueCommand = "";

    if (definition.key === "STRAIGHT_LOW" ||
        definition.key === "STRAIGHT_MID" ||
        definition.key === "STRAIGHT_HIGH") {
        valueCommand = "At Preset 2." + String(straightPreset);
    }
    else if (definition.key === "CENTER_MID") {
        valueCommand = "At Preset 2." + String(PRESET_POSITION_CENTER_MID);
    }
    else if (definition.key.indexOf("CENTER_") === 0) {
        valueCommand =
            "At Preset 2." + String(straightPreset) +
            "; Attribute \"Pan\" At Preset 2." + String(PRESET_POSITION_CENTER_MID) +
            "; Attribute \"Tilt\" At Preset 2." + String(straightPreset);
    }
    else if (definition.key.indexOf("X_") === 0) {
        valueCommand =
            "At Preset 2." + String(straightPreset) +
            "; Attribute \"Pan\" At Absolute Physical (Max Pan) Thru (Min Pan)";
    }
    else if (definition.key.indexOf("FAN_OUT_") === 0) {
        valueCommand =
            "At Preset 2." + String(straightPreset) +
            "; Attribute \"Pan\" At Absolute Physical (Min Pan) Thru (Max Pan)";
    }
    else if (definition.key.indexOf("FAN_IN_") === 0) {
        valueCommand =
            "At Preset 2." + String(straightPreset) +
            "; Attribute \"Pan\" At Absolute Physical (Max Pan) Thru (Min Pan)";
    }
    else if (definition.key.indexOf("FAN_3_") === 0) {
        valueCommand =
            "At Preset 2." + String(straightPreset) +
            "; Attribute \"Pan\" At Absolute Physical (Max Pan) Thru (Min Pan)" +
            "; Grid \"Rotate\" \"Right\"" +
            "; Attribute \"Tilt\" At Preset 2." + String(straightPreset);
    }
    else {
        valueCommand = "";
    }

    return {
        key: definition.key,
        name: definition.name,
        selectionCommand: "ClearAll; " + selection,
        valueCommand,
        storeCommand: "Store Preset 2." + String(presetNumber) + ' "' + EscapeCommandString(definition.name) + '" /Merge /NoConfirmation',
        clearCommand: "ClearAll",
    };
}

export function BuildNativePositionCaptureStep(fixtures: ABEFixture[], definition: ABEPresetDefinition, presetNumber: number): ABEPositionCaptureStep {
    return BuildReferencePositionCaptureStep(fixtures, definition, presetNumber);
}

export function BuildAutomaticPositionCaptureStep(
    fixtures: ABEFixture[],
    definition: ABEPresetDefinition,
    presetNumber: number,
    targets: { fixtureNumber: number; x: number; y: number; z: number }[],
    calibrations: { fixtureNumber: number; calibration: ABEPositionCalibration }[],
): ABEPositionCaptureStep {
    let valueCommand = "";
    const fixtureValues: ABEFixtureValueCommand[] = [];
    let minZ = 0;
    let maxZ = 0;
    let count = 0;

    for (let i = 0; i < fixtures.length; i++) {
        const position = fixtures[i].position;
        if (!position.available || position.z === null) continue;
        if (count === 0) { minZ = position.z; maxZ = position.z; }
        else { if (position.z < minZ) minZ = position.z; if (position.z > maxZ) maxZ = position.z; }
        count++;
    }
    const midZ = (minZ + maxZ) / 2;

    for (let i = 0; i < targets.length; i++) {
        const target = targets[i];
        let calibration: ABEPositionCalibration | undefined;
        for (let c = 0; c < calibrations.length; c++) {
            if (calibrations[c].fixtureNumber === target.fixtureNumber) { calibration = calibrations[c].calibration; break; }
        }
        if (calibration === undefined) continue;
        const position = ResolveCalibratedPosition(target, calibration, count === 0 ? undefined : minZ, count === 0 ? undefined : midZ, count === 0 ? undefined : maxZ);
        fixtureValues.push({ fixtureNumber: target.fixtureNumber, pan: position.pan, tilt: position.tilt });
        if (valueCommand !== "") valueCommand += "; ";
        valueCommand += "Fixture " + String(target.fixtureNumber) + "; Attribute \"Pan\" At " + FormatNumber(position.pan) + "; Attribute \"Tilt\" At " + FormatNumber(position.tilt);
    }

    const finalSelection = BuildFixtureSelection(fixtures);
    return { key: definition.key, name: definition.name, selectionCommand: "ClearAll", fixtureValues, finalSelectionCommand: finalSelection, valueCommand: valueCommand === "" ? finalSelection : valueCommand + "; " + finalSelection, storeCommand: "Store Preset 2." + String(presetNumber) + ' "' + EscapeCommandString(definition.name) + '" /Merge /NoConfirmation', clearCommand: "ClearAll" };
}
