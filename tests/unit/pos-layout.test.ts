import { test } from "node:test";
import assert from "node:assert/strict";
import {
    BuildPosLayoutPlan,
    BuildPosLayoutRetired,
    BuildPosSequenceCommands,
    GetPosKinds,
    GetPosSequenceNumber,
} from "../../src/ABE_Showfile/Presets/PosLayout";
import { ABECurrentLayoutElement, DiffLayout, IsLayoutInSync } from "../../src/ABE_Showfile/Presets/LayoutSync";

function Zone(id: number, name: string) {
    return { id, key: "Z" + String(id).padStart(2, "0"), name, start: id * 1000, end: id * 1000 + 999 };
}

const ROWS = [
    { zone: Zone(1, "Viper"), groups: [1001] },
    { zone: Zone(2, "BMFL"), groups: [2001, 2011] },
];

function Applied(plan: ReturnType<typeof BuildPosLayoutPlan>): ABECurrentLayoutElement[] {
    return plan.map((element, i) => ({ ...element, index: i + 1 }));
}

test("pos layout: header + one row per zone with 10 kind buttons", () => {
    const plan = BuildPosLayoutPlan(ROWS);
    assert.equal(plan.length, 1 + 2 * 11);
    const first = plan.find((e) => e.kind === "SEQUENCE" && e.number === 1501);
    assert.ok(first && first.x === 150 && first.y === -50);
    const last = plan.find((e) => e.kind === "SEQUENCE" && e.number === 2510);
    assert.ok(last && last.x === 150 + 9 * 50 && last.y === -100);
    assert.deepEqual(BuildPosLayoutPlan([]), []);
});

test("pos layout: height kinds have 3 cues LOW/MID/HIGH on global presets, singles one cue", () => {
    const kinds = GetPosKinds();
    assert.equal(kinds.length, 10);
    const fanIn = BuildPosSequenceCommands(ROWS[1].zone, ROWS[1].groups, kinds[1], 2);
    assert.ok(fanIn.indexOf("Store Sequence 2502 Cue 3 Part 1.2 /Overwrite /NoConfirm") >= 0);
    assert.ok(fanIn.indexOf("Assign Group 2011 At Sequence 2502 Cue 3 Part 1.2") >= 0);
    assert.ok(fanIn.indexOf("Assign Preset 2.6 At Sequence 2502 Cue 3 Part 1.2") >= 0);
    assert.ok(fanIn.indexOf("Label Sequence 2502 Cue 1 \"LOW\"") >= 0);
    assert.ok(fanIn.indexOf("Set Sequence 2502 Property \"OffWhenOverridden\" \"Yes\"") >= 0);
    const special = BuildPosSequenceCommands(ROWS[0].zone, ROWS[0].groups, kinds[9], 10);
    assert.ok(special.indexOf("Assign Preset 2.22 At Sequence 1510 Cue 1 Part 1.1") >= 0);
    assert.ok(special.every((c) => c.indexOf("Cue 2") < 0));
    assert.equal(GetPosSequenceNumber(ROWS[0].zone, 7), 1507);
});

test("pos layout: switching a zone off removes its row; plan is idempotent", () => {
    const before = BuildPosLayoutPlan(ROWS);
    assert.ok(IsLayoutInSync(DiffLayout(before, Applied(before), BuildPosLayoutRetired(ROWS, ROWS))));
    const selected = [ROWS[1]];
    const diff = DiffLayout(BuildPosLayoutPlan(selected), Applied(before), BuildPosLayoutRetired(ROWS, selected));
    assert.equal(diff.remove.length, 11);
    assert.equal(diff.move.length, 11);
    assert.deepEqual(diff.add, []);
});

test("pos icons: every kind has an icon, numbers do not collide with FX / colour ranges", async () => {
    const icons = await import("../../src/ABE_Showfile/Presets/FxIcons");
    const kinds = GetPosKinds();
    const list = icons.GetPosIcons();
    assert.equal(list.length, kinds.length);
    kinds.forEach((kind, i) => {
        assert.equal(list[i].kind, kind.key);
        assert.equal(list[i].slot, i + 1);
        assert.match(list[i].file, /^tsz_[a-z0-9_]+_inactive$/);
    });
    assert.equal(list[4].file, "tsz_x_inactive");
    assert.equal(list[6].file, "tsz_ambient_inactive");
    assert.equal(new Set(list.map((icon) => icon.file)).size, list.length);
    const taken = new Set<number>();
    for (const slot of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
        for (const n of [icons.GetPosIconOffAppearance(slot)]) { assert.ok(!taken.has(n)); taken.add(n); }
        for (let h = 1; h <= icons.GetPosIconHeights(slot); h++) {
            const n = icons.GetPosIconCueAppearance(slot, h);
            assert.ok(!taken.has(n)); taken.add(n);
        }
    }
    const fx = [...icons.GetFxIcons().keys()].flatMap((i) => [icons.GetFxIconOffAppearance(icons.GetFxIcons()[i].key), icons.GetFxIconOnAppearance(icons.GetFxIcons()[i].key)]);
    for (const n of fx) assert.ok(!taken.has(n));
    assert.ok(Math.min(...taken) >= 700 && Math.max(...taken) < 760);
    const images = new Set(list.map((icon) => icons.GetPosIconImageNumber(icon.slot)));
    assert.equal(images.size, 10);
    assert.ok(![...images].some((n) => n >= 920 && n < 940));
    assert.equal(icons.BuildPosIconImportCommand(list[0], "C:/lib"), "Import Image \"Images\".941 /File \"tsz_straight_down_inactive.png.xml\" /Path \"C:/lib\" /nc");
});

test("pos layout: tiles show the icon, not the name", () => {
    const plan = BuildPosLayoutPlan(ROWS);
    assert.ok(plan.filter((e) => e.kind === "SEQUENCE").every((e) => e.showName === false));
});
