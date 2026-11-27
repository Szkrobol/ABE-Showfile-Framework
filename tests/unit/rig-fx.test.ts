import { test } from "node:test";
import assert from "node:assert/strict";
import {
    BuildRigDimSwitchCommands, BuildRigFxAppearanceCommands, BuildRigFxCommands, BuildRigFxLayoutPlan, BuildRigFxStopLines, FindRigGroup, GetRigFxCombos, GetRigFxLines, GetRigFxSequenceNumber,
} from "../../src/ABE_Showfile/Presets/RigFx";

test("grupa RIG Group: po prefiksie, najnizszy numer, bez wielkosci liter", () => {
    assert.equal(FindRigGroup([{ number: 3, name: "Z01 ALL" }]), null);
    const hit = FindRigGroup([{ number: 9, name: "rig group B" }, { number: 4, name: "RIG Group A" }, { number: 2, name: "My RIG Group" }]);
    assert.deepEqual(hit, { number: 4, name: "RIG Group A", count: 2 });
});

test("kombinacje: unikalne sloty/sekwencje, kazdy ksztalt istnieje", () => {
    const combos = GetRigFxCombos();
    assert.equal(new Set(combos.map((c) => c.slot)).size, combos.length);
    for (const c of combos) {
        const lines = GetRigFxLines(c);
        assert.equal(lines.length, (c.dim !== null ? 1 : 0) + (c.move !== null ? 1 : 0), c.key);
        assert.ok(lines.length >= 1);
    }
});

test("rate Move osobno od Dim", () => {
    const combo = GetRigFxCombos().filter((c) => c.moveRate !== undefined)[0];
    const lines = GetRigFxLines(combo);
    assert.equal(lines[1].speed, combo.moveRate);
});

test("komendy: dwie linie przepisu, jeden master 3.3, CueFade, Cook na koncu", () => {
    const combo = GetRigFxCombos()[0];
    const commands = BuildRigFxCommands(combo, 77, 1);
    const seq = GetRigFxSequenceNumber(combo.slot);
    assert.ok(commands.indexOf("Assign Group 77 At Programmer 0.1 /Embed") >= 0);
    assert.ok(commands.indexOf("Assign Group 77 At Programmer 0.2 /Embed") >= 0);
    assert.ok(commands.indexOf("Assign Master 3.3 At Sequence " + String(seq) + " \"SpeedMaster\"") >= 0);
    assert.ok(commands.some((c) => c.indexOf("CueFade") >= 0));
    assert.equal(commands[commands.length - 2], "Cook Sequence " + String(seq) + " /Overwrite /NoConfirm");
    assert.equal(commands[commands.length - 1], "ClearAll");
    assert.ok(!BuildRigFxCommands(combo, 77, null).some((c) => c.indexOf("CueFade") >= 0));
});

test("layout 16: etykieta + kafelek na efekt + STOP", () => {
    const plan = BuildRigFxLayoutPlan();
    assert.equal(plan.length, GetRigFxCombos().length + 3);
    assert.equal(plan[0].kind, "LABEL");
    assert.equal(plan[plan.length - 2].kind, "MACRO");
    assert.equal(plan[plan.length - 1].kind, "SEQUENCE");
    assert.deepEqual(BuildRigFxStopLines().length, 1);
});

test("przelacznik dimmera: dwa cue ON/OFF na grupie rigu, Cook na koncu", () => {
    const commands = BuildRigDimSwitchCommands(77, 0.5);
    assert.ok(commands.indexOf("Assign Group 77 At Sequence 9010 Cue 1 Part 1.1") >= 0);
    assert.ok(commands.indexOf("Assign Group 77 At Sequence 9010 Cue 2 Part 1.1") >= 0);
    assert.ok(commands.indexOf("Label Sequence 9010 Cue 2 \"OFF\"") >= 0);
    assert.ok(commands.some((c) => c.indexOf("CueFade") >= 0));
    assert.equal(commands[commands.length - 2], "Cook Sequence 9010 /Overwrite /NoConfirm");
});

test("wyglad RIG: kazda sekwencja, przelacznik i STOP dostaja appearance", () => {
    const commands = BuildRigFxAppearanceCommands();
    for (const combo of GetRigFxCombos()) {
        assert.ok(commands.some((c) => c.indexOf("At Sequence " + String(GetRigFxSequenceNumber(combo.slot))) >= 0), combo.key);
    }
    assert.ok(commands.some((c) => c.indexOf("At Sequence 9010 Cue 2") >= 0));
    assert.ok(commands.some((c) => c.indexOf("At Macro 8001") >= 0));
});
