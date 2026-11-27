import { test } from "node:test";
import assert from "node:assert/strict";
import {
    BuildColorImageImportCommand,
    GetColorImage,
    GetColorImages,
} from "../../src/ABE_Showfile/Presets/ColorImages";

test("four images at 3.901..3.904, one per look, library names from the old colour picker", () => {
    const images = GetColorImages();
    assert.deepEqual(images.map((i) => [i.key, i.file, i.number]), [
        ["CIRCLE", "tsz_col_single_inactive", 901],
        ["STAR", "tsz_col_single_active", 902],
        ["FX", "tsz_col_fx_active", 903],
        ["ARROW", "tsz_col_all_active", 904],
    ]);
    assert.equal(GetColorImage("STAR").number, 902);
});

test("import command points at the .png.xml of the user image library", () => {
    assert.equal(
        BuildColorImageImportCommand(GetColorImage("STAR"), "C:/lib/media/images"),
        "Import Image \"Images\".902 /File \"tsz_col_single_active.png.xml\" /Path \"C:/lib/media/images\" /nc",
    );
});
