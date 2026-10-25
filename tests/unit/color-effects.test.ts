import { test } from "node:test";
import assert from "node:assert/strict";
import {
    GetColorEffectSequenceNumber,
    GetColorEffectShapes,
} from "../../src/ABE_Showfile/Presets/ColorEffects";
import { GetZoneGridGroups, GetZoneLinearGroups } from "../../src/ABE_Showfile/Groups/GridGroups";
import { BuildEffectRecipeCommands, GetEffectGroups } from "../../src/ABE_Showfile/Presets/EffectRecipes";

function Zone(id: number) {
    return { id, key: "Z" + String(id).padStart(2, "0"), name: "ZONE " + String(id), start: id * 1000, end: id * 1000 + 999 };
}

function Fixture(hierarchical: boolean, domainKeys: string[]): any {
    return { profile: { hierarchical, domainKeys } };
}

test("a plain zone runs on its GRID group (zone start + 1)", () => {
    assert.deepEqual(GetZoneGridGroups(Zone(1), Fixture(false, [])), [1001]);
    assert.deepEqual(GetZoneGridGroups(Zone(7), Fixture(false, [])), [7001]);
});

test("a zone with domains runs on every domain GRID group (Z06: 6011 and 6014)", () => {
    assert.deepEqual(GetZoneGridGroups(Zone(6), Fixture(true, ["ROOT", "A", "B"])), [6011, 6014]);
    assert.deepEqual(GetZoneGridGroups(Zone(6), Fixture(true, ["ROOT"])), []);
});

test("the LINEAR counterparts keep the order of the GRID groups (zone start + 2; Z06 domains 6012 and 6015)", () => {
    assert.deepEqual(GetZoneLinearGroups(Zone(3), Fixture(false, [])), [3002]);
    assert.deepEqual(GetZoneLinearGroups(Zone(6), Fixture(true, ["ROOT", "A", "B"])), [6012, 6015]);
    /* the old FX Setter switched with `Groups.<n+1>`: LINEAR is always GRID + 1 */
    const grid = GetZoneGridGroups(Zone(6), Fixture(true, ["ROOT", "A", "B"]));
    const linear = GetZoneLinearGroups(Zone(6), Fixture(true, ["ROOT", "A", "B"]));
    assert.deepEqual(linear, grid.map((n) => n + 1));
});

test("colour effects: steps are the zone's selected and FX colour presets, shapes as in the Dimmer family", () => {
    const shapes = GetColorEffectShapes(3);
    assert.ok(shapes.length > 0);
    for (const shape of shapes) {
        assert.deepEqual(shape.steps, [{ pool: 4, number: 301 }, { pool: 4, number: 302 }], shape.name);
    }
});

test("effect sequence numbers: zone start + 300 + Shapes-pool number, clear of the Dimmer 2xx", () => {
    assert.equal(GetColorEffectSequenceNumber(1000, 1), 1301);
    assert.equal(GetColorEffectSequenceNumber(6000, 8), 6308);
    const dimmerRange = (n: number) => n >= 1201 && n <= 1299;
    for (const shape of GetColorEffectShapes(1)) assert.equal(dimmerRange(GetColorEffectSequenceNumber(1000, shape.shape)), false);
});

test("an effect with two groups builds two recipe lines of one sequence; one group keeps the verified single-line list", () => {
    const shape = { shape: 1, key: "SINE", name: "Sine", steps: [{ pool: 4, number: 601 }, { pool: 4, number: 602 }] };
    const base = { sequence: 6301, name: "FX Z06 Color Sine", group: 6011, zoneKey: "Z06", shape, phaseFrom: 0, phaseTo: -360, speed: 60 };

    const single = BuildEffectRecipeCommands(base);
    assert.equal(GetEffectGroups(base).length, 1);
    assert.equal(single.filter((c) => c.startsWith("Store Type")).length, 1);

    const multi = BuildEffectRecipeCommands({ ...base, extraGroups: [6014] });
    assert.deepEqual(GetEffectGroups({ ...base, extraGroups: [6014] }), [6011, 6014]);
    assert.ok(multi.includes("Store Type 'PhaserRecipe' Programmer 0.2 /Merge /PhaserData='No'"));
    assert.ok(multi.includes("Assign Group 6014 At Programmer 0.2 /Embed"));
    assert.ok(multi.includes("Assign Preset 4.601 At Sequence 6301 Cue 1 Part 0.2.1.1.1 /Embed"));
    assert.ok(multi.includes('Set Sequence 6301 Cue 1 Part 0.2 Property "PhaseToX" "-360"'));
    /* both programmer lines are stored by one Store Sequence, before any step is assigned */
    assert.ok(multi.indexOf("Store Sequence 6301 Cue 1 /Overwrite /NoConfirm") < multi.indexOf("Assign Preset 4.601 At Sequence 6301 Cue 1 Part 0.1.1.1.1 /Embed"));
});
