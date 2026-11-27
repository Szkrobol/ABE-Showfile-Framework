import { test } from "node:test";
import assert from "node:assert/strict";
import {
    BuildPaletteFromStored,
    BuildPaletteResetCommands,
    BuildPaletteStoreCommands,
    ValidatePaletteInput,
    GetActivePalette,
    GetDefaultPalette,
    GetPaletteEntryVarName,
    GetStalePaletteRegistryNumbers,
    MAX_PALETTE_COLORS,
    ParsePaletteEntry,
    SerializePaletteEntry,
    SetPaletteOverride,
    ValidatePalette,
} from "../../src/ABE_Showfile/Presets/Palette";
import { GetColorDefinitions } from "../../src/ABE_Showfile/Presets/Definitions";
import { BuildColorLayoutPlan } from "../../src/ABE_Showfile/Presets/ColorLayout";
import {
    BuildColorPickerMacros,
    GetColorPickerDefaultColor,
    GetColorPickerMacroNumber,
} from "../../src/ABE_Showfile/Presets/ColorPicker";

function Zone(id: number, name: string) {
    return { id, key: "Z" + String(id).padStart(2, "0"), name, start: id * 1000, end: id * 1000 + 999 };
}

function Palette(count: number) {
    const result = [];
    for (let i = 1; i <= count; i++) result.push({ name: "C" + String(i), swatch: "MA", gel: "White" });
    return result;
}

test("without stored variables the palette is the original 18 colours at presets 1..18", () => {
    SetPaletteOverride(null);
    const definitions = GetColorDefinitions();
    assert.equal(definitions.length, 18);
    assert.deepEqual(definitions.map((d) => d.offset), Array.from({ length: 18 }, (_, i) => i + 1));
    assert.equal(definitions[0].name, "White");
    assert.equal(definitions[2].key, "RED");
    assert.equal(definitions[11].key, "BLUE");
    assert.equal(definitions[16].key, "ZIRCON_WARM_AMBER_2");
    assert.equal(ValidatePalette(GetDefaultPalette()), null);
});

test("entry text round-trips and rejects incomplete fields", () => {
    const entry = { name: "Warm White", swatch: "Lee", gel: "Light Amber" };
    assert.equal(SerializePaletteEntry(entry), "Lee|Light Amber|Warm White");
    assert.deepEqual(ParsePaletteEntry(SerializePaletteEntry(entry)), entry);
    assert.equal(ParsePaletteEntry("Lee|Light Amber"), null);
    assert.equal(ParsePaletteEntry("|Gel|Name"), null);
    assert.equal(ParsePaletteEntry("Lee||Name"), null);
    assert.equal(ParsePaletteEntry("Lee|Gel|"), null);
    assert.equal(ParsePaletteEntry(""), null);
});

test("variable names are zero padded: ABE_Palette_01 .. ABE_Palette_36", () => {
    assert.equal(GetPaletteEntryVarName(1), "ABE_Palette_01");
    assert.equal(GetPaletteEntryVarName(9), "ABE_Palette_09");
    assert.equal(GetPaletteEntryVarName(36), "ABE_Palette_36");
});

test("ValidatePalette enforces 1..36 colours and unique, non-empty fields", () => {
    assert.notEqual(ValidatePalette([]), null);
    assert.equal(ValidatePalette(Palette(1)), null);
    assert.equal(ValidatePalette(Palette(MAX_PALETTE_COLORS)), null);
    assert.notEqual(ValidatePalette(Palette(MAX_PALETTE_COLORS + 1)), null);
    const duplicate = Palette(3);
    duplicate[2].name = "C1";
    assert.notEqual(ValidatePalette(duplicate), null);
    const empty = Palette(2);
    empty[1].gel = "";
    assert.notEqual(ValidatePalette(empty), null);
});

test("BuildPaletteFromStored accepts a complete palette and falls back (null) on anything damaged", () => {
    const entries = ["MA|Red|Red", "MA|Blue|Blue", "Lee|Scarlet|Scarlet"];
    assert.deepEqual(BuildPaletteFromStored("3", entries)?.map((e) => e.name), ["Red", "Blue", "Scarlet"]);
    assert.equal(BuildPaletteFromStored("", entries), null);
    assert.equal(BuildPaletteFromStored("0", entries), null);
    assert.equal(BuildPaletteFromStored("37", entries), null);
    assert.equal(BuildPaletteFromStored("2.5", entries), null);
    assert.equal(BuildPaletteFromStored("abc", entries), null);
    assert.equal(BuildPaletteFromStored("4", entries), null, "entry 4 is missing");
    assert.equal(BuildPaletteFromStored("3", ["MA|Red|Red", "", "Lee|Scarlet|Scarlet"]), null, "entry 2 is empty");
    assert.equal(BuildPaletteFromStored("2", ["MA|Red|Red", "MA|Blue|Red"]), null, "duplicate name");
});

test("an active palette override drives the colour definitions, the layout and the macros", () => {
    try {
        SetPaletteOverride(Palette(20));
        assert.equal(GetActivePalette().length, 20);
        const definitions = GetColorDefinitions();
        assert.equal(definitions.length, 20);
        assert.equal(definitions[19].offset, 20);

        /* ALL + 1 zone + FX rows of 20 tiles, plus a label per row */
        assert.equal(BuildColorLayoutPlan([Zone(1, "A")]).length, 3 * 20 + 3);
        assert.equal(BuildColorPickerMacros([Zone(1, "A")]).length, 40);
    } finally {
        SetPaletteOverride(null);
    }
});

test("store commands: count, entries, emptied tail; reset empties the count; forbidden characters are rejected", () => {
    const commands = BuildPaletteStoreCommands([{ name: "Red", swatch: "MA", gel: "Red" }, { name: "Blue", swatch: "MA", gel: "Blue" }], 4);
    assert.deepEqual(commands, [
        "SetGlobalVar \"ABE_Palette_Count\" \"2\"",
        "SetGlobalVar \"ABE_Palette_01\" \"MA|Red|Red\"",
        "SetGlobalVar \"ABE_Palette_02\" \"MA|Blue|Blue\"",
        "SetGlobalVar \"ABE_Palette_03\" \"\"",
        "SetGlobalVar \"ABE_Palette_04\" \"\"",
    ]);
    assert.deepEqual(BuildPaletteStoreCommands([], 4), []);
    assert.equal(BuildPaletteStoreCommands(Palette(3), 99).length, 1 + 3 + (36 - 3));
    assert.deepEqual(BuildPaletteResetCommands(), ["SetGlobalVar \"ABE_Palette_Count\" \"\""]);
    assert.notEqual(ValidatePaletteInput([{ name: "A|B", swatch: "MA", gel: "Red" }]), null);
    assert.notEqual(ValidatePaletteInput([{ name: "A\"B", swatch: "MA", gel: "Red" }]), null);
    assert.equal(ValidatePaletteInput(Palette(3)), null);
});

test("the default colours are clamped to a short palette", () => {
    try {
        SetPaletteOverride(Palette(5));
        assert.equal(GetColorPickerDefaultColor("COLOR"), 1);
        assert.equal(GetColorPickerDefaultColor("FX"), 5);
    } finally {
        SetPaletteOverride(null);
    }
    assert.equal(GetColorPickerDefaultColor("FX"), 12);
});

test("macro numbers depend only on the colour, never on the palette size (nothing moves when it grows or shrinks)", () => {
    const before: { [key: string]: number } = {};
    for (const size of [18, 20, 21, 36, 5]) {
        try {
            SetPaletteOverride(Palette(size));
            for (let n = 1; n <= 36; n++) {
                for (const slot of ["COLOR", "FX"] as const) {
                    const key = slot + n;
                    const number = GetColorPickerMacroNumber(null, slot, n);
                    if (before[key] === undefined) before[key] = number;
                    assert.equal(number, before[key], key + " moved with " + size + " colours");
                }
            }
        } finally {
            SetPaletteOverride(null);
        }
    }
    /* existing show (18 colours) unchanged: ALL 50 + n, FX 70 + n */
    assert.equal(GetColorPickerMacroNumber(null, "COLOR", 18), 68);
    assert.equal(GetColorPickerMacroNumber(null, "FX", 1), 71);
    assert.equal(GetColorPickerMacroNumber(null, "FX", 18), 88);
    /* the colours above 20 go to a separate range for ALL, FX stays 70 + n */
    assert.equal(GetColorPickerMacroNumber(null, "COLOR", 20), 70);
    assert.equal(GetColorPickerMacroNumber(null, "COLOR", 21), 171);
    assert.equal(GetColorPickerMacroNumber(null, "COLOR", 36), 186);
    assert.equal(GetColorPickerMacroNumber(null, "FX", 36), 106);
});

test("ALL and FX macro numbers never collide for any palette size 1..36", () => {
    try {
        for (let count = 1; count <= MAX_PALETTE_COLORS; count++) {
            SetPaletteOverride(Palette(count));
            const seen = new Set<number>();
            for (let n = 1; n <= count; n++) {
                for (const slot of ["COLOR", "FX"] as const) {
                    const number = GetColorPickerMacroNumber(null, slot, n);
                    assert.equal(seen.has(number), false, "macro " + number + " twice with " + count + " colours");
                    seen.add(number);
                }
            }
            assert.equal(seen.size, 2 * count);
        }
    } finally {
        SetPaletteOverride(null);
    }
});

test("GetStalePaletteRegistryNumbers: sloty powyżej rozmiaru palety", () => {
    assert.deepEqual(GetStalePaletteRegistryNumbers(34), ["4.35", "4.36"]);
    assert.equal(GetStalePaletteRegistryNumbers(18).length, 18);
    assert.equal(GetStalePaletteRegistryNumbers(18)[0], "4.19");
    assert.equal(GetStalePaletteRegistryNumbers(MAX_PALETTE_COLORS).length, 0);
});
