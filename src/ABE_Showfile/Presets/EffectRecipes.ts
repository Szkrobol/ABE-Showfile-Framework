import { ABEFixture } from "../Fixtures/Types";
import { GetZoneGridGroups, GetZoneLinearGroups } from "../Groups/GridGroups";
import { GetDimmerZoneRepresentatives } from "./Dimmer";
import { PRESET_DIMMER_GLOBAL_FULL, PRESET_DIMMER_GLOBAL_OFF } from "./Numbers";

/*
 * Effects as PHASER RECIPES (MA3 2.5.1.1): one recipe line per sequence = group + Shape (built-in Shapes pool) + steps
 * whose values come from presets (Dimmer: OFF -> FULL), with the phase spread over the group and a speed. Replaces the
 * pool-21 shapes + per-fixture phaser sequences. Commands and facts: docs/GRANDMA3_REFERENCE.md section 10.6 (verified
 * 2026-10-25; the syntax was read from the System Monitor after building a recipe in the GUI).
 *   - the recipe is created in the programmer (`Store Type 'PhaserRecipe' Programmer 0.1`), group and shape assigned
 *     there, then stored with `Store Sequence N Cue 1`; the stored line is "Sequence N Cue 1 Part 0.1";
 *   - the steps are addressed `Part 0.1.1.<step>.1` (PhaserRecipeSteps = child 1, Value Source 1); `Assign Shape`
 *     creates 2 steps, `Insert ... Part 0.1.1.<k>` adds the k-th;
 *   - `Set ... Property "PhaseToX" "-360"` spreads one full turn over the group (step 360/n; -180 would give 180/(n-1)).
 */

export const EFFECT_SEQUENCE_OFFSET = 200;
export const EFFECT_PHASE_FROM = 0;
export const EFFECT_PHASE_TO = -360;
export const EFFECT_SPEED_BPM = 60;

export interface ABEEffectStepPreset {
    /* preset pool (1 = Dimmer, 2 = Position, 4 = Color, ...) and number inside it */
    pool: number;
    number: number;
}

export interface ABEEffectShapeSpec {
    /* number in the built-in Shapes pool */
    shape: number;
    key: string;
    /* name in the Shapes pool (checked by verify) */
    name: string;
    steps: ABEEffectStepPreset[];
}

export interface ABEEffectRecipePlan {
    sequence: number;
    name: string;
    group: number;
    /* further groups (zones whose pixels are split into domains): one more recipe line each, same shape and settings */
    extraGroups?: number[];
    /* LINEAR counterpart of each group (same order): the operator may switch a line between GRID and LINEAR */
    alternateGroups?: number[];
    zoneKey: string;
    shape: ABEEffectShapeSpec;
    phaseFrom: number;
    phaseTo: number;
    speed: number;
}

function DimmerSteps(): ABEEffectStepPreset[] {
    return [
        { pool: 1, number: PRESET_DIMMER_GLOBAL_OFF },
        { pool: 1, number: PRESET_DIMMER_GLOBAL_FULL },
    ];
}

/* Dimmer family: shapes from the built-in pool (numbers verified 2026-10-25), steps OFF -> FULL. */
export function GetDimmerEffectShapes(): ABEEffectShapeSpec[] {
    return [
        { shape: 1, key: "SINE", name: "Sine", steps: DimmerSteps() },
        { shape: 8, key: "SINE_2", name: "Sine 1/2", steps: DimmerSteps() },
        { shape: 3, key: "RAMP_UP", name: "Ramp Up", steps: DimmerSteps() },
        { shape: 4, key: "RAMP_DOWN", name: "Ramp Down", steps: DimmerSteps() },
        { shape: 5, key: "SNAP", name: "Snap", steps: DimmerSteps() },
        { shape: 7, key: "CHASE", name: "Chase", steps: DimmerSteps() },
    ];
}

export function GetEffectSequenceNumber(zoneStart: number, shapeNumber: number): number {
    return zoneStart + EFFECT_SEQUENCE_OFFSET + shapeNumber;
}

export function BuildEffectRecipePlan(fixtures: ABEFixture[]): ABEEffectRecipePlan[] {
    const result: ABEEffectRecipePlan[] = [];
    const zones = GetDimmerZoneRepresentatives(fixtures);
    const shapes = GetDimmerEffectShapes();

    for (let z = 0; z < zones.length; z++) {
        const zone = zones[z].zone;
        /* The zone's GRID group(s) (one per domain for hierarchical pixels), like the colour effects. */
        const groups = GetZoneGridGroups(zone, zones[z]);
        if (groups.length === 0) continue;
        for (let s = 0; s < shapes.length; s++) {
            result.push({
                sequence: GetEffectSequenceNumber(zone.start, shapes[s].shape),
                name: "FX " + zone.key + " Dim " + shapes[s].name,
                group: groups[0],
                extraGroups: groups.length > 1 ? groups.slice(1) : undefined,
                alternateGroups: GetZoneLinearGroups(zone, zones[z]),
                zoneKey: zone.key,
                shape: shapes[s],
                phaseFrom: EFFECT_PHASE_FROM,
                phaseTo: EFFECT_PHASE_TO,
                speed: EFFECT_SPEED_BPM,
            });
        }
    }

    return result;
}

/* Path of the recipe line / of one step's value source inside a stored effect sequence. */
export function GetEffectRecipeLinePath(sequence: number, recipeLine: number = 1): string {
    return "Sequence " + String(sequence) + " Cue 1 Part 0." + String(recipeLine);
}

export function GetEffectStepPath(sequence: number, step: number, recipeLine: number = 1): string {
    return GetEffectRecipeLinePath(sequence, recipeLine) + ".1." + String(step) + ".1";
}

/* Groups of an effect, one recipe line each (the first is `group`). */
export function GetEffectGroups(item: ABEEffectRecipePlan): number[] {
    return [item.group].concat(item.extraGroups === undefined ? [] : item.extraGroups);
}

/*
 * The whole command list that builds one effect (idempotent: Overwrite + Cook). Several groups are several recipe
 * lines (`Programmer 0.2`, ...) of the same sequence; with one group the list is the verified single-line one.
 */
export function BuildEffectRecipeCommands(item: ABEEffectRecipePlan): string[] {
    const groups = GetEffectGroups(item);
    const commands: string[] = ["ClearAll"];

    for (let g = 1; g <= groups.length; g++) {
        commands.push("Store Type 'PhaserRecipe' Programmer 0." + String(g) + " /Merge /PhaserData='No'");
        commands.push("Assign Group " + String(groups[g - 1]) + " At Programmer 0." + String(g) + " /Embed");
        commands.push("Assign Shape " + String(item.shape.shape) + " At Programmer 0." + String(g) + " /Embed");
    }
    commands.push("Store Sequence " + String(item.sequence) + " Cue 1 /Overwrite /NoConfirm");

    for (let g = 1; g <= groups.length; g++) {
        const line = GetEffectRecipeLinePath(item.sequence, g);

        /* Assign Shape creates two steps; every further step is inserted before its preset is assigned. */
        for (let k = 3; k <= item.shape.steps.length; k++) {
            commands.push("Insert " + line + ".1." + String(k));
        }
        for (let k = 1; k <= item.shape.steps.length; k++) {
            const preset = item.shape.steps[k - 1];
            commands.push("Assign Preset " + String(preset.pool) + "." + String(preset.number) + " At " + GetEffectStepPath(item.sequence, k, g) + " /Embed");
        }

        commands.push('Set ' + line + ' Property "PhaseFromX" "' + String(item.phaseFrom) + '"');
        commands.push('Set ' + line + ' Property "PhaseToX" "' + String(item.phaseTo) + '"');
        commands.push('Set ' + line + ' Property "SpeedFromX" "' + String(item.speed) + '"');
    }
    commands.push('Label Sequence ' + String(item.sequence) + ' "' + item.name + '"');
    commands.push("Cook Sequence " + String(item.sequence) + " /Overwrite /NoConfirm");
    commands.push("ClearAll");
    return commands;
}

/* Number at the start of a property text such as "60.00 BPM" or "-360.00" (null when there is none). */
export function LeadingNumber(text: string): number | null {
    let end = 0;
    const source = text.trim();
    while (end < source.length) {
        const c = source.charAt(end);
        const isDigit = c >= "0" && c <= "9";
        if (isDigit || c === "." || (c === "-" && end === 0)) end++;
        else break;
    }
    if (end === 0) return null;
    const value = Number(source.substring(0, end));
    if (value !== value) return null;
    return value;
}

function IsOk(result: any): boolean {
    return result !== null && result !== undefined && String(result) === "OK";
}

/* Writes the effect sequences of the Dimmer plan (idempotent). */
export function ExecuteEffectRecipeBuild(fixtures: ABEFixture[]): { executed: number; failed: number; notes: string[] } {
    return ExecuteEffectRecipePlan(BuildEffectRecipePlan(fixtures));
}

/* Writes the given effect sequences (idempotent). A failed command stops that effect and is reported. */
export function ExecuteEffectRecipePlan(plan: ABEEffectRecipePlan[]): { executed: number; failed: number; notes: string[] } {
    const notes: string[] = [];
    let executed = 0;
    let failed = 0;

    for (let i = 0; i < plan.length; i++) {
        const commands = BuildEffectRecipeCommands(plan[i]);
        let ok = true;
        for (let c = 0; c < commands.length; c++) {
            if (!IsOk(Cmd(commands[c]))) {
                ok = false;
                notes.push(plan[i].name + ": komenda odrzucona -> " + commands[c]);
                break;
            }
        }
        if (ok) executed++;
        else failed++;
    }

    Cmd("ClearAll");
    return { executed, failed, notes };
}
