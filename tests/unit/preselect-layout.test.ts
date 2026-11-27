import { test } from "node:test";
import assert from "node:assert/strict";
import { BuildPreselectPlan, PreselGroups, PreselMacroNumber, PreselRowGroup } from "../../src/ABE_Showfile/Presets/PreselectLayout";

const source = [
    { kind: "LABEL" as const, number: 0, text: "Z01", x: 0, y: 0, w: 150, h: 50 },
    { kind: "SEQUENCE" as const, number: 401, text: "", x: 150, y: 0, w: 50, h: 50 },
    { kind: "SEQUENCE" as const, number: 402, text: "", x: 200, y: 0, w: 50, h: 50 },
    { kind: "MACRO" as const, number: 77, text: "", x: 250, y: 0, w: 50, h: 50 },
    { kind: "SEQUENCE" as const, number: 411, text: "", x: 150, y: -50, w: 50, h: 50 },
];

test("wiersz = grupa", () => {
    assert.equal(PreselRowGroup(0), "R0");
    assert.equal(PreselRowGroup(-100), "R2");
});

test("numer makra", () => {
    assert.equal(PreselMacroNumber(10, 0, 10), 5001);
    assert.equal(PreselMacroNumber(12, 4, 10), 5605);
});

test("plan odbicia: etykiety kopiowane, sekwencje -> makra, makra pomijane", () => {
    const plan = BuildPreselectPlan(10, source, (n) => "S" + String(n), 10);
    assert.equal(plan.elements.length, 4);
    assert.equal(plan.elements[0].kind, "LABEL");
    assert.deepEqual(plan.tiles.map((t) => [t.macro, t.sequence, t.group, t.name]), [
        [5001, 401, "R0", "S401"], [5002, 402, "R0", "S402"], [5003, 411, "R1", "S411"],
    ]);
    assert.deepEqual(PreselGroups(plan.tiles), ["R0", "R1"]);
    assert.equal(plan.elements[1].kind, "MACRO");
    assert.equal(plan.elements[1].x, 150);
});
