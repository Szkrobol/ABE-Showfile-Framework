import {
    ABEFixture,
} from "../Fixtures/Types";
import {
    ABEPositionPoint,
    AnalyzePositionGeometry,
} from "./PositionGeometry";


export interface ABEResolvedPosition {
    fixtureNumber: number;
    key: string;
    point: ABEPositionPoint;
}


function CreateResult(
    fixtureNumber: number,
    key: string,
    point: ABEPositionPoint,
): ABEResolvedPosition {
    return {
        fixtureNumber,
        key,
        point,
    };
}


function AddForAll(
    fixtures: ABEFixture[],
    key: string,
    point: ABEPositionPoint,
): ABEResolvedPosition[] {
    const result: ABEResolvedPosition[] = [];

    for (let i = 0; i < fixtures.length; i++) {
        result.push(
            CreateResult(
                fixtures[i].number,
                key,
                point,
            ),
        );
    }

    return result;
}


function BuildFan(
    fixtures: ABEFixture[],
    key: string,
    outer: boolean,
): ABEResolvedPosition[] {
    const geometry = AnalyzePositionGeometry(fixtures);
    const result: ABEResolvedPosition[] = [];

    if (geometry === null) return result;

    const dx = geometry.max.x - geometry.min.x;
    const dy = geometry.max.y - geometry.min.y;
    const span = Math.sqrt(dx * dx + dy * dy);
    const safeSpan = span > 0 ? span : 1;

    for (let i = 0; i < fixtures.length; i++) {
        const fixture = fixtures[i];
        const position = fixture.position;

        if (!position.available ||
            position.x === null ||
            position.y === null ||
            position.z === null) {
            continue;
        }

        const offsetX = position.x - geometry.center.x;
        const offsetY = position.y - geometry.center.y;
        const distance = Math.sqrt(offsetX * offsetX + offsetY * offsetY);
        const normalized = Math.min(distance / safeSpan, 1);
        const factor = outer ? normalized : 1 - normalized;

        result.push(
            CreateResult(
                fixture.number,
                key,
                {
                    x: geometry.center.x + offsetX * factor,
                    y: geometry.center.y + offsetY * factor,
                    z: geometry.center.z,
                },
            ),
        );
    }

    return result;
}


function BuildX(
    fixtures: ABEFixture[],
): ABEResolvedPosition[] {
    const geometry = AnalyzePositionGeometry(fixtures);
    const result: ABEResolvedPosition[] = [];

    if (geometry === null) return result;

    const spanX = geometry.max.x - geometry.min.x;
    const spanY = geometry.max.y - geometry.min.y;

    for (let i = 0; i < fixtures.length; i++) {
        const fixture = fixtures[i];
        const position = fixture.position;

        if (!position.available ||
            position.x === null ||
            position.y === null) {
            continue;
        }

        const normalizedX = spanX > 0 ?
            (position.x - geometry.min.x) / spanX : 0.5;
        const normalizedY = spanY > 0 ?
            (position.y - geometry.min.y) / spanY : 0.5;

        const diagonal =
            (normalizedX > 0.5) === (normalizedY > 0.5);
        const targetX = diagonal ? geometry.min.x : geometry.max.x;
        const targetY = diagonal ? geometry.min.y : geometry.max.y;

        result.push(
            CreateResult(
                fixture.number,
                "X",
                {
                    x: targetX,
                    y: targetY,
                    z: geometry.center.z,
                },
            ),
        );
    }

    return result;
}


export function ResolvePositionPreset(
    fixtures: ABEFixture[],
    key: string,
): ABEResolvedPosition[] {
    // Reference positions DOWN/MID/UP are calibrated from manual
    // Pan/Tilt reference presets. They must not depend on 3D geometry
    // or on fixture.position.available.
    if (key === "DOWN" ||
        key === "MID" ||
        key === "UP") {
        return AddForAll(
            fixtures,
            key,
            {
                x: 0,
                y: 0,
                z: 0,
            },
        );
    }

    // Derived positions below genuinely require 3D geometry.
    const geometry = AnalyzePositionGeometry(fixtures);

    if (geometry === null) return [];

    if (key === "CENTER") {
        return AddForAll(fixtures, key, geometry.center);
    }

    if (key === "FAN_IN") {
        return BuildFan(fixtures, key, false);
    }

    if (key === "FAN_OUT") {
        return BuildFan(fixtures, key, true);
    }

    if (key === "X") {
        return BuildX(fixtures);
    }

    Echo("[ABE] Unknown position resolver key: " + key);
    return [];
}


export function ReportResolvedPosition(
    results: ABEResolvedPosition[],
): void {
    for (let i = 0; i < results.length; i++) {
        const result = results[i];
        Echo(
            "[ABE] " + result.key +
            " Fixture " + String(result.fixtureNumber) +
            " -> " + String(result.point.x) + "," +
            String(result.point.y) + "," +
            String(result.point.z),
        );
    }
}
