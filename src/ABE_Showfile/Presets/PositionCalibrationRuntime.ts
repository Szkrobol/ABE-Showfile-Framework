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

function ReadPresetData(presetName: string): any {
    const objects = ObjectList("Preset 2.\"" + presetName + "\"");
    if (objects === null || objects.length === 0) {
        Echo("[ABE] Reference preset not found: " + presetName);
        return null;
    }

    const preset = objects[0];
    if (preset === null || preset === undefined) {
        Echo("[ABE] Reference preset handle unavailable: " + presetName);
        return null;
    }

    const getPresetData: any = GetPresetData;
    const data: any = getPresetData(preset, false, true);
    if (data === null || data === undefined) {
        Echo("[ABE] No preset data: " + presetName);
        return null;
    }
    return data;
}

/**
 * Debug-only raw dump of the stored preset data.
 * This intentionally does not interpret PAN/TILT. The goal is to learn the
 * exact MA3 GetPresetData() table structure before implementing the reader.
 */
export function DumpReferencePresetData(fixtureNumber: number, presetName: string): void {
    Echo("[ABE] ================================================");
    Echo("[ABE] RAW PRESET DATA DUMP");
    Echo("[ABE] preset=" + presetName + " fixture=" + String(fixtureNumber));
    Echo("[ABE] ================================================");

    const data = ReadPresetData(presetName);
    if (data === null || data === undefined) return;

    Echo("[ABE] TOP-LEVEL KEYS:");
    for (const key in data) {
        Echo("[ABE]   data[" + key + "] = " + String(data[key]));
    }

    const byFixtures: any = data.by_fixtures;
    if (byFixtures === null || byFixtures === undefined) {
        Echo("[ABE] by_fixtures = <nil>");
        return;
    }

    Echo("[ABE] BY_FIXTURES KEYS:");
    let fixtureFound = false;
    for (const key in byFixtures) {
        const numericKey = Number(key);
        Echo("[ABE]   fixture key=" + key + " numeric=" + String(numericKey));

        if (numericKey !== fixtureNumber) continue;
        fixtureFound = true;

        const fixtureData: any = byFixtures[key];
        Echo("[ABE]   >>> MATCH FIXTURE " + String(fixtureNumber));
        if (fixtureData === null || fixtureData === undefined) {
            Echo("[ABE]   fixtureData=<nil>");
            continue;
        }

        Echo("[ABE]   FIXTURE DATA KEYS:");
        for (const channelKey in fixtureData) {
            const channelData: any = fixtureData[channelKey];
            Echo("[ABE]     channel key=" + channelKey + " value=" + String(channelData));
            if (channelData === null || channelData === undefined) continue;

            for (const field in channelData) {
                Echo("[ABE]       channelData[" + field + "] = " + String(channelData[field]));
            }
        }
    }

    if (!fixtureFound) {
        Echo("[ABE] >>> NO EXACT FIXTURE KEY " + String(fixtureNumber));
    }

    Echo("[ABE] ================================================");
}

function ReadPresetAttributeValue(
    fixtureNumber: number,
    presetName: string,
    attributeName: string,
): number | null {
    const data = ReadPresetData(presetName);
    if (data === null || data === undefined) return null;

    const byFixtures: any = data.by_fixtures;
    if (byFixtures === null || byFixtures === undefined) {
        Echo("[ABE] Preset has no by_fixtures data: " + presetName);
        return null;
    }

    let fixtureData: any = null;
    for (const key in byFixtures) {
        if (Number(key) !== fixtureNumber) continue;
        fixtureData = byFixtures[key];
        break;
    }

    if (fixtureData === null || fixtureData === undefined) return null;

    const wanted = attributeName.toUpperCase();

    for (const key in fixtureData) {
        const channelIndex = Number(key);
        if (!Number.isInteger(channelIndex)) continue;

        const channelData: any = fixtureData[key];
        if (channelData === null || channelData === undefined) continue;

        let attribute: any = null;
        try {
            attribute = GetAttributeByUIChannel(channelIndex);
        }
        catch (err) {
            attribute = null;
        }
        if (attribute === null || attribute === undefined) continue;

        let name: any = null;
        try {
            name = attribute.Get("Name");
        }
        catch (err) {
            name = null;
        }

        if (typeof name !== "string") continue;
        if (name.toUpperCase() !== wanted) continue;

        if (typeof channelData.absolute_value === "number") return channelData.absolute_value;
        if (typeof channelData.absolute === "number") return channelData.absolute;
    }

    return null;
}

export function ReadPositionReferenceFromPreset(
    fixtureNumber: number,
    key: ABECalibrationKey,
): ABECapturedPositionReference | null {
    const presetName = ReferencePresetName(key);
    const pan = ReadPresetAttributeValue(fixtureNumber, presetName, "Pan");
    const tilt = ReadPresetAttributeValue(fixtureNumber, presetName, "Tilt");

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
