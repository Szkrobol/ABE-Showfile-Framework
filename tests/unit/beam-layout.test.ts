import { test } from "node:test";
import assert from "node:assert/strict";
import {
    BuildOptAppearanceCommands,
    BuildOptEntries,
    BuildOptIconImportCommand,
    BuildOptLayoutPlan,
    BuildOptLayoutRetired,
    BuildOptOffMacroCommands,
    BuildOptOverflowNote,
    CountOptOverflow,
    GetGoboIconKey,
    GetOptOffMacroNumber,
    OptIconShowsName,
    BuildOptSequenceCommands,
    ClassifyBeamKey,
    ComputeOptLayoutDiff,
    GetOptIconKey,
    GetOptIcons,
    GetOptIconOffAppearance,
    GetOptIconOnAppearance,
    GetOptSequenceNumber,
} from "../../src/ABE_Showfile/Presets/BeamLayout";
import { ABECurrentLayoutElement, DiffLayout, IsLayoutInSync } from "../../src/ABE_Showfile/Presets/LayoutSync";

function Zone(id: number, name: string) {
    return { id, key: "Z" + String(id).padStart(2, "0"), name, start: id * 1000, end: id * 1000 + 999 };
}

const ENTRIES1 = BuildOptEntries(
    [{ pool: 3, preset: 1000, key: "G1", label: "Viper Gobo1 Open" }, { pool: 3, preset: 1001, key: "G2", label: "Viper Gobo1 Star" }],
    [{ pool: 5, preset: 1000, key: "BEAM_PRISM_1", label: "Viper Prism 1" }, { pool: 5, preset: 1001, key: "BEAM_FROST_1", label: "Viper Frost Light" }],
    [{ pool: 6, preset: 1000, key: "ZOOM_NARROW", label: "Viper Zoom Narrow" }],
);
const ROWS = [
    { zone: Zone(1, "Viper"), group: 1003, entries: ENTRIES1 },
    { zone: Zone(2, "BMFL"), group: 2003, entries: ENTRIES1.slice(0, 2) },
];

function Applied(plan: ReturnType<typeof BuildOptLayoutPlan>): ABECurrentLayoutElement[] {
    return plan.map((element, i) => ({ ...element, index: i + 1 }));
}

test("opt layout: entries in pool order Gobo -> Beam -> Zoom with kinds", () => {
    assert.deepEqual(ENTRIES1.map((e) => e.kind), ["GOBO", "GOBO", "PRISM", "FROST", "ZOOM"]);
    assert.equal(ClassifyBeamKey("BEAM_SHUTTER_3"), "BEAM");
});

test("opt layout: header + one row per zone, one 50x50 tile per preset, sequences zone.start + 600 + slot", () => {
    const plan = BuildOptLayoutPlan(ROWS);
    assert.equal(plan.length, 1 + 2 + 5 + 2 + 2);
    const first = plan.find((e) => e.kind === "SEQUENCE" && e.number === 1601);
    assert.ok(first && first.x === 150 && first.y === -50 && first.w === 50 && first.h === 50);
    const last = plan.find((e) => e.kind === "SEQUENCE" && e.number === 1605);
    assert.ok(last && last.x === 150 + 4 * 50);
    assert.ok(plan.find((e) => e.kind === "SEQUENCE" && e.number === 2602 && e.y === -100));
    assert.deepEqual(BuildOptLayoutPlan([]), []);
    assert.equal(GetOptSequenceNumber(ROWS[0].zone, 99), 1699);
});

test("opt layout: icon buttons hide the name, buttons without icon show it", () => {
    const plan = BuildOptLayoutPlan(ROWS);
    const byNumber = (n: number) => plan.find((e) => e.kind === "SEQUENCE" && e.number === n)!;
    assert.equal(byNumber(1601).showName, true);   // gobo without known number: default icon + name
    assert.equal(byNumber(1603).showName, false);  // prism
    assert.equal(byNumber(1604).showName, false);  // frost light
    assert.equal(byNumber(1605).showName, false);  // zoom narrow
});

test("opt sequence: one cue = master group + zone-local preset, exclusive, fade only when given", () => {
    const commands = BuildOptSequenceCommands(ROWS[0].zone, 1003, ENTRIES1[3], 4);
    assert.ok(commands.indexOf("Store Sequence 1604 Cue 1 Part 1.1 /Overwrite /NoConfirm") >= 0);
    assert.ok(commands.indexOf("Assign Group 1003 At Sequence 1604 Cue 1 Part 1.1") >= 0);
    assert.ok(commands.indexOf("Assign Preset 5.1001 At Sequence 1604 Cue 1 Part 1.1") >= 0);
    assert.ok(commands.indexOf("Set Sequence 1604 Property \"OffWhenOverridden\" \"Yes\"") >= 0);
    assert.ok(commands.every((c) => c.indexOf("CueFade") < 0));
    const faded = BuildOptSequenceCommands(ROWS[0].zone, 1003, ENTRIES1[3], 4, 2);
    assert.ok(faded.some((c) => c === "Set Sequence 1604 Cue 1 Property \"CueFade\" \"2\""));
    const zero = BuildOptSequenceCommands(ROWS[0].zone, 1003, ENTRIES1[3], 4, 0);
    assert.ok(zero.some((c) => c.indexOf("CueFade") >= 0));
});

test("opt layout: switching a zone off removes its row; idempotent; shorter preset list retires the tail", () => {
    const before = BuildOptLayoutPlan(ROWS);
    assert.ok(IsLayoutInSync(DiffLayout(before, Applied(before), BuildOptLayoutRetired(ROWS, ROWS))));
    const selected = [ROWS[1]];
    const diff = DiffLayout(BuildOptLayoutPlan(selected), Applied(before), BuildOptLayoutRetired(ROWS, selected));
    assert.equal(diff.remove.length, 7); // label + 5 tiles + OFF macro of zone 1; header label stays
    assert.deepEqual(diff.add, []);
    const shorter = [{ ...ROWS[0], entries: ROWS[0].entries.slice(0, 3) }, ROWS[1]];
    const d2 = DiffLayout(BuildOptLayoutPlan(shorter), Applied(before), BuildOptLayoutRetired(ROWS, shorter));
    assert.equal(d2.remove.length, 2);
    assert.equal(ComputeOptLayoutDiff([], Applied(before)).add.length, 0);
});

test("opt icons: existing tsz files, unique numbers, outside colour / FX / POS ranges", () => {
    const icons = GetOptIcons();
    for (const icon of icons) assert.match(icon.file, /^tsz_[a-z0-9_]+_inactive$/);
    assert.equal(new Set(icons.map((i) => i.key)).size, icons.length);
    const numbers = icons.flatMap((i) => [GetOptIconOffAppearance(i.key), GetOptIconOnAppearance(i.key)]);
    assert.equal(new Set(numbers).size, numbers.length);
    assert.ok(Math.min(...numbers) > 738 && Math.max(...numbers) < 900);
    assert.equal(BuildOptIconImportCommand(icons[0], "C:/lib"), "Import Image \"Images\".961 /File \"tsz_zoom_narrow_inactive.png.xml\" /Path \"C:/lib\" /nc");
    assert.equal(GetOptIconKey(ENTRIES1[0]), "GOBO_11");
    assert.equal(BuildOptAppearanceCommands(ROWS[0].zone, ENTRIES1[0], 1).length, 2);
    assert.equal(BuildOptAppearanceCommands(ROWS[0].zone, ENTRIES1[4], 5).length, 2);
});

test("T24: gobo name -> icon (tylko istniejace pliki 11/12/13/21/22/23), reszta = ikona domyslna z nazwa", () => {
    assert.equal(GetGoboIconKey("Gobo 12 Star"), "GOBO_12");
    assert.equal(GetGoboIconKey("Viper Gobo23"), "GOBO_23");
    assert.equal(GetGoboIconKey("gobo 14"), null);
    assert.equal(GetGoboIconKey("Open"), null);
    const known = { kind: "GOBO" as const, pool: 3, preset: 1, key: "G", label: "Gobo 21" };
    const unknown = { ...known, label: "Star" };
    assert.equal(GetOptIconKey(known), "GOBO_21");
    assert.equal(OptIconShowsName(known), false);
    assert.equal(GetOptIconKey(unknown), "GOBO_11");
    assert.equal(OptIconShowsName(unknown), true);
    const files = GetOptIcons().filter((i) => i.key.indexOf("GOBO_") === 0).map((i) => i.file);
    assert.deepEqual(files, ["tsz_gobo11_inactive", "tsz_gobo12_inactive", "tsz_gobo13_inactive", "tsz_gobo21_inactive", "tsz_gobo22_inactive", "tsz_gobo23_inactive"]);
});

test("T24: kafelek optics off - makro per strefa, ostatni w wierszu, sprzatany gdy strefa znika", () => {
    const zone = ROWS[0].zone;
    assert.equal(GetOptOffMacroNumber(zone), 8101);
    const commands = BuildOptOffMacroCommands(zone, 3);
    assert.equal(commands[0], "Store Macro 8101 /Overwrite");
    assert.ok(commands.indexOf("Set Macro 8101.3 Property \"Command\" 'Off Sequence 1603'") >= 0);
    assert.equal(commands.some((c) => c.indexOf("1604") >= 0), false);
    const plan = BuildOptLayoutPlan(ROWS);
    const macro = plan.find((e) => e.kind === "MACRO" && e.number === 8101);
    assert.ok(macro && macro.x === 150 + 5 * 50 && macro.y === -50);
    const retired = BuildOptLayoutRetired(ROWS, [ROWS[1]]);
    assert.ok(retired.some((e) => e.kind === "MACRO" && e.number === 8101));
    assert.equal(retired.some((e) => e.kind === "MACRO" && e.number === 8102), false);
});

test("T24: limit 99 - nadmiar jest liczony i zglaszany, plan nie przekracza 99 kafelkow", () => {
    const many = (n: number, pool: number) => Array.from({ length: n }, (_, i) => ({ pool, preset: 1000 + i, key: "BEAM_X_" + String(i), label: "p" + String(i) }));
    const entries = BuildOptEntries(many(60, 3), many(30, 5), many(20, 6));
    assert.equal(entries.length, 99);
    assert.equal(CountOptOverflow(many(60, 3), many(30, 5), many(20, 6)), 11);
    assert.equal(CountOptOverflow(many(10, 3), [], []), 0);
    assert.ok(BuildOptOverflowNote(Zone(1, "V"), 11).indexOf("11") >= 0);
    const plan = BuildOptLayoutPlan([{ zone: Zone(1, "V"), group: 1, entries }]);
    assert.equal(plan.filter((e) => e.kind === "SEQUENCE").length, 99);
});
