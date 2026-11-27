import { test } from "node:test";
import assert from "node:assert/strict";
import {
    BuildColorPickerClickCommands,
    BuildColorPickerInitCommands,
    BuildColorPickerMacroCreationCommands,
    BuildColorPickerMacros,
    BuildColorSequenceCommands,
    GetColorPickerMacroNumber,
    GetColorPickerPresetName,
    GetColorPickerPresetNumber,
    GetColorSequenceNumber,
    GetStalePickerSequenceNumbers,
    IsColorPickerZone,
} from "../../src/ABE_Showfile/Presets/ColorPicker";

function Zone(id: number, name: string) {
    return { id, key: "Z" + String(id).padStart(2, "0"), name, start: id * 1000, end: id * 1000 + 999 };
}

const ZONES = [1, 2, 3, 4, 5, 6, 7].map((id) => Zone(id, "ZONE " + String(id)));

test("zone presets sit at 4.<id*100+slot>, above the global colours and inside the 1000-slot pool", () => {
    assert.equal(GetColorPickerPresetNumber(ZONES[0], "COLOR"), 101);
    assert.equal(GetColorPickerPresetNumber(ZONES[0], "FX"), 102);
    assert.equal(GetColorPickerPresetNumber(Zone(9, "Z9"), "FX"), 902);
    assert.equal(IsColorPickerZone(Zone(9, "Z9")), true);
    assert.equal(IsColorPickerZone(Zone(10, "Z10")), false);
    assert.equal(IsColorPickerZone(Zone(0, "Z0")), false);
});

test("stale picker sequences are the colours above the palette size, up to 36", () => {
    const numbers = GetStalePickerSequenceNumbers(ZONES[0], 18);
    assert.equal(numbers.length, 18);
    assert.equal(numbers[0], GetColorSequenceNumber(ZONES[0], 19));
    assert.equal(numbers[17], GetColorSequenceNumber(ZONES[0], 36));
    assert.equal(GetStalePickerSequenceNumbers(ZONES[0], 36).length, 0);
});

test("preset names are unique per zone and slot", () => {
    const names = new Set<string>();
    for (const zone of ZONES) {
        names.add(GetColorPickerPresetName(zone, "COLOR"));
        names.add(GetColorPickerPresetName(zone, "FX"));
    }
    assert.equal(names.size, ZONES.length * 2);
});

test("click commands copy the colour, relabel and set the colour's appearance", () => {
    assert.deepEqual(BuildColorPickerClickCommands(ZONES[1], "FX", 12), [
        "Copy Preset 4.12 At Preset 4.202 /Overwrite /NoConfirm",
        "Label Preset 4.202 \"ZONE 2 FX Color\"",
        "Assign Appearance 112 At Preset 4.202",
    ]);
});

test("init commands put the default colours into both presets of a zone", () => {
    const commands = BuildColorPickerInitCommands(ZONES[0]);
    assert.equal(commands.length, 6);
    assert.ok(commands[0].startsWith("Copy Preset 4.1 At Preset 4.101"));
    assert.ok(commands[3].startsWith("Copy Preset 4.12 At Preset 4.102"));
});

test("colour sequences sit at zone start + 400 + colour, clear of the Dimmer (2xx) and colour effects (3xx)", () => {
    assert.equal(GetColorSequenceNumber(ZONES[0], 3), 1403);
    assert.equal(GetColorSequenceNumber(ZONES[5], 18), 6418);
});

test("a colour sequence: recipe line per group, appearances, cue command that copies the colour, fade, cook", () => {
    const commands = BuildColorSequenceCommands({
        sequence: 6403, name: "Z06 COL Red", zoneKey: "Z06", groups: [6011, 6014], alternateGroups: [6012, 6015], colour: 3,
        command: "Copy Preset 4.3 At Preset 4.601 /Overwrite /NoConfirm; Label Preset 4.601 \"it's\"",
        activeAppearance: 103, inactiveAppearance: 203,
    });
    assert.deepEqual(commands, [
        "ClearAll",
        "Store Sequence 6403 Cue 1 Part 1.1 /Overwrite /NoConfirm",
        "Assign Group 6011 At Sequence 6403 Cue 1 Part 1.1",
        "Assign Preset 4.3 At Sequence 6403 Cue 1 Part 1.1",
        "Store Sequence 6403 Cue 1 Part 1.2 /Overwrite /NoConfirm",
        "Assign Group 6014 At Sequence 6403 Cue 1 Part 1.2",
        "Assign Preset 4.3 At Sequence 6403 Cue 1 Part 1.2",
        "Set Sequence 6403 Property \"PreferCueAppearance\" \"Yes\"",
        "Set Sequence 6403 Property \"Priority\" \"Lowest\"",
        "Set Sequence 6403 Property \"OffWhenOverridden\" \"Yes\"",
        "Assign Appearance 203 At Sequence 6403",
        "Assign Appearance 103 At Sequence 6403 Cue 1",
        "Set Sequence 6403 Cue 1 Property \"Command\" 'Copy Preset 4.3 At Preset 4.601 /Overwrite /NoConfirm; Label Preset 4.601 \"it''s\"'",
        "Set Sequence 6403 Cue 1 Property \"CueFade\" \"1\"",
        "Label Sequence 6403 \"Z06 COL Red\"",
        "Cook Sequence 6403 /Overwrite /NoConfirm",
        "ClearAll",
    ]);
});

test("macros: the selected colour only for all zones (Go Sequence of every zone), the FX colour only global (36 in all)", () => {
    const macros = BuildColorPickerMacros(ZONES);
    const numbers = macros.map((m) => m.number);
    assert.equal(new Set(numbers).size, numbers.length);
    assert.equal(macros.length, 36);
    for (const n of numbers) assert.ok(n > 1 && n < 1000, "macro " + String(n));
    assert.equal(GetColorPickerMacroNumber(null, "COLOR", 3), 53);
    assert.equal(GetColorPickerMacroNumber(null, "FX", 3), 73);
    /* the per-zone numbers of the first version stay only for removing its macros */
    assert.equal(GetColorPickerMacroNumber(ZONES[0], "COLOR", 3), 103);
    assert.equal(GetColorPickerMacroNumber(ZONES[0], "FX", 3), 123);

    const all = macros.find((m) => m.number === 53);
    assert.ok(all);
    assert.deepEqual(all.lines, ["Go Sequence 1403 + 2403 + 3403 + 4403 + 5403 + 6403 + 7403"]);
    assert.equal(all.appearance, 503);
});

test("the FX macro copies into every zone, dims all FX macros and lights itself (appearance swap as in the old plugin)", () => {
    const macros = BuildColorPickerMacros(ZONES.slice(0, 2));
    const fx = macros.find((m) => m.number === 73);
    assert.ok(fx);
    assert.deepEqual(fx.lines, [
        ...BuildColorPickerClickCommands(ZONES[0], "FX", 3),
        ...BuildColorPickerClickCommands(ZONES[1], "FX", 3),
        "Assign Appearance 201 Thru 218 At Macro 71 Thru 88",
        "Assign Appearance 403 At Macro 73",
    ]);
    /* unselected state is the dimmed appearance */
    assert.equal(fx.appearance, 203);
});

test("macro creation uses the verified Store/Set Property syntax and quotes apostrophes", () => {
    const commands = BuildColorPickerMacroCreationCommands({
        number: 53, name: "ALL COL Red", appearance: 103, lines: ["Go Sequence 1403", "Label Preset 4.101 \"it's\""],
    });
    assert.deepEqual(commands, [
        "Store Macro 53 /Overwrite",
        "Label Macro 53 \"ALL COL Red\"",
        "Store Macro 53.1",
        "Set Macro 53.1 Property \"Command\" 'Go Sequence 1403'",
        "Store Macro 53.2",
        "Set Macro 53.2 Property \"Command\" 'Label Preset 4.101 \"it''s\"'",
        "Assign Appearance 103 At Macro 53",
    ]);
});
