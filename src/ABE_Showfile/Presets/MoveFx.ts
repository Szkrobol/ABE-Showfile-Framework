import { ReadFadeVar } from "../Core/FadeState";
import { ABEZone } from "../Core/Zones";
import { ABEFixture } from "../Fixtures/Types";
import { ABEEffectRecipePlan, ABEEffectShapeSpec, ABEEffectStepPreset, BuildEffectRecipeCommands } from "./EffectRecipes";
import { BuildCueFadeCommands, ResolveCueFade } from "./FadeSettings";
import { GetPosRows } from "./PosLayout";
import {
    LAYOUT_MOVE_FX_NUMBER,
    MOVE_FX_SEQUENCE_OFFSET,
    PRESET_POSITION_PAN_MAX_REF,
    PRESET_POSITION_PAN_MIN_REF,
    PRESET_POSITION_STRAIGHT_LOW,
    PRESET_POSITION_STRAIGHT_UP,
    SPEED_MASTER_MOVE,
    SPEED_MASTER_MOVE_NAME,
} from "./Numbers";

/*
 * MOVE FX (T25, layout 14 POS FX): Pan/Tilt effects as PHASER RECIPES on the zone's GRID group, the same mechanism as DIM FX / COL FX
 * (Presets/EffectRecipes.ts: Shape from the built-in Shapes pool + steps from presets + phase spread + speed). The old show built
 * them from pool 21 "FX Generic" (01 Circle, 02 Eight, 03 Pan Sine, 04 Tilt Sine, 05 Pan Snap, 06 Tilt Snap, 07 Tilt+ Sine, FlyIn,
 * FlyOut); that pool is gone in MA3 2.5, so the shapes are rebuilt from the built-in ones.
 *
 * [FAKT] 2.5.1.1: shapes 1 Sine, 5 Snap, 14 Circle, 16 Eight, 18 Relative Sine, 19 Flyout, 20 Flyout Inverted exist (GRANDMA3_REFERENCE 10.6);
 *        Position presets 2.23 / 2.24 (Pan refs) are accepted as recipe steps and cook to Pan phasers (10.6, "Pan jako kroki").
 * [HIPOTEZA] Tilt effects use 2.1 STRAIGHT LOW -> 2.3 STRAIGHT UP as steps (they differ in Tilt); Circle / Eight take the Pan refs as steps
 *        and the shape is assumed to drive both axes; Relative Sine = "Tilt+ Sine"; FlyIn = Flyout Inverted, FlyOut = Flyout.
 * [TEST]  on the console: motion of every effect, whether Circle / Eight move Tilt as well, direction of FlyIn / FlyOut, OffWhenOverridden
 *        between the effects of one zone. The steps are data (below): changing a step preset needs no other change.
 */

export const MOVE_FX_SPEED_BPM = 30;

export function GetMoveFxSequenceNumber(zone: ABEZone, slot: number): number {
    return zone.start + MOVE_FX_SEQUENCE_OFFSET + slot;
}

/* Steps: Pan swing between the two operator-owned Pan references; Tilt swing between the STRAIGHT LOW / UP positions. */
export function GetMoveFxPanSteps(): ABEEffectStepPreset[] {
    return [
        { pool: 2, number: PRESET_POSITION_PAN_MAX_REF },
        { pool: 2, number: PRESET_POSITION_PAN_MIN_REF },
    ];
}

export function GetMoveFxTiltSteps(): ABEEffectStepPreset[] {
    return [
        { pool: 2, number: PRESET_POSITION_STRAIGHT_LOW },
        { pool: 2, number: PRESET_POSITION_STRAIGHT_UP },
    ];
}

/* Slots 1..9 = columns of the layout (the order of the old PFX layout). */
export function GetMoveFxShapes(): ABEEffectShapeSpec[] {
    return [
        { shape: 14, slot: 1, key: "CIRCLE", name: "Circle", steps: GetMoveFxPanSteps(), phaseTo: -360, speed: MOVE_FX_SPEED_BPM },
        { shape: 16, slot: 2, key: "EIGHT", name: "Eight", steps: GetMoveFxPanSteps(), phaseTo: -360, speed: MOVE_FX_SPEED_BPM },
        { shape: 1, slot: 3, key: "PAN_SINE", name: "Pan Sine", steps: GetMoveFxPanSteps(), phaseTo: -360, speed: MOVE_FX_SPEED_BPM },
        { shape: 1, slot: 4, key: "TILT_SINE", name: "Tilt Sine", steps: GetMoveFxTiltSteps(), phaseTo: -360, speed: MOVE_FX_SPEED_BPM },
        { shape: 5, slot: 5, key: "PAN_SNAP", name: "Pan Snap", steps: GetMoveFxPanSteps(), phaseTo: -180, speed: 60 },
        { shape: 5, slot: 6, key: "TILT_SNAP", name: "Tilt Snap", steps: GetMoveFxTiltSteps(), phaseTo: -180, speed: 60 },
        { shape: 18, slot: 7, key: "TILT_PLUS_SINE", name: "Tilt+ Sine", steps: GetMoveFxTiltSteps(), phaseTo: -360, speed: MOVE_FX_SPEED_BPM },
        { shape: 20, slot: 8, key: "FLY_IN", name: "Fly In", steps: GetMoveFxPanSteps(), phaseTo: -360, speed: MOVE_FX_SPEED_BPM },
        { shape: 19, slot: 9, key: "FLY_OUT", name: "Fly Out", steps: GetMoveFxPanSteps(), phaseTo: -360, speed: MOVE_FX_SPEED_BPM },
    ];
}

/* One recipe per zone with Pan and Tilt (the rows of the POS layout) and shape; the zone's GRID group(s) are the selection. */
export function BuildMoveFxPlan(fixtures: ABEFixture[]): ABEEffectRecipePlan[] {
    const result: ABEEffectRecipePlan[] = [];
    const shapes = GetMoveFxShapes();
    const rows = GetPosRows(fixtures);
    for (let r = 0; r < rows.length; r++) {
        const zone = rows[r].zone;
        for (let s = 0; s < shapes.length; s++) {
            result.push({
                sequence: GetMoveFxSequenceNumber(zone, shapes[s].slot),
                name: "FX " + zone.key + " Move " + shapes[s].name,
                group: rows[r].groups[0],
                extraGroups: rows[r].groups.length > 1 ? rows[r].groups.slice(1) : undefined,
                zoneKey: zone.key,
                shape: shapes[s],
                phaseFrom: 0,
                phaseTo: shapes[s].phaseTo as number,
                speed: shapes[s].speed as number,
                xWings: shapes[s].wings,
                xGroup: shapes[s].group,
                speedMaster: SPEED_MASTER_MOVE,
            });
        }
    }
    return result;
}

/* The recipe commands of EffectRecipes plus: the effects of a zone switch each other off (like the POS kinds) [TEST]. */
/* cueFade: layout fade (T26) written on Cue 1; null = untouched */
export function BuildMoveFxCommands(item: ABEEffectRecipePlan, cueFade: number | null = null): string[] {
    const commands = BuildEffectRecipeCommands(item);
    /* the last two commands are Cook + ClearAll: the property goes in before them */
    const tail = commands.splice(commands.length - 2, 2);
    commands.push("Set Sequence " + String(item.sequence) + " Property \"OffWhenOverridden\" \"Yes\"");
    const fadeCommands = BuildCueFadeCommands(item.sequence, 1, cueFade);
    for (let f = 0; f < fadeCommands.length; f++) commands.push(fadeCommands[f]);
    return commands.concat(tail);
}

export function BuildMoveFxMasterCommands(): string[] {
    return [
        "Store Master 3." + String(SPEED_MASTER_MOVE),
        "Label Master 3." + String(SPEED_MASTER_MOVE) + " \"" + SPEED_MASTER_MOVE_NAME + "\"",
    ];
}

function IsOk(result: any): boolean {
    return result !== null && result !== undefined && String(result) === "OK";
}

/* Writes the MOVE FX sequences (idempotent: Overwrite + Cook). A rejected command stops that effect and is reported. */
export function ExecuteMoveFxBuild(fixtures: ABEFixture[]): { executed: number; failed: number; notes: string[] } {
    const notes: string[] = [];
    let executed = 0;
    let failed = 0;
    const plan = BuildMoveFxPlan(fixtures);
    const rowByZone: { [key: string]: number } = {};
    const posRows = GetPosRows(fixtures);
    for (let r = 0; r < posRows.length; r++) rowByZone[posRows[r].zone.key] = posRows[r].zone.id;

    if (plan.length > 0) {
        const master = BuildMoveFxMasterCommands();
        Cmd(master[0]);
        if (!IsOk(Cmd(master[1]))) notes.push("speed master " + String(SPEED_MASTER_MOVE) + ": etykieta odrzucona");
    }
    for (let i = 0; i < plan.length; i++) {
        const row = rowByZone[plan[i].zoneKey];
        const commands = BuildMoveFxCommands(plan[i], ResolveCueFade(LAYOUT_MOVE_FX_NUMBER, row, false, ReadFadeVar));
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
