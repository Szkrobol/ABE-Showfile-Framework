import { ABEDiscoveredPatch, ABEDiscoveredZone } from "../Fixtures/Discovery";
import { ABEZone } from "../Core/Zones";
import {
    GROUP_ROLE_MASTER,
    GROUP_ROLE_FIX_ODD,
    GROUP_ROLE_FIX_EVEN,
    GROUP_ROLE_ODD,
    GROUP_ROLE_EVEN,
    GetZoneGroupNumber,
} from "../Groups/Numbers";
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
} from "./Numbers";

export interface ABEPositionMacroLine { command: string; wait?: number; }
export interface ABEPositionMacroPlan { discovery: ABEDiscoveredPatch; macroNumber: number; name: string; lines: ABEPositionMacroLine[]; }

const MACRO_WAIT = 0.05;
export const POSITION_MACRO_NUMBER = 1000;

function EscapeCommandString(value: string): string {
    let result = "";
    for (let i = 0; i < value.length; i++) {
        const c = value.charAt(i);
        if (c === "\\") result += "\\\\";
        else if (c === '"') result += '\\"';
        else result += c;
    }
    return result;
}

function AddLine(lines: ABEPositionMacroLine[], command: string): void {
    lines.push({ command, wait: MACRO_WAIT });
}

function StorePreset(lines: ABEPositionMacroLine[], number: number, name: string, overwrite: boolean = false): void {
    AddLine(
        lines,
        "Store Preset 2." + String(number) + ' "' + EscapeCommandString(name) + '" ' +
        (overwrite ? "/Overwrite" : "/Merge") + " /NoConfirmation",
    );
}

function StoreTemporaryPreset(lines: ABEPositionMacroLine[], number: number): void {
    AddLine(lines, "Store Preset 2." + String(number) + " /Merge /NoConfirmation");
}

function StoreEmptyPreset(lines: ABEPositionMacroLine[], number: number, name: string): void {
    AddLine(lines, "ClearAll");
    StorePreset(lines, number, name, true);
}

/**
 * Position programming always uses physical fixture heads.
 * Multi-instance zones use FIX ODD + FIX EVEN; normal zones use MASTER.
 */
function SelectPositionMaster(lines: ABEPositionMacroLine[], zone: ABEZone, multiInstance: boolean): void {
    if (multiInstance) {
        AddLine(lines, "Group " + String(GetZoneGroupNumber(zone, GROUP_ROLE_FIX_ODD)) + " + Group " + String(GetZoneGroupNumber(zone, GROUP_ROLE_FIX_EVEN)));
    }
    else {
        AddLine(lines, "Group " + String(GetZoneGroupNumber(zone, GROUP_ROLE_MASTER)));
    }
}

function IsMultiInstanceZone(discoveredZone: ABEDiscoveredZone): boolean {
    for (let i = 0; i < discoveredZone.fixtures.length; i++) {
        if (discoveredZone.fixtures[i].profile.multiInstance) return true;
    }
    return false;
}

function BuildFan(
    lines: ABEPositionMacroLine[],
    zone: ABEZone,
    multiInstance: boolean,
    straightPreset: number,
    panPreset: number,
    globalPreset: number,
    name: string,
): void {
    SelectPositionMaster(lines, zone, multiInstance);
    AddLine(lines, "At Preset 2." + String(straightPreset));
    AddLine(lines, "Attribute \"Pan\" At Preset 2." + String(panPreset));
    StorePreset(lines, globalPreset, name);
}

function BuildCenter(
    lines: ABEPositionMacroLine[],
    zone: ABEZone,
    multiInstance: boolean,
    straightPreset: number,
    globalPreset: number,
    name: string,
): void {
    SelectPositionMaster(lines, zone, multiInstance);
    AddLine(lines, "At Preset 2." + String(straightPreset));
    AddLine(lines, "Attribute \"Pan\" At Preset 2." + String(PRESET_POSITION_CENTER_MID));
    AddLine(lines, "Attribute \"Tilt\" At Preset 2." + String(straightPreset));
    StorePreset(lines, globalPreset, name);
}

function BuildX(
    lines: ABEPositionMacroLine[],
    zone: ABEZone,
    multiInstance: boolean,
    straightPreset: number,
    panPreset: number,
    globalPreset: number,
    name: string,
): void {
    SelectPositionMaster(lines, zone, multiInstance);
    AddLine(lines, "At Preset 2." + String(straightPreset));
    AddLine(lines, "Attribute \"Pan\" At Preset 2." + String(panPreset));
    StorePreset(lines, globalPreset, name);
}

function BuildThreeFan(
    lines: ABEPositionMacroLine[],
    zone: ABEZone,
    multiInstance: boolean,
    straightPreset: number,
    panPreset: number,
    globalPreset: number,
    name: string,
): void {
    SelectPositionMaster(lines, zone, multiInstance);
    AddLine(lines, "At Preset 2." + String(straightPreset));
    AddLine(lines, "Attribute \"Pan\" At Preset 2." + String(panPreset));
    AddLine(lines, "Grid \"Rotate\" \"Right\"");
    AddLine(lines, "Attribute \"Tilt\" At Preset 2." + String(straightPreset));
    StorePreset(lines, globalPreset, name);
}

function BuildZoneContribution(lines: ABEPositionMacroLine[], discoveredZone: ABEDiscoveredZone): void {
    const zone = discoveredZone.zone;
    if (discoveredZone.fixtures.length === 0) return;

    const multiInstance = IsMultiInstanceZone(discoveredZone);
    const tempLowPan = zone.start + PRESET_POSITION_TEMP_START;
    const tempFanInPan = tempLowPan + 1;
    const tempFanOutPan = tempLowPan + 2;
    const tempXPan = zone.start + PRESET_POSITION_TEMP_END;

    const master = GetZoneGroupNumber(zone, GROUP_ROLE_MASTER);
    const fixEven = GetZoneGroupNumber(zone, GROUP_ROLE_FIX_EVEN);
    const fixOdd = GetZoneGroupNumber(zone, GROUP_ROLE_FIX_ODD);

    AddLine(lines, "ClearAll");

    // Normal position source data is generated from the physical fixture selection.
    SelectPositionMaster(lines, zone, multiInstance);
    AddLine(lines, "Attribute \"Pan\" At Absolute Physical $ABE_Pos_MinPanBase");
    StoreTemporaryPreset(lines, tempLowPan);

    SelectPositionMaster(lines, zone, multiInstance);
    AddLine(lines, "Attribute \"Pan\" At Absolute Physical $ABE_Pos_MaxPan Thru $ABE_Pos_MinPan");
    StoreTemporaryPreset(lines, tempFanInPan);

    SelectPositionMaster(lines, zone, multiInstance);
    AddLine(lines, "Attribute \"Pan\" At Absolute Physical $ABE_Pos_MinPan Thru $ABE_Pos_MaxPan");
    StoreTemporaryPreset(lines, tempFanOutPan);

    // X deliberately uses the physical-fixture ODD/EVEN groups.
    // The pixel ODD/EVEN groups must never be used for Pan/Tilt programming.
    if (multiInstance) {
        AddLine(lines, "Group " + String(fixEven));
        AddLine(lines, "Attribute \"Pan\" At Absolute Physical $ABE_Pos_MaxPan");
        AddLine(lines, "Group " + String(fixOdd));
        AddLine(lines, "Attribute \"Pan\" At Absolute Physical $ABE_Pos_MinPan");
    }
    else {
        AddLine(lines, "Group " + String(GetZoneGroupNumber(zone, GROUP_ROLE_EVEN)));
        AddLine(lines, "Attribute \"Pan\" At Absolute Physical $ABE_Pos_MaxPan");
        AddLine(lines, "Group " + String(GetZoneGroupNumber(zone, GROUP_ROLE_ODD)));
        AddLine(lines, "Attribute \"Pan\" At Absolute Physical $ABE_Pos_MinPan");
    }
    StoreTemporaryPreset(lines, tempXPan);

    BuildFan(lines, zone, multiInstance, PRESET_POSITION_STRAIGHT_LOW, tempFanInPan, PRESET_POSITION_FAN_IN_LOW, "FAN IN LOW");
    BuildFan(lines, zone, multiInstance, PRESET_POSITION_STRAIGHT_MID, tempFanInPan, PRESET_POSITION_FAN_IN_MID, "FAN IN MID");
    BuildFan(lines, zone, multiInstance, PRESET_POSITION_STRAIGHT_UP, tempFanInPan, PRESET_POSITION_FAN_IN_HIGH, "FAN IN HIGH");

    BuildFan(lines, zone, multiInstance, PRESET_POSITION_STRAIGHT_LOW, tempFanOutPan, PRESET_POSITION_FAN_OUT_LOW, "FAN OUT LOW");
    BuildFan(lines, zone, multiInstance, PRESET_POSITION_STRAIGHT_MID, tempFanOutPan, PRESET_POSITION_FAN_OUT_MID, "FAN OUT MID");
    BuildFan(lines, zone, multiInstance, PRESET_POSITION_STRAIGHT_UP, tempFanOutPan, PRESET_POSITION_FAN_OUT_HIGH, "FAN OUT HIGH");

    BuildCenter(lines, zone, multiInstance, PRESET_POSITION_STRAIGHT_LOW, PRESET_POSITION_CENTER_LOW, "CENTER LOW");
    BuildCenter(lines, zone, multiInstance, PRESET_POSITION_STRAIGHT_UP, PRESET_POSITION_CENTER_HIGH, "CENTER HIGH");

    BuildX(lines, zone, multiInstance, PRESET_POSITION_STRAIGHT_LOW, tempXPan, PRESET_POSITION_X_LOW, "X LOW");
    BuildX(lines, zone, multiInstance, PRESET_POSITION_STRAIGHT_MID, tempXPan, PRESET_POSITION_X_MID, "X MID");
    BuildX(lines, zone, multiInstance, PRESET_POSITION_STRAIGHT_UP, tempXPan, PRESET_POSITION_X_HIGH, "X HIGH");

    BuildThreeFan(lines, zone, multiInstance, PRESET_POSITION_STRAIGHT_LOW, tempFanInPan, PRESET_POSITION_FAN_3_LOW, "3 FAN LOW");
    BuildThreeFan(lines, zone, multiInstance, PRESET_POSITION_STRAIGHT_MID, tempFanInPan, PRESET_POSITION_FAN_3_MID, "3 FAN MID");
    BuildThreeFan(lines, zone, multiInstance, PRESET_POSITION_STRAIGHT_UP, tempFanInPan, PRESET_POSITION_FAN_3_HIGH, "3 FAN HIGH");

    AddLine(lines, "Delete Preset 2." + String(tempLowPan) + " Thru " + String(tempXPan));
    AddLine(lines, "ClearAll");
}

function BuildPositionMacroLines(discovery: ABEDiscoveredPatch): ABEPositionMacroLine[] {
    const lines: ABEPositionMacroLine[] = [];

    AddLine(lines, "ClearAll");
    AddLine(lines, "Delete Preset 2.4 Thru 2.10");
    AddLine(lines, "Delete Preset 2.12 Thru 2.22");

    AddLine(lines, "SetUserVariable ABE_Pos_MinPanBase 0");
    AddLine(lines, "SetUserVariable ABE_Pos_MaxPan (Max Pan)");
    AddLine(lines, "SetUserVariable ABE_Pos_MinPan -$ABE_Pos_MaxPan$ABE_Pos_MinPanBase");

    for (let z = 0; z < discovery.zones.length; z++) {
        BuildZoneContribution(lines, discovery.zones[z]);
    }

    StoreEmptyPreset(lines, PRESET_POSITION_BACKLIGHT, "BACKLIGHT");
    StoreEmptyPreset(lines, PRESET_POSITION_BACKLIGHT_2, "BACKLIGHT 2");
    StoreEmptyPreset(lines, PRESET_POSITION_SPECIAL_1, "SPECIAL 1");
    StoreEmptyPreset(lines, PRESET_POSITION_SPECIAL_2, "SPECIAL 2");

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
    for (let i = 0; i < command.length; i++) {
        result += command.charAt(i) === "'" ? "''" : command.charAt(i);
    }
    return result + "'";
}

export function BuildPositionMacroCreationCommands(plan: ABEPositionMacroPlan): string[] {
    const commands: string[] = [];
    commands.push("Store Macro " + String(plan.macroNumber) + " /Overwrite");
    commands.push("Label Macro " + String(plan.macroNumber) + ' "' + EscapeCommandString(plan.name) + '"');

    for (let i = 0; i < plan.lines.length; i++) {
        const n = i + 1;
        commands.push("Store Macro " + String(plan.macroNumber) + "." + String(n));
        commands.push(
            "Set Macro " + String(plan.macroNumber) + "." + String(n) +
            ' Property "Command" ' + QuoteMacroCommand(plan.lines[i].command),
        );
        if (plan.lines[i].wait !== undefined) {
            commands.push(
                "Set Macro " + String(plan.macroNumber) + "." + String(n) +
                ' Property "Wait" ' + String(plan.lines[i].wait),
            );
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
        }
        catch (err) {
            Echo("[ABE] MACRO ERROR -> " + commands[i]);
            return false;
        }
    }

    return true;
}

export function BuildAndCreatePositionMacro(discovery: ABEDiscoveredPatch): boolean {
    return CreatePositionMacro(BuildPositionMacroPlan(discovery));
}
