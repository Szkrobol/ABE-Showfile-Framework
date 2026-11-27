import { test } from "node:test";
import assert from "node:assert/strict";
import { ABEFixture } from "../../src/ABE_Showfile/Fixtures/Types";
import { AnalyzePositionGeometry } from "../../src/ABE_Showfile/Presets/PositionGeometry";
import {
    CreateReferenceCalibration,
    ResolveCalibratedPosition,
    ResolveReferencePosition,
    ResolveReferenceTilt,
} from "../../src/ABE_Showfile/Presets/PositionCalibration";

function Fixture(x: number | null, y: number | null, z: number | null, available = true): ABEFixture {
    return {
        position: { x, y, z, rotX: 0, rotY: 0, rotZ: 0, available },
    } as unknown as ABEFixture;
}

test("AnalyzePositionGeometry returns null when no fixture has a usable position", () => {
    assert.equal(AnalyzePositionGeometry([]), null);
    assert.equal(AnalyzePositionGeometry([Fixture(1, 2, 3, false), Fixture(null, 0, 0)]), null);
});

test("AnalyzePositionGeometry skips unavailable and incomplete positions", () => {
    const geometry = AnalyzePositionGeometry([
        Fixture(0, 0, 0),
        Fixture(100, 100, 100, false),
        Fixture(null, 50, 50),
        Fixture(10, 20, 30),
    ]);

    assert.notEqual(geometry, null);
    assert.equal(geometry!.fixtureCount, 4);
    assert.equal(geometry!.availableCount, 2);
    assert.deepEqual(geometry!.min, { x: 0, y: 0, z: 0 });
    assert.deepEqual(geometry!.max, { x: 10, y: 20, z: 30 });
});

test("AnalyzePositionGeometry derives center, down, mid and up reference points", () => {
    const geometry = AnalyzePositionGeometry([
        Fixture(-4, 2, 0),
        Fixture(4, 6, 10),
    ]);

    assert.notEqual(geometry, null);
    assert.deepEqual(geometry!.center, { x: 0, y: 4, z: 5 });
    assert.deepEqual(geometry!.down, { x: 0, y: 4, z: 0 });
    assert.deepEqual(geometry!.mid, { x: 0, y: 4, z: 5 });
    assert.deepEqual(geometry!.up, { x: 0, y: 4, z: 10 });
});

const References = CreateReferenceCalibration(
    10, 20, // down: pan, tilt
    30, 40, // mid
    50, 60, // up
);

test("ResolveReferenceTilt hits the DOWN, MID and UP references at their Z levels", () => {
    assert.equal(ResolveReferenceTilt(0, 0, 5, 10, References), 20);
    assert.equal(ResolveReferenceTilt(5, 0, 5, 10, References), 40);
    assert.equal(ResolveReferenceTilt(10, 0, 5, 10, References), 60);
});

test("ResolveReferenceTilt interpolates linearly between references and clamps outside the range", () => {
    assert.equal(ResolveReferenceTilt(2.5, 0, 5, 10, References), 30);
    assert.equal(ResolveReferenceTilt(7.5, 0, 5, 10, References), 50);
    assert.equal(ResolveReferenceTilt(-100, 0, 5, 10, References), 20);
    assert.equal(ResolveReferenceTilt(100, 0, 5, 10, References), 60);
});

test("ResolveReferenceTilt falls back to MID when the geometry has no Z span", () => {
    assert.equal(ResolveReferenceTilt(7, 5, 5, 5, References), 40);
});

test("ResolveReferencePosition resolves pan and tilt from the same Z model", () => {
    const position = ResolveReferencePosition(7.5, 0, 5, 10, References);
    assert.deepEqual(position, { pan: 40, tilt: 50 });
});

test("ResolveCalibratedPosition uses the linear axis model when no references exist", () => {
    const calibration = {
        key: "TEST",
        reference: { x: 0, y: 0, z: 0 },
        pan: { center: 128, perX: 2, perY: 0, perZ: 0, min: 0, max: 255 },
        tilt: { center: 64, perX: 0, perY: 0, perZ: 1, min: 0, max: 255 },
    };

    assert.deepEqual(
        ResolveCalibratedPosition({ x: 10, y: 0, z: 5 }, calibration),
        { pan: 148, tilt: 69 },
    );
});

test("ResolveCalibratedPosition clamps axis results to the calibration limits", () => {
    const calibration = {
        key: "TEST",
        reference: { x: 0, y: 0, z: 0 },
        pan: { center: 250, perX: 10, perY: 0, perZ: 0, min: 0, max: 255 },
        tilt: { center: 5, perX: 0, perY: 0, perZ: -10, min: 0, max: 255 },
    };

    assert.deepEqual(
        ResolveCalibratedPosition({ x: 1, y: 0, z: 1 }, calibration),
        { pan: 255, tilt: 0 },
    );
});

test("ResolveCalibratedPosition uses the references when geometry Z levels are supplied", () => {
    const calibration = {
        key: "TEST",
        reference: { x: 0, y: 0, z: 0 },
        pan: { center: 0, perX: 0, perY: 0, perZ: 0, min: 0, max: 255 },
        tilt: { center: 0, perX: 0, perY: 0, perZ: 0, min: 0, max: 255 },
        references: References,
    };

    assert.deepEqual(
        ResolveCalibratedPosition({ x: 0, y: 0, z: 7.5 }, calibration, 0, 5, 10),
        { pan: 40, tilt: 50 },
    );
});
