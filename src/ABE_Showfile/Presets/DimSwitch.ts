import { ABEZone } from "../Core/Zones";
import { BuildCueFadeCommands } from "./FadeSettings";
import { PRESET_DIMMER_GLOBAL_FULL, PRESET_DIMMER_GLOBAL_OFF } from "./Numbers";

/*
 * Dimmer switch of a zone (DIM FX layout only): one sequence with two cues, like the old show's "Group X INT On":
 * cue 1 "ON" = the zone's group at Dimmer FULL, cue 2 "OFF" = the same group at Dimmer OFF (Go+ steps ON -> OFF -> ON).
 * Standard recipe lines (verified form of the colour picker sequences): `Store Sequence N Cue c Part 1.<line>`,
 * `Assign Group`, `Assign Preset 1.<n>`. Number: zone.start + 190 (free: effects 200+, colours 400+).
 */

export const DIM_SWITCH_SEQUENCE_OFFSET = 190;

export function GetDimSwitchSequenceNumber(zone: ABEZone): number {
    return zone.start + DIM_SWITCH_SEQUENCE_OFFSET;
}

export function BuildDimSwitchCommands(zone: ABEZone, groups: number[], cueFade: number | null = null): string[] {
    const sequence = GetDimSwitchSequenceNumber(zone);
    const commands: string[] = ["ClearAll"];
    const cues = [PRESET_DIMMER_GLOBAL_FULL, PRESET_DIMMER_GLOBAL_OFF];

    for (let c = 0; c < cues.length; c++) {
        for (let g = 0; g < groups.length; g++) {
            const line = "Sequence " + String(sequence) + " Cue " + String(c + 1) + " Part 1." + String(g + 1);
            commands.push("Store " + line + " /Overwrite /NoConfirm");
            commands.push("Assign Group " + String(groups[g]) + " At " + line);
            commands.push("Assign Preset 1." + String(cues[c]) + " At " + line);
        }
    }
    const fadeCommands = BuildCueFadeCommands(sequence, cues.length, cueFade);
    for (let f = 0; f < fadeCommands.length; f++) commands.push(fadeCommands[f]);
    commands.push("Label Sequence " + String(sequence) + " Cue 1 \"ON\"");
    commands.push("Label Sequence " + String(sequence) + " Cue 2 \"OFF\"");
    commands.push("Label Sequence " + String(sequence) + " \"" + zone.key + " Dimmer\"");
    commands.push("Cook Sequence " + String(sequence) + " /Overwrite /NoConfirm");
    commands.push("ClearAll");
    return commands;
}
