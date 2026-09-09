import {
    ABEFixture,
} from "../Fixtures/Types";


export interface ABEPositionPoint {
    x: number;
    y: number;
    z: number;
}


export interface ABEPositionGeometry {
    fixtureCount: number;
    availableCount: number;
    min: ABEPositionPoint;
    max: ABEPositionPoint;
    center: ABEPositionPoint;
    down: ABEPositionPoint;
    mid: ABEPositionPoint;
    up: ABEPositionPoint;
}


function EmptyPoint(): ABEPositionPoint {
    return {
        x: 0,
        y: 0,
        z: 0,
    };
}


export function AnalyzePositionGeometry(
    fixtures: ABEFixture[],
): ABEPositionGeometry | null {
    let availableCount = 0;

    let minX = 0;
    let minY = 0;
    let minZ = 0;
    let maxX = 0;
    let maxY = 0;
    let maxZ = 0;

    for (let i = 0; i < fixtures.length; i++) {
        const position = fixtures[i].position;

        if (!position.available ||
            position.x === null ||
            position.y === null ||
            position.z === null) {
            continue;
        }

        if (availableCount === 0) {
            minX = position.x;
            minY = position.y;
            minZ = position.z;
            maxX = position.x;
            maxY = position.y;
            maxZ = position.z;
        }
        else {
            if (position.x < minX) minX = position.x;
            if (position.y < minY) minY = position.y;
            if (position.z < minZ) minZ = position.z;
            if (position.x > maxX) maxX = position.x;
            if (position.y > maxY) maxY = position.y;
            if (position.z > maxZ) maxZ = position.z;
        }

        availableCount++;
    }

    if (availableCount === 0) {
        return null;
    }

    const center: ABEPositionPoint = {
        x: (minX + maxX) / 2,
        y: (minY + maxY) / 2,
        z: (minZ + maxZ) / 2,
    };

    return {
        fixtureCount: fixtures.length,
        availableCount,
        min: {
            x: minX,
            y: minY,
            z: minZ,
        },
        max: {
            x: maxX,
            y: maxY,
            z: maxZ,
        },
        center,
        down: {
            x: center.x,
            y: center.y,
            z: minZ,
        },
        mid: {
            x: center.x,
            y: center.y,
            z: center.z,
        },
        up: {
            x: center.x,
            y: center.y,
            z: maxZ,
        },
    };
}


export function ReportPositionGeometry(
    geometry: ABEPositionGeometry,
): void {
    Echo(
        "[ABE] POSITION 3D -> fixtures=" +
        String(geometry.fixtureCount) +
        " available=" +
        String(geometry.availableCount),
    );

    Echo(
        "[ABE]   BOUNDS X=" + String(geometry.min.x) +
        ".." + String(geometry.max.x) +
        " Y=" + String(geometry.min.y) +
        ".." + String(geometry.max.y) +
        " Z=" + String(geometry.min.z) +
        ".." + String(geometry.max.z),
    );

    Echo(
        "[ABE]   CENTER=" +
        String(geometry.center.x) + "," +
        String(geometry.center.y) + "," +
        String(geometry.center.z),
    );

    Echo(
        "[ABE]   DOWN=" +
        String(geometry.down.x) + "," +
        String(geometry.down.y) + "," +
        String(geometry.down.z),
    );

    Echo(
        "[ABE]   MID=" +
        String(geometry.mid.x) + "," +
        String(geometry.mid.y) + "," +
        String(geometry.mid.z),
    );

    Echo(
        "[ABE]   UP=" +
        String(geometry.up.x) + "," +
        String(geometry.up.y) + "," +
        String(geometry.up.z),
    );
}
