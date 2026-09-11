import { ABEDiscoveredPatch } from "../Fixtures/Discovery";
import { ABEZone } from "../Core/Zones";
import { GROUP_ROLE_GRID, GROUP_ROLE_LINEAR, GROUP_ROLE_EVEN, GROUP_ROLE_ODD, GetZoneGroupNumber } from "../Groups/Numbers";
import {
    PRESET_POSITION_STRAIGHT_LOW,
    PRESET_POSITION_STRAIGHT_MID,
    PRESET_POSITION_STRAIGHT_UP,
    PRESET_POSITION_FAN_IN_LOW,
    PRESET_POSITION_FAN_IN_MID,
    PRESET_POSITION_FAN_IN_HIGH,
    PRESET_POSITION_FAN_OUT_LOW,
    PRESET_POSITION_FAN_OUT_MID,
    PRESET_POSITION_FAN_OUT_HIGH,
    PRESET_POSITION_CENTER_LOW,
    PRESET_POSITION_CENTER_MID,
    PRESET_POSITION_CENTER_HIGH,
    PRESET_POSITION_X_LOW,
    PRESET_POSITION_X_MID,
    PRESET_POSITION_X_HIGH,
    PRESET_POSITION_FAN_3_LOW,
    PRESET_POSITION_FAN_3_MID,
    PRESET_POSITION_FAN_3_HIGH,
    PRESET_POSITION_BACKLIGHT,
    PRESET_POSITION_BACKLIGHT_2,
    PRESET_POSITION_SPECIAL_1,
    PRESET_POSITION_SPECIAL_2,
    PRESET_POSITION_TEMP_START,
    PRESET_POSITION_TEMP_END,
    GetGlobalPositionPresetNumber,
} from "./Numbers";
import {
    ABE_REFERENCE_PRESET_DOWN,
    ABE_REFERENCE_PRESET_MID,
    ABE_REFERENCE_PRESET_UP,
} from "./PositionCalibrationRuntime";

export interface ABEPositionMacroLine { command: string; wait?: number; }
export interface ABEPositionMacroPlan { discovery: ABEDiscoveredPatch; macroNumber: number; name: string; lines: ABEPositionMacroLine[]; }

const MACRO_WAIT = 0.05;
export const POSITION_MACRO_NUMBER = 1000;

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

function AddLine(lines: ABEPositionMacroLine[], command: string): void { lines.push({ command, wait: MACRO_WAIT }); }
function StorePreset(lines: ABEPositionMacroLine[], number: number, name: string): void { AddLine(lines, "Store Preset 2." + String(number) + ' "' + EscapeCommandString(name) + '" /Merge /NoConfirmation'); }
function StoreTemporaryPreset(lines: ABEPositionMacroLine[], number: number): void { AddLine(lines, "Store Preset 2." + String(number) + " /Merge /NoConfirmation"); }
function StoreEmptyPreset(lines: ABEPositionMacroLine[], number: number, name: string): void { AddLine(lines, "ClearAll"); StorePreset(lines, number, name); }

function SelectGroupPair(lines: ABEPositionMacroLine[], zone: ABEZone): void {
    AddLine(lines, "Group " + String(GetZoneGroupNumber(zone, GROUP_ROLE_LINEAR)));
    AddLine(lines, "Group " + String(GetZoneGroupNumber(zone, GROUP_ROLE_GRID)));
}

function BuildHeightPosition(
    lines: ABEPositionMacroLine[],
    zone: ABEZone,
    referencePreset: string,
    panPreset: number,
    globalPreset: number,
    name: string,
): void {
    SelectGroupPair(lines, zone);
    AddLine(lines, "At Preset 2.\"" + referencePreset + "\"");
    AddLine(lines, "Attribute \"Pan\" At Preset 2." + String(panPreset));
    StorePreset(lines, GetGlobalPositionPresetNumber(globalPreset), name);
}

function BuildCenter(
    lines: ABEPositionMacroLine[],
    zone: ABEZone,
    referencePreset: string,
    globalPreset: number,
    name: string,
): void {
    /* CENTER means every selected fixture points at the same stage-center point. */
    SelectGroupPair(lines, zone);
    AddLine(lines, "At Preset 2.\"" + referencePreset + "\"");
    AddLine(lines, "Attribute \"Pan\" At Absolute Physical 0");
    StorePreset(lines, GetGlobalPositionPresetNumber(globalPreset), name);
}

function BuildFan(
    lines: ABEPositionMacroLine[],
    zone: ABEZone,
    referencePreset: string,
    panPreset: number,
    globalPreset: number,
    name: string,
): void {
    SelectGroupPair(lines, zone);
    AddLine(lines, "At Preset 2.\"" + referencePreset + "\"");
    AddLine(lines, "Attribute \"Pan\" At Preset 2." + String(panPreset));
    StorePreset(lines, GetGlobalPositionPresetNumber(globalPreset), name);
}

function BuildX(
    lines: ABEPositionMacroLine[],
    zone: ABEZone,
    referencePreset: string,
    panPreset: number,
    globalPreset: number,
    name: string,
): void {
    SelectGroupPair(lines, zone);
    AddLine(lines, "At Preset 2.\"" + referencePreset + "\"");
    AddLine(lines, "Attribute \"Pan\" At Preset 2." + String(panPreset));
    StorePreset(lines, GetGlobalPositionPresetNumber(globalPreset), name);
}

function BuildThreeFan(
    lines: ABEPositionMacroLine[],
    zone: ABEZone,
    globalPreset: number,
    name: string,
    tiltRange: string,
): void {
    /* Native Position Wizard pattern: fan pan state -> rotate grid -> tilt sweep. */
    SelectGroupPair(lines, zone);
    AddLine(lines, "At Preset 2.\"" + ABE_REFERENCE_PRESET_MID + "\"");
    AddLine(lines, "Attribute \"Pan\" At Preset 2." + String(zone.start + PRESET_POSITION_TEMP_START + 2));
    AddLine(lines, "Grid \"Rotate\" \"Right\"");
    AddLine(lines, "Attribute \"Tilt\" At Absolute Physical " + tiltRange);
    StorePreset(lines, GetGlobalPositionPresetNumber(globalPreset), name);
}

function BuildZoneContribution(lines: ABEPositionMacroLine[], zone: ABEZone): void {
    if (zone.fixtures.length === 0) return;

    const tempLowPan = zone.start + PRESET_POSITION_TEMP_START;
    const tempFanOutPan = tempLowPan + 1;
    const tempFanInPan = tempLowPan + 2;
    const tempXPan = zone.start + PRESET_POSITION_TEMP_END;

    const linear = GetZoneGroupNumber(zone, GROUP_ROLE_LINEAR);
    const grid = GetZoneGroupNumber(zone, GROUP_ROLE_GRID);
    const even = GetZoneGroupNumber(zone, GROUP_ROLE_EVEN);
    const odd = GetZoneGroupNumber(zone, GROUP_ROLE_ODD);

    AddLine(lines, "ClearAll");
    AddLine(lines, "Group " + String(linear));
    AddLine(lines, "Group " + String(grid));
    AddLine(lines, "Attribute \"Pan\" At Absolute Physical $ABE_Pos_MinPanBase");
    StoreTemporaryPreset(lines, tempLowPan);
    AddLine(lines, "Attribute \"Pan\" At Absolute Physical $ABE_Pos_MaxPan Thru $ABE_Pos_MinPan");
    StoreTemporaryPreset(lines, tempFanOutPan);
    AddLine(lines, "Attribute \"Pan\" At Absolute Physical $ABE_Pos_MinPan Thru $ABE_Pos_MaxPan");
    StoreTemporaryPreset(lines, tempFanInPan);

    AddLine(lines, "Group " + String(even));
    AddLine(lines, "Attribute \"Pan\" At Absolute Physical $ABE_Pos_MaxPan");
    AddLine(lines, "Group " + String(odd));
    AddLine(lines, "Attribute \"Pan\" At Absolute Physical $ABE_Pos_MinPan");
    StoreTemporaryPreset(lines, tempXPan);

    BuildHeightPosition(lines, zone, ABE_REFERENCE_PRESET_DOWN, tempLowPan, PRESET_POSITION_STRAIGHT_LOW, "STRAIGHT LOW");
    BuildHeightPosition(lines, zone, ABE_REFERENCE_PRESET_MID, tempLowPan, PRESET_POSITION_STRAIGHT_MID, "STRAIGHT MID");
    BuildHeightPosition(lines, zone, ABE_REFERENCE_PRESET_UP, tempLowPan, PRESET_POSITION_STRAIGHT_UP, "STRAIGHT HIGH");

    BuildFan(lines, zone, ABE_REFERENCE_PRESET_DOWN, tempFanInPan, PRESET_POSITION_FAN_IN_LOW, "FAN IN LOW");
    BuildFan(lines, zone, ABE_REFERENCE_PRESET_MID, tempFanInPan, PRESET_POSITION_FAN_IN_MID, "FAN IN MID");
    BuildFan(lines, zone, ABE_REFERENCE_PRESET_UP, tempFanInPan, PRESET_POSITION_FAN_IN_HIGH, "FAN IN HIGH");

    BuildFan(lines, zone, ABE_REFERENCE_PRESET_DOWN, tempFanOutPan, PRESET_POSITION_FAN_OUT_LOW, "FAN OUT LOW");
    BuildFan(lines, zone, ABE_REFERENCE_PRESET_MID, tempFanOutPan, PRESET_POSITION_FAN_OUT_MID, "FAN OUT MID");
    BuildFan(lines, zone, ABE_REFERENCE_PRESET_UP, tempFanOutPan, PRESET_POSITION_FAN_OUT_HIGH, "FAN OUT HIGH");

    BuildCenter(lines, zone, ABE_REFERENCE_PRESET_DOWN, PRESET_POSITION_CENTER_LOW, "CENTER LOW");
    BuildCenter(lines, zone, ABE_REFERENCE_PRESET_MID, PRESET_POSITION_CENTER_MID, "CENTER MID");
    BuildCenter(lines, zone, ABE_REFERENCE_PRESET_UP, PRESET_POSITION_CENTER_HIGH, "CENTER HIGH");

    BuildX(lines, zone, ABE_REFERENCE_PRESET_DOWN, tempXPan, PRESET_POSITION_X_LOW, "X LOW");
    BuildX(lines, zone, ABE_REFERENCE_PRESET_MID, tempXPan, PRESET_POSITION_X_MID, "X MID");
    BuildX(lines, zone, ABE_REFERENCE_PRESET_UP, tempXPan, PRESET_POSITION_X_HIGH, "X HIGH");

    BuildThreeFan(lines, zone, PRESET_POSITION_FAN_3_LOW, "3 FAN LOW", "$ABE_Pos_MidTilt Thru $ABE_Pos_LowTilt");
    BuildThreeFan(lines, zone, PRESET_POSITION_FAN_3_MID, "3 FAN MID", "$ABE_Pos_HighTilt Thru $ABE_Pos_MidTilt");
    BuildThreeFan(lines, zone, PRESET_POSITION_FAN_3_HIGH, "3 FAN HIGH", "$ABE_Pos_HighTilt Thru $ABE_Pos_LowTilt");

    /* Backlight and Special are intentional empty extension slots. */
    StoreEmptyPreset(lines, GetGlobalPositionPresetNumber(PRESET_POSITION_BACKLIGHT), "BACKLIGHT");
    StoreEmptyPreset(lines, GetGlobalPositionPresetNumber(PRESET_POSITION_BACKLIGHT_2), "BACKLIGHT 2");
    StoreEmptyPreset(lines, GetGlobalPositionPresetNumber(PRESET_POSITION_SPECIAL_1), "SPECIAL 1");
    StoreEmptyPreset(lines, GetGlobalPositionPresetNumber(PRESET_POSITION_SPECIAL_2), "SPECIAL 2");

    AddLine(lines, "Delete Preset 2." + String(tempLowPan) + " Thru " + String(tempXPan));
    AddLine(lines, "ClearAll");
}

function BuildPositionMacroLines(discovery: ABEDiscoveredPatch): ABEPositionMacroLine[] {
    const lines: ABEPositionMacroLine[] = [];
    AddLine(lines, "ClearAll");
    AddLine(lines, "Delete Preset 2.1 Thru 2.22");
    AddLine(lines, "SetUserVariable ABE_Pos_MinPanBase 0");
    AddLine(lines, "SetUserVariable ABE_Pos_MaxPan (Max Pan)");
    AddLine(lines, "SetUserVariable ABE_Pos_MinPan -$ABE_Pos_MaxPan$ABE_Pos_MinPanBase");
    AddLine(lines, "SetUserVariable ABE_Pos_HighTilt -(High Tilt)");
    AddLine(lines, "SetUserVariable ABE_Pos_MidTilt -(Mid Tilt)");
    AddLine(lines, "SetUserVariable ABE_Pos_LowTilt -(Low Tilt)");

    for (let z = 0; z < discovery.zones.length; z++) BuildZoneContribution(lines, discovery.zones[z].zone);

    AddLine(lines, "ClearAll");
    return lines;
}

export function BuildPositionMacroPlan(discovery: ABEDiscoveredPatch): ABEPositionMacroPlan {
    return { discovery, macroNumber: POSITION_MACRO_NUMBER, name: "ABE BUILD GLOBAL POSITIONS", lines: BuildPositionMacroLines(discovery) };
}

function QuoteMacroCommand(command: string): string {
    let result = "'";
    for (let i = 0; i < command.length; i++) result += command.charAt(i) === "'" ? "''" : command.charAt(i);
    return result + "'";
}

export function BuildPositionMacroCreationCommands(plan: ABEPositionMacroPlan): string[] {
    const commands: string[] = [];
    commands.push("Store Macro " + String(plan.macroNumber) + " /Overwrite");
    commands.push("Label Macro " + String(plan.macroNumber) + ' "' + EscapeCommandString(plan.name) + '"');
    for (let i = 0; i < plan.lines.length; i++) {
        const lineNumber = i + 1;
        commands.push("Store Macro " + String(plan.macroNumber) + "." + String(lineNumber));
        commands.push("Set Macro " + String(plan.macroNumber) + "." + String(lineNumber) + ' Property "Command" ' + QuoteMacroCommand(plan.lines[i].command));
        if (plan.lines[i].wait !== undefined) commands.push("Set Macro " + String(plan.macroNumber) + "." + String(lineNumber) + ' Property "Wait" ' + String(plan.lines[i].wait));
    }
    return commands;
}

export function CreatePositionMacro(plan: ABEPositionMacroPlan): boolean {
    const commands = BuildPositionMacroCreationCommands(plan);
    Echo("[ABE] MACRO BUILD -> " + plan.name + " (#" + String(plan.macroNumber) + ")");
    for (let i = 0; i < commands.length; i++) {
        try { Cmd(commands[i]); Echo("[ABE] MACRO OK -> " + commands[i]); }
        catch (err) { Echo("[ABE] MACRO ERROR -> " + commands[i]); return false; }
    }
    return true;
}

export function BuildAndCreatePositionMacro(discovery: ABEDiscoveredPatch): boolean {
    return CreatePositionMacro(BuildPositionMacroPlan(discovery));
}
