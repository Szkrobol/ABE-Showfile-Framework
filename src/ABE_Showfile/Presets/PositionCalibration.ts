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


export interface ABEPositionCalibration {
    key: string;
    reference: ABEPositionPoint;
    pan: ABEPositionAxisCalibration;
    tilt: ABEPositionAxisCalibration;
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
): ABECalibratedPosition {
    return {
        pan: ResolveAxis(
            target,
            calibration.reference,
            calibration.pan,
        ),
        tilt: ResolveAxis(
            target,
            calibration.reference,
            calibration.tilt,
        ),
    };
}


export function ReportPositionCalibration(
    calibration: ABEPositionCalibration,
): void {
    Echo(
        "[ABE] POSITION CALIBRATION -> " + calibration.key,
    );

    Echo(
        "[ABE]   REF=" +
        String(calibration.reference.x) + "," +
        String(calibration.reference.y) + "," +
        String(calibration.reference.z),
    );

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
