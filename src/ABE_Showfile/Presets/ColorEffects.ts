import { FindChildByName } from "../Core/PoolRead";
import { ABEFixture } from "../Fixtures/Types";
import { GetZoneGridGroups, GetZoneLinearGroups } from "../Groups/GridGroups";
import { GetColorPickerRepresentatives } from "./ColorPicker";
import {
    ABEEffectRecipePlan,
    ABEEffectShapeSpec,
    EFFECT_PHASE_FROM,
    EFFECT_PHASE_TO,
    EFFECT_SPEED_BPM,
    ExecuteEffectRecipePlan,
    GetDimmerEffectShapes,
} from "./EffectRecipes";

/*
 * Colour effects are RELATIVE: a phaser recipe on the zone's GRID group whose two steps are the zone's picker presets
 * (Preset 4.<id*100+1> selected colour, 4.<id*100+2> FX colour). Picking a colour only changes the content of those two
 * presets (Presets/ColorPicker.ts), so one set of effects serves every colour combination. A zone with domain GRID groups
 * (hierarchical pixels) gets one recipe line per domain group. Sequence number: zone.start + 300 + Shapes-pool number.
 */

export const COLOR_EFFECT_SEQUENCE_OFFSET = 300;

export function GetColorEffectSequenceNumber(zoneStart: number, shapeNumber: number): number {
    return zoneStart + COLOR_EFFECT_SEQUENCE_OFFSET + shapeNumber;
}

/* The same shapes as the Dimmer family; the steps run selected colour -> FX colour of the zone. */
export function GetColorEffectShapes(zoneId: number): ABEEffectShapeSpec[] {
    const shapes = GetDimmerEffectShapes();
    const result: ABEEffectShapeSpec[] = [];
    for (let s = 0; s < shapes.length; s++) {
        result.push({
            shape: shapes[s].shape,
            key: shapes[s].key,
            name: shapes[s].name,
            steps: [
                { pool: 4, number: zoneId * 100 + 1 },
                { pool: 4, number: zoneId * 100 + 2 },
            ],
        });
    }
    return result;
}

export function BuildColorEffectRecipePlan(fixtures: ABEFixture[]): ABEEffectRecipePlan[] {
    const result: ABEEffectRecipePlan[] = [];
    const representatives = GetColorPickerRepresentatives(fixtures);

    for (let z = 0; z < representatives.length; z++) {
        const zone = representatives[z].zone;
        const groups = GetZoneGridGroups(zone, representatives[z]);
        if (groups.length === 0) continue;
        const shapes = GetColorEffectShapes(zone.id);

        for (let s = 0; s < shapes.length; s++) {
            result.push({
                sequence: GetColorEffectSequenceNumber(zone.start, shapes[s].shape),
                name: "FX " + zone.key + " Color " + shapes[s].name,
                group: groups[0],
                extraGroups: groups.length > 1 ? groups.slice(1) : undefined,
                alternateGroups: GetZoneLinearGroups(zone, representatives[z]),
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

/*
 * The first version also had a "base colour" sequence per zone (zone.start + 300, named "Z01 Color"); the colour sequences
 * of the picker light the colour themselves now. Removed, but only while it still has that name.
 */
function RemoveLegacyBaseSequences(fixtures: ABEFixture[]): number {
    const pool: any = FindChildByName(DataPool(), "Sequences");
    if (pool === null || pool === undefined) return 0;
    const representatives = GetColorPickerRepresentatives(fixtures);
    let removed = 0;

    for (let z = 0; z < representatives.length; z++) {
        const zone = representatives[z].zone;
        const number = zone.start + COLOR_EFFECT_SEQUENCE_OFFSET;
        const item: any = pool[number];
        if (item === null || item === undefined) continue;
        if (String(item.name) !== zone.key + " Color") continue;
        Cmd("Delete Sequence " + String(number) + " /NoConfirm");
        removed++;
    }

    return removed;
}

export function ExecuteColorEffectBuild(fixtures: ABEFixture[]): { executed: number; failed: number; notes: string[] } {
    const notes: string[] = [];
    const removed = RemoveLegacyBaseSequences(fixtures);
    if (removed > 0) notes.push("usunięto " + String(removed) + " dawnych sekwencji koloru bazowego (zastąpiły je sekwencje koloru pickera)");

    const effects = ExecuteEffectRecipePlan(BuildColorEffectRecipePlan(fixtures));
    for (let n = 0; n < effects.notes.length; n++) notes.push(effects.notes[n]);
    return { executed: effects.executed, failed: effects.failed, notes };
}
