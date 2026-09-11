import { ABEDiscoveredPatch } from "../Fixtures/Discovery";
import { ABEZone } from "../Core/Zones";
import { GROUP_ROLE_GRID, GROUP_ROLE_LINEAR, GROUP_ROLE_EVEN, GROUP_ROLE_ODD, GetZoneGroupNumber } from "../Groups/Numbers";
import {
    PRESET_POSITION_STRAIGHT_LOW,
    PRESET_POSITION_STRAIGHT_MID,
    PRESET_POSITION_STRAIGHT_UP,
    PRESET_POSITION_FAN_IN,
    PRESET_POSITION_FAN_OUT,
    PRESET_POSITION_CENTER,
    PRESET_POSITION_X,
    PRESET_POSITION_FAN_3,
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
export const POSITION_MACRO_NUMBER = 1;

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

function StorePreset(lines: ABEPositionMacroLine[], number: number, name: string): void {
    AddLine(lines, "Store Preset 2." + String(number) + ' "' + EscapeCommandString(name) + '" /Merge /NoConfirmation');
}

function StoreTemporaryPreset(lines: ABEPositionMacroLine[], number: number): void {
    AddLine(lines, "Store Preset 2." + String(number) + " /Merge /NoConfirmation");
}

function SelectGroupPair(lines: ABEPositionMacroLine[], zone: ABEZone): void {
    AddLine(lines, "Group " + String(GetZoneGroupNumber(zone, GROUP_ROLE_LINEAR)));
    AddLine(lines, "Group " + String(GetZoneGroupNumber(zone, GROUP_ROLE_GRID)));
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

    // Build the exact native MA3 pan states used by Position Wizard.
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

    // STRAIGHT LOW
    SelectGroupPair(lines, zone);
    AddLine(lines, "At Preset 2.\"" + ABE_REFERENCE_PRESET_DOWN + "\"");
    AddLine(lines, "Attribute \"Pan\" At Preset 2." + String(tempLowPan));
    StorePreset(lines, GetGlobalPositionPresetNumber(PRESET_POSITION_STRAIGHT_LOW), "STRAIGHT LOW");

    // STRAIGHT MID
    SelectGroupPair(lines, zone);
    AddLine(lines, "At Preset 2.\"" + ABE_REFERENCE_PRESET_MID + "\"");
    AddLine(lines, "Attribute \"Pan\" At Preset 2." + String(tempLowPan));
    StorePreset(lines, GetGlobalPositionPresetNumber(PRESET_POSITION_STRAIGHT_MID), "STRAIGHT MID");

    // STRAIGHT UP
    SelectGroupPair(lines, zone);
    AddLine(lines, "At Preset 2.\"" + ABE_REFERENCE_PRESET_UP + "\"");
    AddLine(lines, "Attribute \"Pan\" At Preset 2." + String(tempLowPan));
    StorePreset(lines, GetGlobalPositionPresetNumber(PRESET_POSITION_STRAIGHT_UP), "STRAIGHT UP");

    // FAN OUT
    SelectGroupPair(lines, zone);
    AddLine(lines, "At Preset 2.\"" + ABE_REFERENCE_PRESET_MID + "\"");
    AddLine(lines, "Attribute \"Pan\" At Preset 2." + String(tempFanOutPan));
    StorePreset(lines, GetGlobalPositionPresetNumber(PRESET_POSITION_FAN_OUT), "FAN OUT");

    // FAN IN
    SelectGroupPair(lines, zone);
    AddLine(lines, "At Preset 2.\"" + ABE_REFERENCE_PRESET_MID + "\"");
    AddLine(lines, "Attribute \"Pan\" At Preset 2." + String(tempFanInPan));
    StorePreset(lines, GetGlobalPositionPresetNumber(PRESET_POSITION_FAN_IN), "FAN IN");

    // CENTER
    SelectGroupPair(lines, zone);
    AddLine(lines, "At Preset 2.\"" + ABE_REFERENCE_PRESET_MID + "\"");
    AddLine(lines, "Attribute \"Pan\" At Absolute Physical 0");
    StorePreset(lines, GetGlobalPositionPresetNumber(PRESET_POSITION_CENTER), "CENTER");

    // X: the Position Wizard's alternating EVEN / ODD pan state.
    SelectGroupPair(lines, zone);
    AddLine(lines, "At Preset 2.\"" + ABE_REFERENCE_PRESET_MID + "\"");
    AddLine(lines, "Attribute \"Pan\" At Preset 2." + String(tempXPan));
    StorePreset(lines, GetGlobalPositionPresetNumber(PRESET_POSITION_X), "X");

    // 3 FAN: same native construction as the final Position Wizard step.
    SelectGroupPair(lines, zone);
    AddLine(lines, "At Preset 2.\"" + ABE_REFERENCE_PRESET_MID + "\"");
    AddLine(lines, "Attribute \"Pan\" At Preset 2." + String(tempFanInPan));
    AddLine(lines, "Grid \"Rotate\" \"Right\"");
    AddLine(lines, "Attribute \"Tilt\" At Absolute Physical (High Tilt) Thru (Mid Tilt)");
    StorePreset(lines, GetGlobalPositionPresetNumber(PRESET_POSITION_FAN_3), "3 FAN");

    AddLine(lines, "Delete Preset 2." + String(tempLowPan) + " Thru " + String(tempXPan));
    AddLine(lines, "ClearAll");
}

function BuildPositionMacroLines(discovery: ABEDiscoveredPatch): ABEPositionMacroLine[] {
    const lines: ABEPositionMacroLine[] = [];

    AddLine(lines, "ClearAll");
    AddLine(lines, "Delete Preset 2.1 Thru 2.8");
    AddLine(lines, "SetUserVariable ABE_Pos_MinPanBase 0");
    AddLine(lines, "SetUserVariable ABE_Pos_MaxPan (Max Pan)");
    AddLine(lines, "SetUserVariable ABE_Pos_MinPan -$ABE_Pos_MaxPan$ABE_Pos_MinPanBase");

    // The reference presets provide the straight Tilt calibration. MA3 evaluates
    // High Tilt / Mid Tilt for the currently selected fixture type when 3 FAN runs.
    AddLine(lines, "SetUserVariable ABE_Pos_HighTilt -(High Tilt)");
    AddLine(lines, "SetUserVariable ABE_Pos_MidTilt -(Mid Tilt)");
    AddLine(lines, "SetUserVariable ABE_Pos_LowTilt -(Low Tilt)");

    for (let z = 0; z < discovery.zones.length; z++) {
        BuildZoneContribution(lines, discovery.zones[z].zone);
    }

    AddLine(lines, "ClearAll");
    return lines;
}

export function BuildPositionMacroPlan(discovery: ABEDiscoveredPatch): ABEPositionMacroPlan {
    return {
        discovery,
        macroNumber: POSITION_MACRO_NUMBER,
        name: "ABE BUILD GLOBAL POSITIONS",
        lines: BuildPositionMacroLines(discovery),
    };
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
        if (plan.lines[i].wait !== undefined) {
            commands.push("Set Macro " + String(plan.macroNumber) + "." + String(lineNumber) + ' Property "Wait" ' + String(plan.lines[i].wait));
        }
    }

    return commands;
}

export function CreatePositionMacro(plan: ABEPositionMacroPlan): boolean {
    const commands = BuildPositionMacroCreationCommands(plan);
    Echo("[ABE] MACRO BUILD -> " + plan.name + " (#" + String(plan.macroNumber) + ")");

    for (let i = 0; i < commands.length; i++) {
        try {
            Cmd(commands[i]);
            Echo("[ABE] MACRO OK -> " + commands[i]);
        } catch (err) {
            Echo("[ABE] MACRO ERROR -> " + commands[i]);
            return false;
        }
    }
    return true;
}

export function BuildAndCreatePositionMacro(discovery: ABEDiscoveredPatch): boolean {
    return CreatePositionMacro(BuildPositionMacroPlan(discovery));
}
