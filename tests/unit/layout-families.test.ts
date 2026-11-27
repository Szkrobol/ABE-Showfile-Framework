import { test } from "node:test";
import assert from "node:assert/strict";
import { BuildColorLayoutPlan, BuildColorLayoutRetired } from "../../src/ABE_Showfile/Presets/ColorLayout";
import {
    AnyFamilyEnabled, FamilyVarName, FilterZonesByFamily, IsFamilyEnabled,
} from "../../src/ABE_Showfile/Presets/LayoutFamilies";
import { ABECurrentLayoutElement, DiffLayout, IsLayoutInSync } from "../../src/ABE_Showfile/Presets/LayoutSync";

function Zone(id: number, name: string) {
    return { id, key: "Z" + String(id).padStart(2, "0"), name, start: id * 1000, end: id * 1000 + 999 };
}

const THREE = [Zone(1, "Viper"), Zone(2, "BMFL"), Zone(3, "Spot")];
const AllOn = () => null;
const Off = (...names: string[]) => (name: string) => (names.indexOf(name) >= 0 ? "0" : null);

function Applied(plan: ReturnType<typeof BuildColorLayoutPlan>): ABECurrentLayoutElement[] {
    return plan.map((element, i) => ({ ...element, index: i + 1 }));
}

test("matrix: unset means enabled, variable names are stable", () => {
    assert.equal(FamilyVarName(2, "COL"), "ABE_Fam_Z02_COL");
    assert.ok(IsFamilyEnabled(2, "COL", AllOn));
    assert.ok(!IsFamilyEnabled(2, "COL", Off("ABE_Fam_Z02_COL")));
    assert.ok(IsFamilyEnabled(2, "POS", Off("ABE_Fam_Z02_COL")));
});

test("matrix: a switched-off zone drops out of the filter", () => {
    const zones = FilterZonesByFamily(THREE, "COL", Off("ABE_Fam_Z02_COL"));
    assert.deepEqual(zones.map((z) => z.id), [1, 3]);
    assert.ok(!AnyFamilyEnabled(THREE, "COLFX", Off("ABE_Fam_Z01_COLFX", "ABE_Fam_Z02_COLFX", "ABE_Fam_Z03_COLFX")));
});

test("matrix: switching a zone off removes its label and tiles and closes the gap", () => {
    const before = BuildColorLayoutPlan(THREE);
    const selection = { zones: [THREE[0], THREE[2]], showFx: true };
    const after = BuildColorLayoutPlan(selection.zones, true);
    const diff = DiffLayout(after, Applied(before), BuildColorLayoutRetired(THREE, selection));
    /* label + 18 tiles of zone 2 */
    assert.equal(diff.remove.length, 19);
    /* zone 3 row and the FX row move up: 19 + 19 */
    assert.equal(diff.move.length, 38);
    assert.deepEqual(diff.add, []);
});

test("matrix: COL FX off for all zones removes the FX COLOR row", () => {
    const before = BuildColorLayoutPlan(THREE);
    const selection = { zones: THREE, showFx: false };
    const diff = DiffLayout(BuildColorLayoutPlan(THREE, false), Applied(before), BuildColorLayoutRetired(THREE, selection));
    assert.equal(diff.remove.length, 19);
    assert.deepEqual(diff.move, []);
});

test("matrix: applying the plan again is idempotent", () => {
    const selection = { zones: [THREE[0], THREE[2]], showFx: true };
    const plan = BuildColorLayoutPlan(selection.zones, true);
    assert.ok(IsLayoutInSync(DiffLayout(plan, Applied(plan), BuildColorLayoutRetired(THREE, selection))));
});
