import {
    ABEPositionReference,
    ABEPositionReferenceCalibration,
} from "./PositionCalibration";

export type ABECalibrationKey = "DOWN" | "MID" | "UP";

export const ABE_REFERENCE_PRESET_DOWN = "ABE_REF_DOWN";
export const ABE_REFERENCE_PRESET_MID = "ABE_REF_MID";
export const ABE_REFERENCE_PRESET_UP = "ABE_REF_UP";

export interface ABECapturedPositionReference extends ABEPositionReference {
    fixtureNumber: number;
    key: ABECalibrationKey;
}

function ReferencePresetName(key: ABECalibrationKey): string {
    if (key === "DOWN") return ABE_REFERENCE_PRESET_DOWN;
    if (key === "MID") return ABE_REFERENCE_PRESET_MID;
    return ABE_REFERENCE_PRESET_UP;
}

/**
 * Create the three showfile-wide reference preset objects without overwrite.
 *
 * These are intentionally initialized separately from calibration capture.
 * The user can then select any fixture group, set the fixtures straight, and
 * store/update the corresponding reference preset. Because the presets are
 * selective, one preset can accumulate data for many fixture types.
 */
export function InitializeReferencePresets(): void {
    Echo("[ABE] REFERENCE PRESET INITIALIZATION");
    Echo("[ABE] Creating ABE_REF_DOWN / ABE_REF_MID / ABE_REF_UP if needed");

    Cmd("ClearAll");
    Cmd("Store Preset 2.\"" + ABE_REFERENCE_PRESET_DOWN + "\" /NoConfirmation");
    Cmd("Store Preset 2.\"" + ABE_REFERENCE_PRESET_MID + "\" /NoConfirmation");
    Cmd("Store Preset 2.\"" + ABE_REFERENCE_PRESET_UP + "\" /NoConfirmation");
    Cmd("ClearAll");

    Echo("[ABE] Reference preset initialization commands sent.");
    Echo("[ABE] IMPORTANT: no overwrite was requested.");
    Echo("[ABE] Next: select fixtures, set straight DOWN/MID/UP, then Store each reference preset.");
}

function ReadSelectedProgrammerAttribute(attributeName: string): number | null {
    const selected = SelectionFirst();
    if (selected === null) return null;

    const attributeIndex = GetAttributeIndex(attributeName);
    if (attributeIndex === null) return null;

    const uiChannelIndex = GetUIChannelIndex(selected, attributeIndex);
    if (uiChannelIndex === null) return null;

    const value = GetProgPhaserValue(uiChannelIndex, 0);
    if (value === null) return null;

    if (value.absolute_value !== null) return Number(value.absolute_value);
    if (value.absolute !== null) return Number(value.absolute);
    return null;
}

/**
 * Read one calibration point from the showfile-wide ABE reference preset.
 *
 * The reference presets are selective. We temporarily select the requested
 * fixture, call the reference preset into the programmer, and then read its
 * real Pan/Tilt values. This means one reference preset can contain data for
 * every fixture type in the showfile.
 */
export function ReadPositionReferenceFromPreset(
    fixtureNumber: number,
    key: ABECalibrationKey,
): ABECapturedPositionReference | null {
    Cmd("ClearAll");
    Cmd("Fixture " + String(fixtureNumber));
    Cmd("At Preset 2.\"" + ReferencePresetName(key) + "\"");

    const pan = ReadSelectedProgrammerAttribute("Pan");
    const tilt = ReadSelectedProgrammerAttribute("Tilt");

    Cmd("ClearAll");

    if (pan === null || tilt === null) return null;

    return {
        fixtureNumber,
        key,
        pan,
        tilt,
    };
}

export function ReadPositionReferenceCalibrationFromPresets(
    fixtureNumber: number,
): ABEPositionReferenceCalibration | null {
    const down = ReadPositionReferenceFromPreset(fixtureNumber, "DOWN");
    const mid = ReadPositionReferenceFromPreset(fixtureNumber, "MID");
    const up = ReadPositionReferenceFromPreset(fixtureNumber, "UP");

    if (down === null || mid === null || up === null) {
        Echo(
            "[ABE] CALIBRATION INCOMPLETE -> fixture " +
            String(fixtureNumber) +
            " (missing data in one of ABE_REF_DOWN/MID/UP)",
        );
        return null;
    }

    return {
        down: { pan: down.pan, tilt: down.tilt },
        mid: { pan: mid.pan, tilt: mid.tilt },
        up: { pan: up.pan, tilt: up.tilt },
    };
}

export function ReportPositionReferenceCalibrationFromPresets(
    fixtureNumber: number,
): boolean {
    const calibration = ReadPositionReferenceCalibrationFromPresets(fixtureNumber);
    if (calibration === null) return false;

    Echo("[ABE] ================================");
    Echo("[ABE] POSITION REFERENCE " + String(fixtureNumber));
    Echo("[ABE] DOWN -> PAN=" + String(calibration.down.pan) + " TILT=" + String(calibration.down.tilt));
    Echo("[ABE] MID  -> PAN=" + String(calibration.mid.pan) + " TILT=" + String(calibration.mid.tilt));
    Echo("[ABE] UP   -> PAN=" + String(calibration.up.pan) + " TILT=" + String(calibration.up.tilt));
    Echo("[ABE] ================================");
    return true;
}

/**
 * Legacy compatibility: calibration is now sourced from the three reference
 * presets rather than GlobalVars. This function intentionally keeps the old
 * exported name so existing callers do not break.
 */
export function ReadPositionReferenceCalibration(
    fixtureNumber: number,
): ABEPositionReferenceCalibration | null {
    return ReadPositionReferenceCalibrationFromPresets(fixtureNumber);
}

export function ReportPositionReferenceCalibration(
    fixtureNumber: number,
): boolean {
    return ReportPositionReferenceCalibrationFromPresets(fixtureNumber);
}

/**
 * Legacy capture API is no longer used by ABE. Keep it as a hard failure so
 * old debug commands cannot silently create a second calibration system.
 */
export function CapturePositionReference(
    fixtureNumber: number,
    key: ABECalibrationKey,
): ABECapturedPositionReference | null {
    Echo(
        "[ABE] CALIBRATION -> manual GlobalVar capture removed. " +
        "Use selective preset \"" + ReferencePresetName(key) + "\".",
    );
    return null;
}
