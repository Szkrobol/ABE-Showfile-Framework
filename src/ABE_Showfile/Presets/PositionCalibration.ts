import {
    ABEPositionPoint,
} from "./PositionGeometry";

export interface ABEPositionAxisCalibration {
    center: number;
    perX: number;
    perY: number;
    perZ: number;
    min: number;
    max: number;
}

/**
 * Three real programmer reference points entered/captured by the user.
 * These are the source of truth for vertical PAN/TILT behaviour.
 */
export interface ABEPositionReference {
    pan: number;
    tilt: number;
}

export interface ABEPositionReferenceCalibration {
    down: ABEPositionReference;
    mid: ABEPositionReference;
    up: ABEPositionReference;
}

export interface ABEPositionCalibration {
    key: string;
    reference: ABEPositionPoint;
    pan: ABEPositionAxisCalibration;
    tilt: ABEPositionAxisCalibration;
    references?: ABEPositionReferenceCalibration;
}

export interface ABECalibratedPosition {
    pan: number;
    tilt: number;
}

function Clamp(
    value: number,
    min: number,
    max: number,
): number {
    if (value < min) return min;
    if (value > max) return max;
    return value;
}

function Interpolate(
    a: number,
    b: number,
    t: number,
): number {
    return a + (b - a) * t;
}

/**
 * Piecewise-linear interpolation through the manually calibrated DOWN/MID/UP
 * tilt values. This intentionally uses the real fixture values instead of
 * assuming that DMX/MA3 tilt units are linearly related to physical height.
 */
export function ResolveReferenceTilt(
    targetZ: number,
    minZ: number,
    midZ: number,
    maxZ: number,
    references: ABEPositionReferenceCalibration,
): number {
    if (maxZ <= minZ) return references.mid.tilt;

    if (targetZ <= midZ) {
        const span = midZ - minZ;
        const t = span <= 0 ? 0 : Clamp((targetZ - minZ) / span, 0, 1);
        return Interpolate(references.down.tilt, references.mid.tilt, t);
    }

    const span = maxZ - midZ;
    const t = span <= 0 ? 1 : Clamp((targetZ - midZ) / span, 0, 1);
    return Interpolate(references.mid.tilt, references.up.tilt, t);
}

function ResolveAxis(
    target: ABEPositionPoint,
    reference: ABEPositionPoint,
    calibration: ABEPositionAxisCalibration,
): number {
    const dx = target.x - reference.x;
    const dy = target.y - reference.y;
    const dz = target.z - reference.z;

    return Clamp(
        calibration.center +
        dx * calibration.perX +
        dy * calibration.perY +
        dz * calibration.perZ,
        calibration.min,
        calibration.max,
    );
}

export function ResolveCalibratedPosition(
    target: ABEPositionPoint,
    calibration: ABEPositionCalibration,
    geometryMinZ?: number,
    geometryMidZ?: number,
    geometryMaxZ?: number,
): ABECalibratedPosition {
    let tilt = ResolveAxis(target, calibration.reference, calibration.tilt);

    if (
        calibration.references !== undefined &&
        geometryMinZ !== undefined &&
        geometryMidZ !== undefined &&
        geometryMaxZ !== undefined
    ) {
        tilt = ResolveReferenceTilt(
            target.z,
            geometryMinZ,
            geometryMidZ,
            geometryMaxZ,
            calibration.references,
        );
    }

    return {
        pan: ResolveAxis(target, calibration.reference, calibration.pan),
        tilt,
    };
}

export function CreateReferenceCalibration(
    downPan: number,
    downTilt: number,
    midPan: number,
    midTilt: number,
    upPan: number,
    upTilt: number,
): ABEPositionReferenceCalibration {
    return {
        down: { pan: downPan, tilt: downTilt },
        mid: { pan: midPan, tilt: midTilt },
        up: { pan: upPan, tilt: upTilt },
    };
}

export function ReportPositionCalibration(
    calibration: ABEPositionCalibration,
): void {
    Echo("[ABE] POSITION CALIBRATION -> " + calibration.key);
    Echo(
        "[ABE]   REF=" +
        String(calibration.reference.x) + "," +
        String(calibration.reference.y) + "," +
        String(calibration.reference.z),
    );

    if (calibration.references !== undefined) {
        Echo(
            "[ABE]   DOWN PAN/TILT=" +
            String(calibration.references.down.pan) + "/" +
            String(calibration.references.down.tilt),
        );
        Echo(
            "[ABE]   MID  PAN/TILT=" +
            String(calibration.references.mid.pan) + "/" +
            String(calibration.references.mid.tilt),
        );
        Echo(
            "[ABE]   UP   PAN/TILT=" +
            String(calibration.references.up.pan) + "/" +
            String(calibration.references.up.tilt),
        );
        return;
    }

    Echo(
        "[ABE]   PAN center=" + String(calibration.pan.center) +
        " range=" + String(calibration.pan.min) + ".." +
        String(calibration.pan.max),
    );
    Echo(
        "[ABE]   TILT center=" + String(calibration.tilt.center) +
        " range=" + String(calibration.tilt.min) + ".." +
        String(calibration.tilt.max),
    );
}
