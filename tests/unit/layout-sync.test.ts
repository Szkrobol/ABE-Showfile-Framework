import { test } from "node:test";
import assert from "node:assert/strict";
import { BuildColorLayoutPlan } from "../../src/ABE_Showfile/Presets/ColorLayout";
import { ABECurrentLayoutElement, DiffLayout, IsLayoutInSync } from "../../src/ABE_Showfile/Presets/LayoutSync";

function Zone(id: number, name: string) {
    return { id, key: "Z" + String(id).padStart(2, "0"), name, start: id * 1000, end: id * 1000 + 999 };
}

/* what the layout holds after a build from this plan */
function Applied(plan: ReturnType<typeof BuildColorLayoutPlan>): ABECurrentLayoutElement[] {
    return plan.map((element, i) => ({ ...element, index: i + 1 }));
}

const THREE = [Zone(1, "Viper"), Zone(2, "BMFL"), Zone(3, "Spot")];

test("sync: a layout built from the plan is in sync (idempotent)", () => {
    const plan = BuildColorLayoutPlan(THREE);
    assert.ok(IsLayoutInSync(DiffLayout(plan, Applied(plan))));
});

test("sync: a new zone adds its row and moves the FX row down", () => {
    const before = BuildColorLayoutPlan([Zone(1, "Viper"), Zone(2, "BMFL")]);
    const after = BuildColorLayoutPlan(THREE);
    const diff = DiffLayout(after, Applied(before));
    /* label + 18 sequence tiles of the new zone */
    assert.equal(diff.add.length, 19);
    assert.ok(diff.add.every((e) => e.kind === "SEQUENCE" || e.text === "Spot"));
    /* FX label + 18 FX macros shift down one row */
    assert.equal(diff.move.length, 19);
    assert.ok(diff.move.every((m) => m.y === -250));
    assert.deepEqual(diff.remove, []);
});

test("sync: removing a zone from the middle closes the gap (rows move up), its label is removed", () => {
    const before = BuildColorLayoutPlan(THREE);
    const after = BuildColorLayoutPlan([Zone(1, "Viper"), Zone(3, "Spot")]);
    /* MA3 removes the tiles of deleted sequences by itself */
    const current = Applied(before).filter((e) => !(e.kind === "SEQUENCE" && e.number >= 2000 && e.number < 3000));
    const diff = DiffLayout(after, current);
    assert.deepEqual(diff.add, []);
    assert.equal(diff.remove.length, 1); /* the "BMFL" label */
    /* Spot row (-150 -> -100) and the FX row (-250 -> -200) move: 19 + 19 elements */
    assert.equal(diff.move.length, 38);
    assert.ok(diff.move.some((m) => m.y === -100));
});

test("sync: more colours add the missing columns only", () => {
    const plan = BuildColorLayoutPlan([Zone(1, "Viper")]);
    const current = Applied(plan).filter((e) => e.x < 150 + 17 * 50); /* the last colour column is missing */
    const diff = DiffLayout(plan, current);
    assert.equal(diff.add.length, 3); /* ALL, Z01 and FX tile of the last colour */
    assert.deepEqual(diff.move, []);
});

test("sync: a tile moved off the grid by the operator is not touched", () => {
    const plan = BuildColorLayoutPlan([Zone(1, "Viper")]);
    const current = Applied(plan);
    current[3] = { ...current[3], x: current[3].x + 17, y: current[3].y - 9 };
    assert.ok(IsLayoutInSync(DiffLayout(plan, current)));
});

test("sync: objects outside the plan (the operator's own tiles) are left alone; the blank element is ignored", () => {
    const plan = BuildColorLayoutPlan([Zone(1, "Viper")]);
    const current = Applied(plan);
    current.push({ kind: "MACRO", number: 999, text: "", x: 5000, y: 0, w: 50, h: 50, index: current.length + 1 });
    current.push({ kind: "LABEL", number: 0, text: "", x: 0, y: 0, w: 50, h: 50, index: current.length + 1 });
    assert.ok(IsLayoutInSync(DiffLayout(plan, current)));
});

test("sync: removals are listed highest index first", () => {
    const plan = BuildColorLayoutPlan([Zone(1, "Viper")]);
    const current = Applied(plan);
    current.push({ kind: "LABEL", number: 0, text: "OLD A", x: 0, y: -500, w: 150, h: 50, index: current.length + 1 });
    current.push({ kind: "LABEL", number: 0, text: "OLD B", x: 0, y: -550, w: 150, h: 50, index: current.length + 1 });
    const diff = DiffLayout(plan, current);
    assert.deepEqual(diff.remove, [current.length, current.length - 1]);
});
