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

function IsTableLike(value: any): boolean {
    const valueType = typeof value;
    return valueType === "object" || valueType === "table";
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

function DumpValueNode(value: any, path: string, depth: number): void {
    if (value === null || value === undefined) {
        Echo("[ABE]       " + path + " = <nil>");
        return;
    }

    if (!IsTableLike(value)) {
        Echo("[ABE]       " + path + " = " + String(value));
        return;
    }

    if (depth > 5) {
        Echo("[ABE]       " + path + " = <max depth>");
        return;
    }

    let found = false;
    for (const key in value) {
        found = true;
        const field: any = value[key];
        if (IsTableLike(field)) {
            Echo("[ABE]       " + path + "[" + key + "] = table");
            DumpValueNode(field, path + "[" + key + "]", depth + 1);
        } else {
            Echo("[ABE]       " + path + "[" + key + "] = " + String(field));
        }
    }

    if (!found) Echo("[ABE]       " + path + " = <empty table>");
}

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
                const fieldValue: any = channelData[field];
                Echo("[ABE]       channelData[" + field + "] = " + String(fieldValue));

                // MA3 exposes this node as a Lua table. TypeScriptToLua's typeof
                // therefore reports "table", not JavaScript "object".
                if (field === "1" && IsTableLike(fieldValue)) {
                    Echo("[ABE]       >>> EXPANDING STORED VALUE NODE channelData[1]");
                    DumpValueNode(fieldValue, "channelData[1]", 0);
                }
            }
        }
    }

    if (!fixtureFound) {
        Echo("[ABE] >>> NO EXACT FIXTURE KEY " + String(fixtureNumber));
    }

    Echo("[ABE] ================================================");
}

/**
 * Search recursively for an absolute value inside a value node.
 * The caller deliberately passes only the stored-value node, never the whole
 * channel table, so metadata cannot be mistaken for the preset value.
 */
function FindAbsoluteValue(value: any, depth: number): number | null {
    if (value === null || value === undefined) return null;
    if (depth > 8) return null;
    if (!IsTableLike(value)) return null;

    for (const key in value) {
        const field: any = value[key];
        if (key === "absolute_value" && typeof field === "number") return field;
        if (key === "absolute" && typeof field === "number") return field;
    }

    for (const key in value) {
        const field: any = value[key];
        if (field === null || field === undefined) continue;
        if (!IsTableLike(field)) continue;

        const nested = FindAbsoluteValue(field, depth + 1);
        if (nested !== null) return nested;
    }

    return null;
}

function ReadStoredChannelValue(channelData: any): number | null {
    if (channelData === null || channelData === undefined) return null;

    // MA3 GetPresetData() exposes channel metadata together with the stored
    // value. The stored value is in numeric entry [1]. Do NOT scan the whole
    // channel table: metadata may also contain an absolute_value such as 50.
    const storedNode = channelData["1"];
    if (storedNode !== null && storedNode !== undefined) {
        const storedValue = FindAbsoluteValue(storedNode, 0);
        if (storedValue !== null) return storedValue;
    }

    // Fallback for numeric entries if MA3 exposes a different numeric key.
    for (const key in channelData) {
        if (key === "1") continue;
        if (String(Number(key)) !== key) continue;

        const numericNode = channelData[key];
        if (numericNode === null || numericNode === undefined) continue;

        const numericValue = FindAbsoluteValue(numericNode, 0);
        if (numericValue !== null) return numericValue;
    }

    return null;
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
        if (key.toUpperCase() !== wanted) continue;

        const channelData: any = fixtureData[key];
        return ReadStoredChannelValue(channelData);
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
