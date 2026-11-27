import { test } from "node:test";
import assert from "node:assert/strict";
import { BuildMoveFxCommands, BuildMoveFxMasterCommands, BuildMoveFxPlan, GetMoveFxSequenceNumber, GetMoveFxShapes } from "../../src/ABE_Showfile/Presets/MoveFx";
import { MOVE_FX_LAYOUT } from "../../src/ABE_Showfile/Presets/MoveFxLayout";
import {
    BuildFxLayoutPlan,
    BuildFxLayoutRetired,
    BuildFxMacros,
} from "../../src/ABE_Showfile/Presets/FxLayout";
import { DiffLayout } from "../../src/ABE_Showfile/Presets/LayoutSync";

function Zone(id: number, name: string) {
    return { id, key: "Z" + String(id).padStart(2, "0"), name, start: id * 1000, end: id * 1000 + 999 };
}

const ROWS = [
    { zone: Zone(1, "Viper"), groups: [10] },
    { zone: Zone(2, "BMFL"), groups: [20, 21] },
];

test("move fx: 9 effects, unique slots 1..9, sequences zone.start + 700 + slot", () => {
    const shapes = GetMoveFxShapes();
    assert.equal(shapes.length, 9);
    assert.deepEqual(shapes.map((s) => s.slot), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
    assert.equal(new Set(shapes.map((s) => s.key)).size, 9);
    assert.equal(GetMoveFxSequenceNumber(Zone(2, "x"), 3), 2703);
    /* clear of DIM FX 200+, COL FX 300+, colours 400+ (1..36), POS 500+ (1..10) */
    for (const s of shapes) assert.ok(s.slot + 700 > 536 && s.slot < 100);
});

test("move fx: recipe commands carry group, shape, Pan ref steps, speed master and OffWhenOverridden before Cook", () => {
    const circle = GetMoveFxShapes()[0];
    const item = {
        sequence: 1701, name: "FX Z01 Move Circle", group: 10, zoneKey: "Z01", shape: circle,
        phaseFrom: 0, phaseTo: -360, speed: 30, speedMaster: 3,
    };
    const commands = BuildMoveFxCommands(item);
    assert.ok(commands.indexOf("Assign Group 10 At Programmer 0.1 /Embed") >= 0);
    assert.ok(commands.indexOf("Assign Shape 14 At Programmer 0.1 /Embed") >= 0);
    assert.ok(commands.indexOf("Assign Preset 2.23 At Sequence 1701 Cue 1 Part 0.1.1.1.1 /Embed") >= 0);
    assert.ok(commands.indexOf("Assign Preset 2.24 At Sequence 1701 Cue 1 Part 0.1.1.2.1 /Embed") >= 0);
    assert.ok(commands.indexOf("Assign Master 3.3 At Sequence 1701 \"SpeedMaster\"") >= 0);
    const off = commands.indexOf("Set Sequence 1701 Property \"OffWhenOverridden\" \"Yes\"");
    const cook = commands.indexOf("Cook Sequence 1701 /Overwrite /NoConfirm");
    assert.ok(off >= 0 && cook > off);
    assert.equal(commands[commands.length - 1], "ClearAll");
    assert.deepEqual(BuildMoveFxMasterCommands(), ["Store Master 3.3", "Label Master 3.3 \"MOVE FX\""]);
});

test("move fx: layout fade lands on Cue 1 before Cook, none when null", () => {
    const item = { sequence: 1701, name: "n", group: 10, zoneKey: "Z01", shape: GetMoveFxShapes()[0], phaseFrom: 0, phaseTo: -360, speed: 30 };
    const withFade = BuildMoveFxCommands(item, 2);
    const fade = withFade.indexOf("Set Sequence 1701 Cue 1 Property \"CueFade\" \"2\"");
    assert.ok(fade >= 0 && fade < withFade.indexOf("Cook Sequence 1701 /Overwrite /NoConfirm"));
    assert.ok(!BuildMoveFxCommands(item, null).some((c) => c.indexOf("CueFade") >= 0));
});

test("move fx: tilt effects use the STRAIGHT LOW / UP steps, pan effects the Pan refs", () => {
    const shapes = GetMoveFxShapes();
    const tilt = shapes.find((s) => s.key === "TILT_SINE");
    const pan = shapes.find((s) => s.key === "PAN_SINE");
    assert.deepEqual(tilt && tilt.steps, [{ pool: 2, number: 1 }, { pool: 2, number: 3 }]);
    assert.deepEqual(pan && pan.steps, [{ pool: 2, number: 23 }, { pool: 2, number: 24 }]);
});

test("move fx: no pan/tilt fixtures give an empty plan", () => {
    assert.deepEqual(BuildMoveFxPlan([]), []);
});

test("move fx layout: header + one row per zone (label + 9 effects + stop), layout 14, family POSFX", () => {
    assert.equal(MOVE_FX_LAYOUT.layoutNumber, 14);
    assert.equal(MOVE_FX_LAYOUT.family, "POSFX");
    const plan = BuildFxLayoutPlan(MOVE_FX_LAYOUT, ROWS);
    assert.equal(plan.length, 2 + 2 * 11);
    const stopAll = plan[1];
    assert.equal(stopAll.number, 303);
    assert.equal(stopAll.x, 150 + 9 * 50);
    const seq = plan.find((e) => e.kind === "SEQUENCE" && e.number === 1701);
    assert.ok(seq && seq.x === 150 && seq.y === -50);
    const stop = plan.find((e) => e.kind === "MACRO" && e.number === 314);
    assert.ok(stop, "zone STOP macro 300 + id * 10 + 4");
    assert.ok(plan.find((e) => e.kind === "MACRO" && e.number === 324));
});

test("move fx layout: STOP macros switch off the zone's nine sequences, STOP ALL every zone", () => {
    const macros = BuildFxMacros(MOVE_FX_LAYOUT, ROWS);
    const stop1 = macros.find((m) => m.number === 314);
    assert.ok(stop1);
    assert.equal(stop1.lines[0], "Off Sequence 1701 + 1702 + 1703 + 1704 + 1705 + 1706 + 1707 + 1708 + 1709");
    const all = macros.find((m) => m.number === 303);
    assert.ok(all && all.lines[0].indexOf("2709") > 0 && all.lines[0].indexOf("1701") > 0);
    assert.equal(macros.find((m) => m.name === "FX EDIT"), undefined);
});

test("move fx layout: switching a zone off retires its row and moves the rest", () => {
    const before = BuildFxLayoutPlan(MOVE_FX_LAYOUT, ROWS).map((e, i) => ({ ...e, index: i + 1 }));
    const selected = [ROWS[1]];
    const retired = BuildFxLayoutRetired(MOVE_FX_LAYOUT, ROWS, selected);
    /* zone 1: 9 sequences + stop (+ legacy bulb macros of both zones) */
    assert.ok(retired.some((e) => e.kind === "SEQUENCE" && e.number === 1701));
    assert.ok(retired.some((e) => e.kind === "MACRO" && e.number === 314));
    const diff = DiffLayout(BuildFxLayoutPlan(MOVE_FX_LAYOUT, selected), before, retired);
    assert.equal(diff.remove.length, 11);
    assert.equal(diff.move.length, 11);
    assert.deepEqual(diff.add, []);
});
