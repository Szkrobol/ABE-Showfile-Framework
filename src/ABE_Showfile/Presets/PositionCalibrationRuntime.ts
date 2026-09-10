import {
    ABEPositionReference,
    ABEPositionReferenceCalibration,
} from "./PositionCalibration";

export type ABECalibrationKey = "DOWN" | "MID" | "UP";

export interface ABECapturedPositionReference extends ABEPositionReference {
    fixtureNumber: number;
    key: ABECalibrationKey;
}

function VariablePrefix(fixtureNumber: number, key: ABECalibrationKey): string {
    return "ABE_PosCal_" + String(fixtureNumber) + "_" + key;
}

function ReadNumber(name: string): number | null {
    const value = GetVar(GlobalVars(), name);
    if (value === null) return null;

    const numberValue = Number(value);
    if (numberValue !== numberValue) return null;
    return numberValue;
}

function WriteNumber(name: string, value: number): void {
    SetVar(GlobalVars(), name, value);
}

function ReadProgrammerAttribute(
    fixtureNumber: number,
    attributeName: string,
): number | null {
    Cmd("ClearSelection");
    Cmd("Fixture " + String(fixtureNumber));

    const selected = SelectionFirst();
    if (selected === null) {
        Echo("[ABE] CALIBRATION -> no selected fixture " + String(fixtureNumber));
        return null;
    }

    const attributeIndex = GetAttributeIndex(attributeName);
    if (attributeIndex === null) {
        Echo("[ABE] CALIBRATION -> attribute not found: " + attributeName);
        return null;
    }

    const uiChannelIndex = GetUIChannelIndex(selected, attributeIndex);
    if (uiChannelIndex === null) {
        Echo(
            "[ABE] CALIBRATION -> UIChannel not found: " +
            attributeName + " fixture=" + String(fixtureNumber),
        );
        return null;
    }

    const value = GetProgPhaserValue(uiChannelIndex, 0);
    if (value === null) {
        Echo(
            "[ABE] CALIBRATION -> no programmer value: " +
            attributeName + " fixture=" + String(fixtureNumber),
        );
        return null;
    }

    if (value.absolute_value !== null) {
        return Number(value.absolute_value);
    }

    if (value.absolute !== null) {
        return Number(value.absolute);
    }

    Echo(
        "[ABE] CALIBRATION -> programmer value has no absolute layer: " +
        attributeName,
    );
    return null;
}

/**
 * Capture the currently programmed real PAN/TILT for one fixture.
 *
 * The operator should first set the desired physical straight position in
 * the programmer, then call this function for DOWN, MID or UP.
 */
export function CapturePositionReference(
    fixtureNumber: number,
    key: ABECalibrationKey,
): ABECapturedPositionReference | null {
    const pan = ReadProgrammerAttribute(fixtureNumber, "Pan");
    const tilt = ReadProgrammerAttribute(fixtureNumber, "Tilt");

    if (pan === null || tilt === null) {
        Echo(
            "[ABE] CALIBRATION FAILED -> " +
            String(fixtureNumber) + " " + key,
        );
        return null;
    }

    const prefix = VariablePrefix(fixtureNumber, key);
    WriteNumber(prefix + "_PAN", pan);
    WriteNumber(prefix + "_TILT", tilt);

    Echo(
        "[ABE] CALIBRATED " + String(fixtureNumber) +
        " " + key + " -> PAN=" + String(pan) +
        " TILT=" + String(tilt),
    );

    return {
        fixtureNumber,
        key,
        pan,
        tilt,
    };
}

export function ReadPositionReference(
    fixtureNumber: number,
    key: ABECalibrationKey,
): ABECapturedPositionReference | null {
    const prefix = VariablePrefix(fixtureNumber, key);
    const pan = ReadNumber(prefix + "_PAN");
    const tilt = ReadNumber(prefix + "_TILT");

    if (pan === null || tilt === null) return null;

    return {
        fixtureNumber,
        key,
        pan,
        tilt,
    };
}

export function ReadPositionReferenceCalibration(
    fixtureNumber: number,
): ABEPositionReferenceCalibration | null {
    const down = ReadPositionReference(fixtureNumber, "DOWN");
    const mid = ReadPositionReference(fixtureNumber, "MID");
    const up = ReadPositionReference(fixtureNumber, "UP");

    if (down === null || mid === null || up === null) {
        Echo(
            "[ABE] CALIBRATION INCOMPLETE -> fixture " +
            String(fixtureNumber),
        );
        return null;
    }

    return {
        down: { pan: down.pan, tilt: down.tilt },
        mid: { pan: mid.pan, tilt: mid.tilt },
        up: { pan: up.pan, tilt: up.tilt },
    };
}

export function ReportPositionReferenceCalibration(
    fixtureNumber: number,
): boolean {
    const calibration = ReadPositionReferenceCalibration(fixtureNumber);
    if (calibration === null) return false;

    Echo("[ABE] ================================");
    Echo("[ABE] POSITION CALIBRATION " + String(fixtureNumber));
    Echo("[ABE] DOWN -> PAN=" + String(calibration.down.pan) + " TILT=" + String(calibration.down.tilt));
    Echo("[ABE] MID  -> PAN=" + String(calibration.mid.pan) + " TILT=" + String(calibration.mid.tilt));
    Echo("[ABE] UP   -> PAN=" + String(calibration.up.pan) + " TILT=" + String(calibration.up.tilt));
    Echo("[ABE] ================================");
    return true;
}
