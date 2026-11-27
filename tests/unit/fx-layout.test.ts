import { test } from "node:test";
import assert from "node:assert/strict";
import {
    ABEFxLayoutConfig,
    BuildFxLayoutPlan,
    BuildFxLayoutRetired,
    BuildFxMacroCreationCommands,
    BuildFxMacros,
} from "../../src/ABE_Showfile/Presets/FxLayout";
import { ABECurrentLayoutElement, DiffLayout, IsLayoutInSync } from "../../src/ABE_Showfile/Presets/LayoutSync";

function Zone(id: number, name: string) {
    return { id, key: "Z" + String(id).padStart(2, "0"), name, start: id * 1000, end: id * 1000 + 999 };
}

const CONFIG: ABEFxLayoutConfig = {
    layoutNumber: 11, layoutName: "DIM FX", tag: "T", family: "DIMFX", dimSwitch: true,
    stopKind: 2, stopAllMacro: 301, shapes: [1, 8, 3], keys: ["WAVE", "CENTER", "CHASE"],
    rows: () => [],
    sequence: (zone, shape) => zone.start + 200 + shape,
};

const ROWS = [
    { zone: Zone(1, "Viper"), groups: [10] },
    { zone: Zone(2, "BMFL"), groups: [20, 21] },
];

function Applied(plan: ReturnType<typeof BuildFxLayoutPlan>): ABECurrentLayoutElement[] {
    return plan.map((element, i) => ({ ...element, index: i + 1 }));
}

test("fx layout: header + one row per zone, dimmer switch / shapes / stop columns", () => {
    const plan = BuildFxLayoutPlan(CONFIG, ROWS);
    /* header: label + STOP ALL; per zone: label + bulb + 3 shapes + stop */
    assert.equal(plan.length, 2 + 2 * 6);
    const stopAll = plan[1];
    assert.equal(stopAll.number, 301);
    assert.equal(stopAll.x, 150 + 4 * 50);
    const sw = plan.find((e) => e.kind === "SEQUENCE" && e.number === 2190);
    assert.ok(sw && sw.x === 150 && sw.y === -100);
    const seq = plan.find((e) => e.kind === "SEQUENCE" && e.number === 2201);
    assert.ok(seq && seq.x === 200 && seq.y === -100);
    assert.ok(plan.every((e) => e.showName !== true));
});

test("fx layout: empty rows give an empty plan", () => {
    assert.deepEqual(BuildFxLayoutPlan(CONFIG, []), []);
});

test("fx layout: switching a zone off removes its row and closes the gap", () => {
    const before = BuildFxLayoutPlan(CONFIG, ROWS);
    const selected = [ROWS[1]];
    const diff = DiffLayout(BuildFxLayoutPlan(CONFIG, selected), Applied(before), BuildFxLayoutRetired(CONFIG, ROWS, selected));
    /* label + bulb + 3 shapes + stop of zone 1 */
    assert.equal(diff.remove.length, 6);
    /* zone 2 row moves up: 6 elements */
    assert.equal(diff.move.length, 6);
    assert.deepEqual(diff.add, []);
});

test("fx layout: applying the plan again is idempotent", () => {
    const plan = BuildFxLayoutPlan(CONFIG, ROWS);
    assert.ok(IsLayoutInSync(DiffLayout(plan, Applied(plan), BuildFxLayoutRetired(CONFIG, ROWS, ROWS))));
});

test("fx macros: stop per zone and stop all", () => {
    const macros = BuildFxMacros(CONFIG, ROWS);
    assert.equal(macros.length, 2 + 1);
    const stop1 = macros.find((m) => m.number === 312);
    assert.deepEqual(stop1 && stop1.lines, ["Off Sequence 1201 + 1208 + 1203"]);
    const all = macros.find((m) => m.number === 301);
    assert.deepEqual(all && all.lines, ["Off Sequence 1201 + 1208 + 1203 + 2201 + 2208 + 2203"]);
    const commands = BuildFxMacroCreationCommands(macros[0]);
    assert.equal(commands[0], "Store Macro 312 /Overwrite");
});

test("fx layout: one FX EDIT button in the header, next to STOP ALL", () => {
    const cfg: ABEFxLayoutConfig = { ...CONFIG, editMacro: 3390, legacyEditBase: 3400 };
    const plan = BuildFxLayoutPlan(cfg, ROWS);
    assert.equal(plan.length, 3 + 2 * 6);
    const edit = plan.find((e) => e.kind === "MACRO" && e.number === 3390);
    const stopAll = plan.find((e) => e.kind === "MACRO" && e.number === 301);
    assert.ok(edit && stopAll && edit.y === stopAll.y && edit.x === stopAll.x - 50);
    const macros = BuildFxMacros(cfg, ROWS);
    const m = macros.find((x) => x.number === 3390);
    assert.ok(m && m.toCmdline === true && m.lines[0] === "Call Plugin 1 'EDITFX:");
    const commands = BuildFxMacroCreationCommands(m as any);
    assert.ok(commands.indexOf("Set Macro 3390.1 Property \"Command\" \"Call Plugin 1 'EDITFX:\"") >= 0);
    assert.ok(commands.indexOf("Set Macro 3390.1 Property \"AddToCmdline\" \"Yes\"") >= 0);
    assert.ok(commands.indexOf("Set Macro 3390.1 Property \"Execute\" \"No\"") >= 0);
    assert.ok(IsLayoutInSync(DiffLayout(plan, Applied(plan), BuildFxLayoutRetired(cfg, ROWS, ROWS))));
});

test("fx layout: legacy per-effect EDIT tiles are retired", () => {
    const cfg: ABEFxLayoutConfig = { ...CONFIG, editMacro: 3390, legacyEditBase: 3400 };
    const plan = BuildFxLayoutPlan(cfg, ROWS);
    const withOld = Applied(plan).concat([{ kind: "MACRO", number: 3418, x: 200, y: -50, w: 50, h: 50, showName: false, index: 99 } as any]);
    const diff = DiffLayout(plan, withOld, BuildFxLayoutRetired(cfg, ROWS, ROWS));
    assert.equal(diff.remove.length, 1);
});
