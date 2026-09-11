import { ABEZone } from "../Core/Zones";
import { GROUP_ROLE_GRID, GROUP_ROLE_LINEAR, GROUP_ROLE_EVEN, GROUP_ROLE_ODD, GetZoneGroupNumber } from "../Groups/Numbers";
import { PRESET_POSITION_DOWN, PRESET_POSITION_MID, PRESET_POSITION_UP, PRESET_POSITION_FAN_IN, PRESET_POSITION_FAN_OUT, PRESET_POSITION_TEMP_START, PRESET_POSITION_TEMP_END, GetZonePresetNumber } from "./Numbers";

export interface ABEPositionMacroLine { command: string; wait?: number; }
export interface ABEPositionMacroPlan { zone: ABEZone; macroNumber: number; name: string; lines: ABEPositionMacroLine[]; }

const MACRO_WAIT = 0.05;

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

function AddLine(lines: ABEPositionMacroLine[], command: string): void {
    lines.push({ command, wait: MACRO_WAIT });
}

function StorePreset(lines: ABEPositionMacroLine[], number: number, name: string): void {
    AddLine(lines, "Store Preset 2." + String(number) + ' "' + EscapeCommandString(name) + '" /Overwrite /NoConfirmation');
}

function StoreTemporaryPreset(lines: ABEPositionMacroLine[], number: number): void {
    AddLine(lines, "Store Preset 2." + String(number) + " /Merge /NoConfirmation");
}

function SelectGroupPair(lines: ABEPositionMacroLine[], zone: ABEZone): void {
    AddLine(lines, "Group " + String(GetZoneGroupNumber(zone, GROUP_ROLE_LINEAR)));
    AddLine(lines, "Group " + String(GetZoneGroupNumber(zone, GROUP_ROLE_GRID)));
}

function BuildPositionMacroLines(zone: ABEZone): ABEPositionMacroLine[] {
    const lines: ABEPositionMacroLine[] = [];

    const tempLowPan = zone.start + PRESET_POSITION_TEMP_START;
    const tempFanOutPan = tempLowPan + 1;
    const tempFanInPan = tempLowPan + 2;
    const tempXPan = zone.start + PRESET_POSITION_TEMP_END;

    const down = GetZonePresetNumber(zone, PRESET_POSITION_DOWN);
    const mid = GetZonePresetNumber(zone, PRESET_POSITION_MID);
    const up = GetZonePresetNumber(zone, PRESET_POSITION_UP);
    const fanIn = GetZonePresetNumber(zone, PRESET_POSITION_FAN_IN);
    const fanOut = GetZonePresetNumber(zone, PRESET_POSITION_FAN_OUT);

    const linear = GetZoneGroupNumber(zone, GROUP_ROLE_LINEAR);
    const grid = GetZoneGroupNumber(zone, GROUP_ROLE_GRID);
    const even = GetZoneGroupNumber(zone, GROUP_ROLE_EVEN);
    const odd = GetZoneGroupNumber(zone, GROUP_ROLE_ODD);

    // This is intentionally a direct translation of the proven Position Wizard recipe.
    // Do not replace these Attribute ... At Absolute Physical commands with Pan=/Tilt=.
    AddLine(lines, "ClearAll");
    AddLine(lines, "SetUserVariable ABE_Pos_MinPanBase 0");
    AddLine(lines, "SetUserVariable ABE_Pos_MaxPan (Max Pan)");
    AddLine(lines, "SetUserVariable ABE_Pos_MinPan -$ABE_Pos_MaxPan$ABE_Pos_MinPanBase");
    AddLine(lines, "SetUserVariable ABE_Pos_HighTilt -(High Tilt)");
    AddLine(lines, "SetUserVariable ABE_Pos_MidTilt -(Mid Tilt)");
    AddLine(lines, "SetUserVariable ABE_Pos_LowTilt -(Low Tilt)");

    // LOW pan building.
    AddLine(lines, "Group " + String(linear));
    AddLine(lines, "Group " + String(grid));
    AddLine(lines, "Attribute \"Pan\" At Absolute Physical $ABE_Pos_MinPanBase");
    AddLine(lines, "Attribute \"Tilt\" At Absolute Physical $ABE_Pos_LowTilt");
    StoreTemporaryPreset(lines, tempLowPan);

    AddLine(lines, "Attribute \"Pan\" At Absolute Physical $ABE_Pos_MaxPan Thru $ABE_Pos_MinPan");
    StoreTemporaryPreset(lines, tempFanOutPan);

    AddLine(lines, "Attribute \"Pan\" At Absolute Physical $ABE_Pos_MinPan Thru $ABE_Pos_MaxPan");
    StoreTemporaryPreset(lines, tempFanInPan);

    // EVEN / ODD pan state used by the Wizard for the alternating pan variant.
    AddLine(lines, "Group " + String(even));
    AddLine(lines, "Attribute \"Pan\" At Absolute Physical $ABE_Pos_MaxPan");
    AddLine(lines, "Group " + String(odd));
    AddLine(lines, "Attribute \"Pan\" At Absolute Physical $ABE_Pos_MinPan");
    StoreTemporaryPreset(lines, tempXPan);

    // LOW -> DOWN: set Tilt, then apply ONLY Pan from the temporary preset.
    // This mirrors the Wizard's Attribute \"Pan\" At #... pattern and prevents the
    // temporary preset from overwriting Tilt.
    SelectGroupPair(lines, zone);
    AddLine(lines, "Attribute \"Tilt\" At Absolute Physical $ABE_Pos_LowTilt");
    AddLine(lines, "Attribute \"Pan\" At Preset 2." + String(tempLowPan));
    StorePreset(lines, down, "DOWN");

    // MID variants are built from the same four low-level Pan states.
    SelectGroupPair(lines, zone);
    AddLine(lines, "Attribute \"Tilt\" At Absolute Physical $ABE_Pos_MidTilt");
    AddLine(lines, "Attribute \"Pan\" At Preset 2." + String(tempLowPan));
    StorePreset(lines, mid, "MID");

    SelectGroupPair(lines, zone);
    AddLine(lines, "Attribute \"Tilt\" At Absolute Physical $ABE_Pos_HighTilt");
    AddLine(lines, "Attribute \"Pan\" At Preset 2." + String(tempLowPan));
    StorePreset(lines, up, "UP");

    // FAN OUT / FAN IN: exactly the two Pan range states created above.
    SelectGroupPair(lines, zone);
    AddLine(lines, "Attribute \"Tilt\" At Absolute Physical $ABE_Pos_MidTilt");
    AddLine(lines, "Attribute \"Pan\" At Preset 2." + String(tempFanOutPan));
    StorePreset(lines, fanOut, "FAN OUT");

    SelectGroupPair(lines, zone);
    AddLine(lines, "Attribute \"Tilt\" At Absolute Physical $ABE_Pos_MidTilt");
    AddLine(lines, "Attribute \"Pan\" At Preset 2." + String(tempFanInPan));
    StorePreset(lines, fanIn, "FAN IN");

    AddLine(lines, "Delete Preset 2." + String(tempLowPan) + " Thru " + String(tempXPan));
    AddLine(lines, "ClearAll");

    return lines;
}

export function BuildPositionMacroPlan(zone: ABEZone): ABEPositionMacroPlan {
    return {
        zone,
        macroNumber: zone.start,
        name: "ABE BUILD POS " + zone.key,
        lines: BuildPositionMacroLines(zone),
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

export function BuildAndCreatePositionMacro(zone: ABEZone): boolean {
    return CreatePositionMacro(BuildPositionMacroPlan(zone));
}
