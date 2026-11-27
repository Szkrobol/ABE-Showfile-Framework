import { ABEEffectShapeSpec, EFFECT_PHASE_FROM, GetDimmerEffectShapes, GetEffectRecipeLinePath, GetEffectStepPath } from "./EffectRecipes";
import { GetMoveFxShapes } from "./MoveFx";
import { ABELayoutElement, LayoutLabel, LayoutTile } from "./LayoutEngine";
import { RIG_FX_MACRO_STOP, RIG_FX_SEQUENCE_BASE, SPEED_MASTER_MOVE, PRESET_DIMMER_GLOBAL_FULL, PRESET_DIMMER_GLOBAL_OFF } from "./Numbers";
import { BuildCueFadeCommands } from "./FadeSettings";
import { GetEffectIconKey, GetFxIconOffAppearance, GetFxIconOnAppearance } from "./FxIcons";

/*
 * ABE-T26c (T26b step 5): ALL-RIG effects, layout 16. Several effects on ONE hand-made group of the whole rig ("RIG Group…"), each effect
 * a COMBINATION of a Dimmer shape and a Move shape (two recipe lines of one sequence), without splitting into kinds. All sequences share
 * the one speed master Master 3.3 (MOVE FX master); the optional `moveRate` gives the Move line its own BPM (a different rate value).
 * [HIPOTEZA] two recipe lines on the same group (Dim + Pan/Tilt) are accepted by MA3 and run side by side. [TEST] on the console.
 */

export const RIG_GROUP_PREFIX = "RIG Group";

export interface ABERigFxCombo {
    /* 1..N: sequence = RIG_FX_SEQUENCE_BASE + slot, column in the layout */
    slot: number;
    key: string;
    name: string;
    /* key of a Dimmer shape (GetDimmerEffectShapes) and/or of a Move shape (GetMoveFxShapes); null = that part is absent */
    dim: string | null;
    move: string | null;
    /* optional BPM of the Move line (the Dimmer line keeps its own); absent = the shape's own rate */
    moveRate?: number;
}

export function GetRigFxCombos(): ABERigFxCombo[] {
    return [
        { slot: 1, key: "WAVE_CIRCLE", name: "Wave + Circle", dim: "WAVE", move: "CIRCLE" },
        { slot: 2, key: "CENTER_EIGHT", name: "Center + Eight", dim: "CENTER", move: "EIGHT" },
        { slot: 3, key: "EVENODD_PANSINE", name: "EvenOdd + Pan Sine", dim: "EVEN_ODD", move: "PAN_SINE" },
        { slot: 4, key: "BOUNCE_TILTSINE", name: "Bounce + Tilt Sine", dim: "BOUNCE", move: "TILT_SINE", moveRate: 15 },
        { slot: 5, key: "PUNCH_PANSNAP", name: "Punch + Pan Snap", dim: "PUNCH", move: "PAN_SNAP" },
        { slot: 6, key: "CHASE_FLYOUT", name: "Chase + Fly Out", dim: "CHASE", move: "FLY_OUT", moveRate: 15 },
        { slot: 7, key: "DIM_WAVE", name: "Dim Wave", dim: "WAVE", move: null },
        { slot: 8, key: "MOVE_CIRCLE", name: "Move Circle", dim: null, move: "CIRCLE" },
    ];
}

export function GetRigFxSequenceNumber(slot: number): number {
    return RIG_FX_SEQUENCE_BASE + slot;
}

/* Number of the first group whose name starts with "RIG Group" (case-insensitive), lowest number first; null = none. */
export function FindRigGroup(groups: { number: number; name: string }[]): { number: number; name: string; count: number } | null {
    const prefix = RIG_GROUP_PREFIX.toLowerCase();
    const hits = groups.filter((g) => String(g.name).toLowerCase().indexOf(prefix) === 0);
    if (hits.length === 0) return null;
    let best = hits[0];
    for (const hit of hits) if (hit.number < best.number) best = hit;
    return { number: best.number, name: best.name, count: hits.length };
}

function FindShape(shapes: ABEEffectShapeSpec[], key: string | null): ABEEffectShapeSpec | null {
    if (key === null) return null;
    for (const shape of shapes) if (shape.key === key) return shape;
    return null;
}

/* The shape lines of one combination: Dimmer part first, then Move part (with its own rate when given). */
export function GetRigFxLines(combo: ABERigFxCombo): { shape: ABEEffectShapeSpec; speed: number }[] {
    const lines: { shape: ABEEffectShapeSpec; speed: number }[] = [];
    const dim = FindShape(GetDimmerEffectShapes(), combo.dim);
    const move = FindShape(GetMoveFxShapes(), combo.move);
    if (dim !== null) lines.push({ shape: dim, speed: dim.speed !== undefined ? dim.speed : 60 });
    if (move !== null) lines.push({ shape: move, speed: combo.moveRate !== undefined ? combo.moveRate : (move.speed !== undefined ? move.speed : 30) });
    return lines;
}

/* Idempotent command list of one combination on `group` (Overwrite + Cook), like BuildEffectRecipeCommands but one shape per line. */
export function BuildRigFxCommands(combo: ABERigFxCombo, group: number, cueFade: number | null = null): string[] {
    const sequence = GetRigFxSequenceNumber(combo.slot);
    const lines = GetRigFxLines(combo);
    const commands: string[] = ["ClearAll"];
    for (let g = 1; g <= lines.length; g++) {
        commands.push("Store Type 'PhaserRecipe' Programmer 0." + String(g) + " /Merge /PhaserData='No'");
        commands.push("Assign Group " + String(group) + " At Programmer 0." + String(g) + " /Embed");
        commands.push("Assign Shape " + String(lines[g - 1].shape.shape) + " At Programmer 0." + String(g) + " /Embed");
    }
    commands.push("Store Sequence " + String(sequence) + " Cue 1 /Overwrite /NoConfirm");
    for (let g = 1; g <= lines.length; g++) {
        const spec = lines[g - 1].shape;
        const line = GetEffectRecipeLinePath(sequence, g);
        for (let k = 3; k <= spec.steps.length; k++) commands.push("Insert " + line + ".1." + String(k));
        for (let k = 1; k <= spec.steps.length; k++) {
            commands.push("Assign Preset " + String(spec.steps[k - 1].pool) + "." + String(spec.steps[k - 1].number) + " At " + GetEffectStepPath(sequence, k, g) + " /Embed");
        }
        commands.push("Set " + line + " Property \"PhaseFromX\" \"" + String(EFFECT_PHASE_FROM) + "\"");
        commands.push("Set " + line + " Property \"PhaseToX\" \"" + String(spec.phaseTo !== undefined ? spec.phaseTo : -360) + "\"");
        commands.push("Set " + line + " Property \"SpeedFromX\" \"" + String(lines[g - 1].speed) + "\"");
        if (spec.wings !== undefined) commands.push("Set " + line + " Property \"XWings\" \"" + String(spec.wings) + "\"");
        if (spec.group !== undefined) commands.push("Set " + line + " Property \"XGroup\" \"" + String(spec.group) + "\"");
    }
    commands.push("Assign Master 3." + String(SPEED_MASTER_MOVE) + " At Sequence " + String(sequence) + " \"SpeedMaster\"");
    commands.push("Label Sequence " + String(sequence) + " \"RIG " + combo.name + "\"");
    commands.push("Set Sequence " + String(sequence) + " Property \"OffWhenOverridden\" \"Yes\"");
    if (cueFade !== null && cueFade >= 0) commands.push("Set Sequence " + String(sequence) + " Cue 1 Property \"CueFade\" \"" + String(cueFade) + "\"");
    commands.push("Cook Sequence " + String(sequence) + " /Overwrite /NoConfirm");
    commands.push("ClearAll");
    return commands;
}

export function BuildRigFxStopLines(): string[] {
    return ["Off Sequence " + GetRigFxCombos().map((c) => String(GetRigFxSequenceNumber(c.slot))).join(" + ")];
}

/* Dimmer switch of the whole rig (a Dim effect needs the light on): sequence 9010, cue 1 "ON" = group at Dimmer FULL, cue 2 "OFF" = Dimmer OFF. */
export const RIG_FX_SWITCH_SEQUENCE = RIG_FX_SEQUENCE_BASE + 10;

export function BuildRigDimSwitchCommands(group: number, cueFade: number | null = null): string[] {
    const sequence = RIG_FX_SWITCH_SEQUENCE;
    const commands: string[] = ["ClearAll"];
    const cues = [PRESET_DIMMER_GLOBAL_FULL, PRESET_DIMMER_GLOBAL_OFF];
    for (let c = 0; c < cues.length; c++) {
        const line = "Sequence " + String(sequence) + " Cue " + String(c + 1) + " Part 1.1";
        commands.push("Store " + line + " /Overwrite /NoConfirm");
        commands.push("Assign Group " + String(group) + " At " + line);
        commands.push("Assign Preset 1." + String(cues[c]) + " At " + line);
    }
    const fadeCommands = BuildCueFadeCommands(sequence, cues.length, cueFade);
    for (let f = 0; f < fadeCommands.length; f++) commands.push(fadeCommands[f]);
    commands.push("Label Sequence " + String(sequence) + " Cue 1 \"ON\"");
    commands.push("Label Sequence " + String(sequence) + " Cue 2 \"OFF\"");
    commands.push("Label Sequence " + String(sequence) + " \"RIG Dimmer\"");
    commands.push("Cook Sequence " + String(sequence) + " /Overwrite /NoConfirm");
    commands.push("ClearAll");
    return commands;
}

/* Icon appearances (Presets/FxIcons.ts) of the layout objects: sequence -> icon key of its first shape, STOP macro, dimmer switch. */
export function BuildRigFxAppearanceCommands(): string[] {
    const commands: string[] = [];
    for (const combo of GetRigFxCombos()) {
        const key = GetEffectIconKey(combo.dim !== null ? combo.dim : (combo.move !== null ? combo.move : ""));
        const sequence = "Sequence " + String(GetRigFxSequenceNumber(combo.slot));
        commands.push("Set " + sequence + " Property \"PreferCueAppearance\" \"Yes\"");
        commands.push("Assign Appearance " + String(GetFxIconOffAppearance(key)) + " At " + sequence);
        commands.push("Assign Appearance " + String(GetFxIconOnAppearance(key)) + " At " + sequence + " Cue 1");
    }
    const sw = "Sequence " + String(RIG_FX_SWITCH_SEQUENCE);
    commands.push("Set " + sw + " Property \"PreferCueAppearance\" \"Yes\"");
    commands.push("Assign Appearance " + String(GetFxIconOffAppearance("BULB")) + " At " + sw);
    commands.push("Assign Appearance " + String(GetFxIconOnAppearance("BULB")) + " At " + sw + " Cue 1");
    commands.push("Assign Appearance " + String(GetFxIconOnAppearance("DIM_OFF")) + " At " + sw + " Cue 2");
    commands.push("Assign Appearance " + String(GetFxIconOffAppearance("STOP")) + " At Macro " + String(RIG_FX_MACRO_STOP));
    return commands;
}

/* Layout 16: label row "RIG", one tile per combination, STOP (macro) and the dimmer switch in the columns after them. */
export function BuildRigFxLayoutPlan(): ABELayoutElement[] {
    const combos = GetRigFxCombos();
    const result: ABELayoutElement[] = [LayoutLabel("RIG", 0)];
    for (let i = 0; i < combos.length; i++) result.push(LayoutTile("SEQUENCE", GetRigFxSequenceNumber(combos[i].slot), i, 0));
    result.push(LayoutTile("MACRO", RIG_FX_MACRO_STOP, combos.length, 0));
    result.push(LayoutTile("SEQUENCE", RIG_FX_SWITCH_SEQUENCE, combos.length + 1, 0));
    return result;
}
