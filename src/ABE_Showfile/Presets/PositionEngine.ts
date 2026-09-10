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
    fixture: ABEFixture;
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
    const center: ABEPositionPoint = {
        x: 0,
        y: 0,
        z: 0,
    };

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
            point: {
                x: targetX,
                y: targetY,
                z: center.z,
            },
        });
    }

    return result;
}

export function BuildPositionEngineResult(
    fixture: ABEFixture,
    definition: ABEPresetDefinition,
): ABEPositionEngineResult {
    let resolved: ABEResolvedPosition[] = [];

    if (definition.key === "FAN_3") {
        resolved = ResolveFan3([fixture]);
    }
    else if (definition.key === "SOLO_1" || definition.key === "SOLO_2") {
        resolved = [];
    }
    else {
        resolved = ResolvePositionPreset([fixture], definition.key);
    }

    return {
        fixture,
        definition,
        resolved,
        requiresCalibration: resolved.length > 0,
        automatic: IsAutomaticKey(definition.key),
    };
}

export function ReportPositionEngineResult(
    result: ABEPositionEngineResult,
): void {
    Echo(
        "[ABE] POSITION ENGINE RESULT -> " +
        result.fixture.name + " / " + result.definition.name,
    );
    Echo(
        "[ABE]   automatic=" + String(result.automatic) +
        " calibration=" + String(result.requiresCalibration) +
        " targets=" + String(result.resolved.length),
    );
}
