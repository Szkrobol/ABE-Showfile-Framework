import {
    ABEFixture,
} from "../Fixtures/Types";
import {
    ABEPresetDefinition,
} from "./Types";
import {
    ABEPositionPoint,
} from "./PositionGeometry";
import {
    ABEResolvedPosition,
    ResolvePositionPreset,
} from "./PositionResolver";

export interface ABEPositionEngineResult {
    fixtures: ABEFixture[];
    definition: ABEPresetDefinition;
    resolved: ABEResolvedPosition[];
    requiresCalibration: boolean;
    automatic: boolean;
}

function IsAutomaticKey(key: string): boolean {
    return key === "DOWN" ||
        key === "MID" ||
        key === "UP" ||
        key === "FAN_IN" ||
        key === "FAN_OUT" ||
        key === "CENTER" ||
        key === "X" ||
        key === "FAN_3";
}

function ResolveFan3(fixtures: ABEFixture[]): ABEResolvedPosition[] {
    const center: ABEPositionPoint = { x: 0, y: 0, z: 0 };
    let count = 0;

    for (let i = 0; i < fixtures.length; i++) {
        const p = fixtures[i].position;
        if (!p.available || p.x === null || p.y === null || p.z === null) continue;
        center.x += p.x;
        center.y += p.y;
        center.z += p.z;
        count++;
    }

    if (count === 0) return [];

    center.x /= count;
    center.y /= count;
    center.z /= count;

    const result: ABEResolvedPosition[] = [];
    for (let i = 0; i < fixtures.length; i++) {
        const p = fixtures[i].position;
        if (!p.available || p.x === null || p.y === null || p.z === null) continue;

        const side = i % 3;
        let targetX = center.x;
        let targetY = center.y;

        if (side === 0) targetX = center.x - 1;
        else if (side === 2) targetX = center.x + 1;
        else targetY = center.y + 1;

        result.push({
            fixtureNumber: fixtures[i].number,
            key: "FAN_3",
            point: { x: targetX, y: targetY, z: center.z },
        });
    }

    return result;
}

/**
 * Build one position definition for a complete fixture set.
 * FAN_3 intentionally operates on the whole set, not on one fixture.
 */
export function BuildPositionEngineResult(
    fixtures: ABEFixture[],
    definition: ABEPresetDefinition,
): ABEPositionEngineResult {
    let resolved: ABEResolvedPosition[] = [];

    if (fixtures.length === 0) {
        return {
            fixtures,
            definition,
            resolved,
            requiresCalibration: false,
            automatic: IsAutomaticKey(definition.key),
        };
    }

    if (definition.key === "FAN_3") {
        resolved = ResolveFan3(fixtures);
    }
    else if (definition.key === "SOLO_1" || definition.key === "SOLO_2") {
        resolved = [];
    }
    else {
        resolved = ResolvePositionPreset(fixtures, definition.key);
    }

    return {
        fixtures,
        definition,
        resolved,
        requiresCalibration: resolved.length > 0,
        automatic: IsAutomaticKey(definition.key),
    };
}

/** Compatibility helper for callers that operate on one fixture. */
export function BuildSingleFixturePositionEngineResult(
    fixture: ABEFixture,
    definition: ABEPresetDefinition,
): ABEPositionEngineResult {
    return BuildPositionEngineResult([fixture], definition);
}

export function ReportPositionEngineResult(
    result: ABEPositionEngineResult,
): void {
    Echo(
        "[ABE] POSITION ENGINE RESULT -> " +
        result.definition.name,
    );
    Echo(
        "[ABE]   fixtures=" + String(result.fixtures.length) +
        " automatic=" + String(result.automatic) +
        " calibration=" + String(result.requiresCalibration) +
        " targets=" + String(result.resolved.length),
    );
}
