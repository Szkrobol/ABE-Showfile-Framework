import { test } from "node:test";
import assert from "node:assert/strict";
import {
    ClassifyFanEnds,
    FormatPan,
    PanFanInCommand,
    PanFanOutCommand,
    PanValueCommand,
    PercentToPhysical,
    PositionKeyNeedsPan,
} from "../../src/ABE_Showfile/Presets/PanFan";
import {
    PRESET_POSITION_PAN_MAX_REF,
    PRESET_POSITION_PAN_MIN_REF,
    PRESET_POSITION_SPECIAL_2,
    PRESET_POSITION_TEMP_START,
} from "../../src/ABE_Showfile/Presets/Numbers";

test("FAN IN runs from the max reference to the min reference, FAN OUT is the reverse", () => {
    const pan = { max: 80, min: 20 };
    assert.equal(PanFanInCommand(pan), 'Attribute "Pan" At 80 Thru 20');
    assert.equal(PanFanOutCommand(pan), 'Attribute "Pan" At 20 Thru 80');
});

test("values are rounded to one decimal so float noise never reaches the console", () => {
    assert.equal(FormatPan(49.80000019), "49.8");
    assert.equal(FormatPan(1.19209e-05), "0");
    assert.equal(PanFanInCommand({ max: 99.99999, min: 0.00001 }), 'Attribute "Pan" At 100 Thru 0');
});

test("without a reference the commands carry readable placeholders, never numbers", () => {
    assert.equal(PanFanInCommand(null), 'Attribute "Pan" At <PAN MAX REF> Thru <PAN MIN REF>');
    assert.equal(PanFanOutCommand(null), 'Attribute "Pan" At <PAN MIN REF> Thru <PAN MAX REF>');
    assert.equal(PanValueCommand(null, "max"), 'Attribute "Pan" At <PAN MAX REF>');
});

test("percent of the range maps onto physical degrees (values measured on the console)", () => {
    /* Mac Viper Pan: PHYSICALFROM 270, PHYSICALTO -270; 'At 100' read back as 68.5185 %, 'At 0' as 50 % */
    assert.ok(Math.abs(PercentToPhysical(68.5185194015503, 270, -270) - 100) < 0.001);
    assert.equal(PercentToPhysical(50, 270, -270), 0);
    assert.equal(PercentToPhysical(0, 270, -270), -270);
    assert.equal(PercentToPhysical(100, 270, -270), 270);
});

test("ClassifyFanEnds tells forward, reversed and wrong fans apart", () => {
    assert.equal(ClassifyFanEnds([63, 20, -63], 63, -63, 0.5), "forward");
    assert.equal(ClassifyFanEnds([-63, 10, 63], 63, -63, 0.5), "reversed");
    assert.equal(ClassifyFanEnds([63, 0, 10], 63, -63, 0.5), "mismatch");
    assert.equal(ClassifyFanEnds([63], 63, -63, 0.5), "mismatch");
    assert.equal(ClassifyFanEnds([62.6, -63.4], 63, -63, 0.5), "forward");
});

test("X pattern writes one end of the range", () => {
    assert.equal(PanValueCommand(75, "max"), 'Attribute "Pan" At 75');
    assert.equal(PanValueCommand(25, "min"), 'Attribute "Pan" At 25');
});

test("only fan, X and 3 FAN keys depend on the Pan range", () => {
    for (const key of ["FAN_IN_LOW", "FAN_OUT_MID", "X_HIGH", "FAN_3_LOW"]) assert.equal(PositionKeyNeedsPan(key), true, key);
    for (const key of ["STRAIGHT_LOW", "CENTER_MID", "CENTER_LOW", "BACKLIGHT", "SPECIAL_2"]) assert.equal(PositionKeyNeedsPan(key), false, key);
});

test("reference slots follow the semantic slots and stay clear of the temporary presets", () => {
    assert.equal(PRESET_POSITION_PAN_MAX_REF, PRESET_POSITION_SPECIAL_2 + 1);
    assert.equal(PRESET_POSITION_PAN_MIN_REF, PRESET_POSITION_PAN_MAX_REF + 1);
    assert.ok(PRESET_POSITION_PAN_MIN_REF < PRESET_POSITION_TEMP_START);
});
