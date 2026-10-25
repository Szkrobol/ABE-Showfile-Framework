import { test } from "node:test";
import assert from "node:assert/strict";
import {
    BuildColorLayoutCommands,
    BuildColorLayoutPlan,
    LAYOUT_LABEL_WIDTH,
    LAYOUT_TILE,
} from "../../src/ABE_Showfile/Presets/ColorLayout";

function Zone(id: number, name: string) {
    return { id, key: "Z" + String(id).padStart(2, "0"), name, start: id * 1000, end: id * 1000 + 999 };
}

const ZONES = [Zone(1, "Viper"), Zone(2, "BMFL")];

test("layout: ALL row of macros, a row of sequences per zone, a gap, then the FX row of macros", () => {
    const plan = BuildColorLayoutPlan(ZONES);
    /* 18 colours: (ALL + 2 zones + FX) rows of 18 tiles plus a label per row */
    assert.equal(plan.length, 4 * 18 + 4);

    const rows = new Map<number, typeof plan>();
    for (const element of plan) rows.set(element.y, [...(rows.get(element.y) ?? []), element]);
    assert.deepEqual([...rows.keys()].sort((a, b) => b - a), [0, -50, -100, -200]);

    const all = rows.get(0)!;
    assert.equal(all[0].kind, "LABEL");
    assert.equal(all[0].text, "ALL");
    assert.deepEqual(all.slice(1, 4).map((e) => [e.kind, e.number]), [["MACRO", 51], ["MACRO", 52], ["MACRO", 53]]);

    const viper = rows.get(-50)!;
    assert.equal(viper[0].text, "Viper");
    assert.deepEqual(viper.slice(1, 3).map((e) => [e.kind, e.number]), [["SEQUENCE", 1401], ["SEQUENCE", 1402]]);
    assert.equal(rows.get(-100)![1].number, 2401);

    const fx = rows.get(-200)!;
    assert.equal(fx[0].text, "FX COLOR");
    assert.deepEqual(fx.slice(1, 3).map((e) => [e.kind, e.number]), [["MACRO", 71], ["MACRO", 72]]);
});

test("tiles are 50 wide in a column grid after the label column; no two elements overlap", () => {
    const plan = BuildColorLayoutPlan(ZONES);
    const tiles = plan.filter((e) => e.kind !== "LABEL");
    for (const tile of tiles) {
        assert.equal(tile.w, LAYOUT_TILE);
        assert.equal(tile.h, LAYOUT_TILE);
        assert.equal((tile.x - LAYOUT_LABEL_WIDTH) % LAYOUT_TILE, 0);
        assert.ok(tile.x >= LAYOUT_LABEL_WIDTH);
    }
    const spots = new Set(plan.map((e) => String(e.x) + "," + String(e.y)));
    assert.equal(spots.size, plan.length);
});

test("commands: a tile is assigned then positioned, a label is stored with its text; elements count from 1", () => {
    const commands = BuildColorLayoutCommands(BuildColorLayoutPlan(ZONES));
    assert.deepEqual(commands.slice(0, 3), ["Store Layout 10.1", "Set Layout 10.1 posx 0", "Set Layout 10.1 posy 0"]);
    assert.ok(commands.includes("Set Layout 10.1 'CustomTextText' 'ALL'"));
    /* the label (a blank element) is not given the settings MA3 rejects for it; the tile is */
    assert.equal(commands.includes("Set Layout 10.1 visibilitybar Hidden"), false);
    assert.equal(commands.includes("Set Layout 10.1 'Action' 'None'"), false);
    assert.ok(commands.includes("Set Layout 10.2 visibilitybar Hidden"));

    const assign = commands.indexOf("Assign Macro 51 At Layout 10");
    assert.ok(assign > 0);
    assert.equal(commands[assign + 1], "Set Layout 10.2 posx 150");
    assert.ok(commands.includes("Set Layout 10.2 'Action' 'Go+'"));
    assert.ok(commands.includes("Assign Sequence 1401 At Layout 10"));
    assert.equal(commands.filter((c) => c.startsWith("Assign ") || c.startsWith("Store Layout ")).length, 4 * 18 + 4);
});

test("no zones means no layout", () => {
    assert.deepEqual(BuildColorLayoutPlan([]), []);
});

test("appending (repair) numbers the new elements after the existing ones and adds only what is given", () => {
    const macros = BuildColorLayoutPlan(ZONES).filter((e) => e.kind === "MACRO");
    assert.equal(macros.length, 36);
    const commands = BuildColorLayoutCommands(macros, 136);
    assert.equal(commands[0], "Assign Macro 51 At Layout 10");
    assert.equal(commands[1], "Set Layout 10.136 posx 150");
    assert.equal(commands.filter((c) => c.startsWith("Assign ")).length, 36);
    assert.equal(commands.some((c) => c.startsWith("Assign Sequence")), false);
    assert.ok(commands.includes("Set Layout 10.171 'Action' 'Go+'"));
});
