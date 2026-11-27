import { FindChildByName } from "../Core/PoolRead";
import { ReadFadeVar } from "../Core/FadeState";
import { BuildCueFadeCommands, ResolveCueFade } from "./FadeSettings";
import { ABEFixture } from "../Fixtures/Types";
import { GetZoneGridGroups, GetZoneLinearGroups } from "../Groups/GridGroups";
import { GetDimmerZoneRepresentatives } from "./Dimmer";
import { PRESET_DIMMER_GLOBAL_FULL, PRESET_DIMMER_GLOBAL_OFF, SPEED_MASTER_DIM, SPEED_MASTER_DIM_NAME, SPEED_MASTER_COL_NAME } from "./Numbers";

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
    /* position of the effect in its family (1..N): the sequence number is start + offset + slot, the column in the layout */
    slot: number;
    key: string;
    /* name of the effect shown to the operator (the Shapes-pool name is checked by verify through `shape`) */
    name: string;
    steps: ABEEffectStepPreset[];
    /* recipe line settings that make the effect interesting out of the box (all optional) */
    phaseTo?: number;
    speed?: number;
    /* XWINGS (2 = mirrored: centre out / edges in) and XGROUP (2 = alternating fixtures) of the MAtricks of the line */
    wings?: number;
    group?: number;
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
    xWings?: number;
    xGroup?: number;
    /* Speed master (Master 3.<n>) of the effect family; absent = none */
    speedMaster?: number;
}

function DimmerSteps(): ABEEffectStepPreset[] {
    return [
        { pool: 1, number: PRESET_DIMMER_GLOBAL_OFF },
        { pool: 1, number: PRESET_DIMMER_GLOBAL_FULL },
    ];
}

/*
 * Dimmer family, 7 effects that work without tuning (shapes from the built-in pool, numbers verified 2026-10-25; MAtricks
 * XWINGS / XGROUP verified settable on 2.5.1.1, 2026-11-05). Direction is not an effect of its own: reversing is one click
 * in the editor. Steps OFF -> FULL. Slots 1..7.
 */
export function GetDimmerEffectShapes(): ABEEffectShapeSpec[] {
    return [
        { shape: 1, slot: 1, key: "WAVE", name: "Wave", steps: DimmerSteps(), phaseTo: -360, speed: 60 },
        { shape: 1, slot: 2, key: "CENTER", name: "Center", steps: DimmerSteps(), phaseTo: -360, speed: 60, wings: 2 },
        { shape: 1, slot: 3, key: "EVEN_ODD", name: "Even Odd", steps: DimmerSteps(), phaseTo: -360, speed: 60, group: 2 },
        { shape: 1, slot: 4, key: "BOUNCE", name: "Bounce", steps: DimmerSteps(), phaseTo: -180, speed: 60 },
        { shape: 8, slot: 5, key: "BREATHE", name: "Breathe", steps: DimmerSteps(), phaseTo: 0, speed: 24 },
        { shape: 4, slot: 6, key: "PUNCH", name: "Punch", steps: DimmerSteps(), phaseTo: -360, speed: 120 },
        { shape: 7, slot: 7, key: "CHASE", name: "Chase", steps: DimmerSteps(), phaseTo: -360, speed: 60 },
    ];
}

/* Sequences of the retired effect set (slot 8 was "Sine 1/2"): removed by the build when they still carry an ABE name. */
export const EFFECT_RETIRED_SLOTS = [8];

export function GetEffectSequenceNumber(zoneStart: number, slot: number): number {
    return zoneStart + EFFECT_SEQUENCE_OFFSET + slot;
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
                sequence: GetEffectSequenceNumber(zone.start, shapes[s].slot),
                name: "FX " + zone.key + " Dim " + shapes[s].name,
                group: groups[0],
                extraGroups: groups.length > 1 ? groups.slice(1) : undefined,
                alternateGroups: GetZoneLinearGroups(zone, zones[z]),
                zoneKey: zone.key,
                shape: shapes[s],
                phaseFrom: EFFECT_PHASE_FROM,
                phaseTo: shapes[s].phaseTo !== undefined ? (shapes[s].phaseTo as number) : EFFECT_PHASE_TO,
                speed: shapes[s].speed !== undefined ? (shapes[s].speed as number) : EFFECT_SPEED_BPM,
                xWings: shapes[s].wings,
                xGroup: shapes[s].group,
                speedMaster: SPEED_MASTER_DIM,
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
        if (item.xWings !== undefined) commands.push('Set ' + line + ' Property "XWings" "' + String(item.xWings) + '"');
        if (item.xGroup !== undefined) commands.push('Set ' + line + ' Property "XGroup" "' + String(item.xGroup) + '"');
    }
    if (item.speedMaster !== undefined) {
        commands.push("Assign Master 3." + String(item.speedMaster) + " At Sequence " + String(item.sequence) + " \"SpeedMaster\"");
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
    return ExecuteEffectRecipePlan(BuildEffectRecipePlan(fixtures), { layout: 11, colour: false });
}

/* Writes the given effect sequences (idempotent). A failed command stops that effect and is reported. */
/* fade: layout number + whether the effects are colour ones (T26: CueFade on Cue 1, colour-wheel zones get 0) */
export function ExecuteEffectRecipePlan(plan: ABEEffectRecipePlan[], fade?: { layout: number; colour: boolean }): { executed: number; failed: number; notes: string[] } {
    const notes: string[] = [];
    let executed = 0;
    let failed = 0;

    /* Sequences of the retired effect set (only while they still carry an ABE name). */
    const sequencePool: any = FindChildByName(DataPool(), "Sequences");
    for (let i = 0; i < plan.length; i++) {
        if (plan[i].shape.slot !== 1 || sequencePool === null || sequencePool === undefined) continue;
        for (let r = 0; r < EFFECT_RETIRED_SLOTS.length; r++) {
            const number = plan[i].sequence - 1 + EFFECT_RETIRED_SLOTS[r];
            const old: any = sequencePool[number];
            if (old === null || old === undefined || String(old.name).indexOf("FX ") !== 0) continue;
            Cmd("Delete Sequence " + String(number) + " /NoConfirm");
            notes.push("usunięto wycofaną sekwencję " + String(number));
        }
    }

    /* Speed masters of the families in the plan (Store is idempotent; the executor/fader is placed by the operator). */
    const ensured: number[] = [];
    for (let i = 0; i < plan.length; i++) {
        const master = plan[i].speedMaster;
        if (master === undefined || ensured.indexOf(master) >= 0) continue;
        ensured.push(master);
        const name = master === SPEED_MASTER_DIM ? SPEED_MASTER_DIM_NAME : SPEED_MASTER_COL_NAME;
        Cmd("Store Master 3." + String(master));
        if (!IsOk(Cmd('Label Master 3.' + String(master) + ' "' + name + '"'))) notes.push("speed master " + String(master) + ": etykieta odrzucona");
    }

    for (let i = 0; i < plan.length; i++) {
        const commands = BuildEffectRecipeCommands(plan[i]);
        if (fade !== undefined) {
            const cueFade = ResolveCueFade(fade.layout, Number(plan[i].zoneKey.substring(1)), fade.colour, ReadFadeVar);
            /* the last two commands are Cook + ClearAll: the property goes in before them */
            const tail = commands.splice(commands.length - 2, 2);
            const fadeCommands = BuildCueFadeCommands(plan[i].sequence, 1, cueFade);
            for (let f = 0; f < fadeCommands.length; f++) commands.push(fadeCommands[f]);
            for (let t = 0; t < tail.length; t++) commands.push(tail[t]);
        }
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
