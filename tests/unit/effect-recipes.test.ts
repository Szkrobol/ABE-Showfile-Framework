import { test } from "node:test";
import assert from "node:assert/strict";
import {
    ABEEffectRecipePlan,
    BuildEffectRecipeCommands,
    EFFECT_PHASE_TO,
    EFFECT_SEQUENCE_OFFSET,
    GetDimmerEffectShapes,
    GetEffectRecipeLinePath,
    GetEffectSequenceNumber,
    GetEffectStepPath,
    LeadingNumber,
} from "../../src/ABE_Showfile/Presets/EffectRecipes";

function Plan(steps: number): ABEEffectRecipePlan {
    const shape = GetDimmerEffectShapes()[0];
    const spec = { shape: shape.shape, slot: shape.slot, key: shape.key, name: shape.name, steps: shape.steps.slice(0, 2) };
    while (spec.steps.length < steps) spec.steps.push({ pool: 1, number: 6 });
    return { sequence: 1201, name: "FX Z01 Dim Sine", group: 1000, zoneKey: "Z01", shape: spec, phaseFrom: 0, phaseTo: EFFECT_PHASE_TO, speed: 60 };
}

test("sequence numbers sit in the zone block, offset 200 + the effect slot", () => {
    assert.equal(EFFECT_SEQUENCE_OFFSET, 200);
    assert.equal(GetEffectSequenceNumber(1000, 1), 1201);
    assert.equal(GetEffectSequenceNumber(3000, 7), 3207);
});

test("Dimmer shapes: unique slots and names, 7 effects, steps run OFF -> FULL", () => {
    const shapes = GetDimmerEffectShapes();
    const slots = shapes.map((s) => s.slot);
    assert.equal(shapes.length, 7);
    assert.deepEqual(slots, [1, 2, 3, 4, 5, 6, 7]);
    assert.equal(new Set(shapes.map((s) => s.name)).size, shapes.length);
    for (const shape of shapes) {
        assert.deepEqual(shape.steps, [{ pool: 1, number: 1 }, { pool: 1, number: 11 }], shape.name);
    }
});

test("none of the new sequence numbers collides with the retired 1xx effect sequences", () => {
    const retired = new Set([102, 103, 104, 108, 117, 121].map((n) => 1000 + n));
    for (const shape of GetDimmerEffectShapes()) assert.equal(retired.has(GetEffectSequenceNumber(1000, shape.slot)), false, shape.name);
});

test("command list builds the recipe in the verified order", () => {
    const commands = BuildEffectRecipeCommands(Plan(2));
    assert.deepEqual(commands, [
        "ClearAll",
        "Store Type 'PhaserRecipe' Programmer 0.1 /Merge /PhaserData='No'",
        "Assign Group 1000 At Programmer 0.1 /Embed",
        "Assign Shape 1 At Programmer 0.1 /Embed",
        "Store Sequence 1201 Cue 1 /Overwrite /NoConfirm",
        "Assign Preset 1.1 At Sequence 1201 Cue 1 Part 0.1.1.1.1 /Embed",
        "Assign Preset 1.11 At Sequence 1201 Cue 1 Part 0.1.1.2.1 /Embed",
        'Set Sequence 1201 Cue 1 Part 0.1 Property "PhaseFromX" "0"',
        'Set Sequence 1201 Cue 1 Part 0.1 Property "PhaseToX" "-360"',
        'Set Sequence 1201 Cue 1 Part 0.1 Property "SpeedFromX" "60"',
        'Label Sequence 1201 "FX Z01 Dim Sine"',
        "Cook Sequence 1201 /Overwrite /NoConfirm",
        "ClearAll",
    ]);
});

test("a third step is inserted before its preset is assigned", () => {
    const commands = BuildEffectRecipeCommands(Plan(3));
    const insert = commands.indexOf("Insert Sequence 1201 Cue 1 Part 0.1.1.3");
    const assign = commands.indexOf("Assign Preset 1.6 At Sequence 1201 Cue 1 Part 0.1.1.3.1 /Embed");
    assert.ok(insert > 0 && assign > insert);
    assert.equal(commands.filter((c) => c.indexOf("Insert ") === 0).length, 1);
});

test("paths of the recipe line and of a step", () => {
    assert.equal(GetEffectRecipeLinePath(1201), "Sequence 1201 Cue 1 Part 0.1");
    assert.equal(GetEffectStepPath(1201, 2), "Sequence 1201 Cue 1 Part 0.1.1.2.1");
});

test("LeadingNumber reads the number of a property text", () => {
    assert.equal(LeadingNumber("60.00 BPM"), 60);
    assert.equal(LeadingNumber("-360.00"), -360);
    assert.equal(LeadingNumber(" 0.00°"), 0);
    assert.equal(LeadingNumber("None"), null);
    assert.equal(LeadingNumber(""), null);
});
