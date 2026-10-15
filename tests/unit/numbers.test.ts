import { test } from "node:test";
import assert from "node:assert/strict";
import { ABEZone } from "../../src/ABE_Showfile/Core/Zones";
import { GetZoneNumber, GetZoneOffset, IsZoneNumber } from "../../src/ABE_Showfile/Core/Numbers";
import {
    GetGlobalDimmerPresetNumber,
    GetZonePresetNumber,
    PRESET_DIMMER_GLOBAL_FULL,
    PRESET_DIMMER_GLOBAL_OFF,
    PRESET_POSITION_SPECIAL_2,
    PRESET_POSITION_STRAIGHT_LOW,
} from "../../src/ABE_Showfile/Presets/Numbers";

const Zone: ABEZone = { id: 1, key: "Z01", name: "Zone 1", start: 1000, end: 1999 };

test("GetZoneNumber adds the offset to the zone start", () => {
    assert.equal(GetZoneNumber(Zone, 0), 1000);
    assert.equal(GetZoneNumber(Zone, 999), 1999);
});

test("GetZoneNumber rejects non-integer offsets and out-of-zone results", () => {
    assert.throws(() => GetZoneNumber(Zone, 1.5), /integer/);
    assert.throws(() => GetZoneNumber(Zone, -1), /outside zone Z01/);
    assert.throws(() => GetZoneNumber(Zone, 1000), /outside zone Z01/);
});

test("IsZoneNumber checks inclusive zone bounds and integer-ness", () => {
    assert.equal(IsZoneNumber(Zone, 1000), true);
    assert.equal(IsZoneNumber(Zone, 1999), true);
    assert.equal(IsZoneNumber(Zone, 999), false);
    assert.equal(IsZoneNumber(Zone, 2000), false);
    assert.equal(IsZoneNumber(Zone, 1000.5), false);
});

test("GetZoneOffset is the inverse of GetZoneNumber inside the zone", () => {
    assert.equal(GetZoneOffset(Zone, 1000), 0);
    assert.equal(GetZoneOffset(Zone, 1234), 234);
    assert.throws(() => GetZoneOffset(Zone, 2000), /does not belong to zone Z01/);
});

test("GetZonePresetNumber and GetGlobalDimmerPresetNumber map offsets as documented", () => {
    assert.equal(GetZonePresetNumber(Zone, 7), 1007);
    assert.equal(GetGlobalDimmerPresetNumber(PRESET_DIMMER_GLOBAL_OFF), 1);
    assert.equal(GetGlobalDimmerPresetNumber(PRESET_DIMMER_GLOBAL_FULL), 11);
});

test("Global position preset range starts at 1 and ends at 22", () => {
    assert.equal(PRESET_POSITION_STRAIGHT_LOW, 1);
    assert.equal(PRESET_POSITION_SPECIAL_2, 22);
});
