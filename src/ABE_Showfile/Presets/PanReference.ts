import { ABEZone } from "../Core/Zones";
import { ReadSelectionPhysical } from "../Core/ProgrammerRead";
import { GROUP_ROLE_MASTER, GetZoneGroupNumber } from "../Groups/Numbers";
import { PRESET_POSITION_PAN_MAX_REF, PRESET_POSITION_PAN_MIN_REF } from "./Numbers";
import { ABEPanReference } from "./PanFan";

/**
 * Reads the Pan stored in a reference preset by recalling it on the zone master group and reading the programmer.
 * Returns null when the preset has no Pan for the zone (reference not set yet). Clears the programmer afterwards.
 */
function ReadReferencePan(zone: ABEZone, presetNumber: number): number | null {
    let value: number | null = null;
    try {
        Cmd("ClearAll");
        Cmd("Group " + String(GetZoneGroupNumber(zone, GROUP_ROLE_MASTER)));
        Cmd("At Preset 2." + String(presetNumber));
        const reading = ReadSelectionPhysical("Pan");
        value = reading.value;
        Echo("[ABE] PAN REF 2." + String(presetNumber) + " " + zone.key + " -> value=" + String(reading.value) + " scanned=" + String(reading.scanned) + " " + reading.note);
    }
    catch (err) {
        value = null;
    }
    try { Cmd("ClearAll"); } catch (err) { /* nothing to do */ }
    if (value === null || value === undefined || value !== value) return null;
    return value;
}

/** Pan range of one zone from 2.23 PAN MAX REF / 2.24 PAN MIN REF, or null if either is missing. */
export function ReadZonePanReference(zone: ABEZone): ABEPanReference | null {
    const max = ReadReferencePan(zone, PRESET_POSITION_PAN_MAX_REF);
    const min = ReadReferencePan(zone, PRESET_POSITION_PAN_MIN_REF);
    if (max === null || min === null) return null;
    return { max, min };
}

export const PAN_REFERENCE_MISSING_NOTE = "brak referencji Pan (2.23 PAN MAX REF / 2.24 PAN MIN REF) dla strefy ";
