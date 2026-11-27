import { test } from "node:test";
import assert from "node:assert/strict";
import {
    FX_EDIT_SPEED,
    FX_EDIT_X,
    NextEditValue,
    ParseEditAction,
    ParseEditSequence,
    ResolveEditTargets,
} from "../../src/ABE_Showfile/Presets/FxEditLogic";

test("fx edit: sequence is read from the command-line text", () => {
    assert.equal(ParseEditSequence("EDITFX: Sequence 1201"), 1201);
    assert.equal(ParseEditSequence("EDITFX:Sequence 2308"), 2308);
    assert.equal(ParseEditSequence("EDITFX:"), null);
    assert.equal(ParseEditSequence("other Sequence 5"), null);
});

test("fx edit: test action form", () => {
    assert.deepEqual(ParseEditAction("EDITFX:+PhaseToX Sequence 1201"), { name: "PhaseToX", dir: 1 });
    assert.deepEqual(ParseEditAction("EDITFX:-XBlock Sequence 1201"), { name: "XBlock", dir: -1 });
    assert.equal(ParseEditAction("EDITFX: Sequence 1201"), null);
});

test("fx edit: step rules", () => {
    const phase = FX_EDIT_X[1];
    const block = FX_EDIT_X[2];
    assert.equal(NextEditValue(phase, "-360.0", 1), "-330");
    assert.equal(NextEditValue(phase, "None", -1), "-30");
    assert.equal(NextEditValue(block, "None", 1), "2");
    assert.equal(NextEditValue(block, "2", -1), "None");
    assert.equal(NextEditValue(block, "None", -1), "None");
    assert.equal(NextEditValue(block, "4", 1), "5");
    assert.equal(NextEditValue(FX_EDIT_SPEED, "60.0", 1), "65");
    assert.equal(NextEditValue(FX_EDIT_SPEED, "3", -1), "1");
});

test("fx edit: all zones applies the same offset to every zone start", () => {
    const starts = [1000, 2000, 3000];
    assert.deepEqual(ResolveEditTargets(2203, starts, false), [2203]);
    assert.deepEqual(ResolveEditTargets(2203, starts, true), [1203, 2203, 3203]);
    assert.deepEqual(ResolveEditTargets(3305, starts, true), [1305, 2305, 3305]);
    assert.deepEqual(ResolveEditTargets(5, starts, true), [5]);
});
