export const ABE_REGISTRY_VERSION = "2";
export const ABE_REGISTRY_INDEX_VAR = "ABE_Registry_Index";
export const ABE_REGISTRY_VERSION_VAR = "ABE_Registry_Version";
export const ABE_REGISTRY_PREFIX = "ABE_Registry_";

export type ABERegistryObjectType =
    | "GROUP"
    | "PRESET"
    | "MATRICKS"
    | "PHASER"
    | "SEQUENCE"
    | "MACRO"
    | "LAYOUT";

export interface ABERegistryEntry {
    id: string;
    type: ABERegistryObjectType;
    number: string;
    zone: string;
    fixtureType: string;
    group: string;
    attribute: string;
    logicalIndex: number;
    name: string;
}

function IsAlphaNumeric(char: string): boolean {
    const code = char.charCodeAt(0);
    return (
        (code >= 48 && code <= 57) ||
        (code >= 65 && code <= 90) ||
        (code >= 97 && code <= 122)
    );
}

function SanitizeIdPart(value: string): string {
    let result = "";

    for (let i = 0; i < value.length; i++) {
        const char = value.charAt(i).toUpperCase();
        result += IsAlphaNumeric(char) ? char : "_";
    }

    let start = 0;
    while (start < result.length && result.charAt(start) === "_") start++;

    let end = result.length;
    while (end > start && result.charAt(end - 1) === "_") end--;

    return result.substring(start, end);
}

/**
 * Patch fixture names are instance names, e.g. "MAC Viper 1", "Pointe 1"
 * or "BMFL Spot 1". Registry identity must describe the logical fixture type,
 * not the physical instance number. Only a trailing numeric token is removed.
 */
export function NormalizeFixtureTypeName(value: string): string {
    let end = value.length;

    while (end > 0 && value.charAt(end - 1) === " ") end--;

    let startDigits = end;
    while (startDigits > 0) {
        const code = value.charCodeAt(startDigits - 1);
        if (code < 48 || code > 57) break;
        startDigits--;
    }

    if (startDigits === end) return value.substring(0, end);

    if (startDigits > 0 && value.charAt(startDigits - 1) === " ") {
        return value.substring(0, startDigits - 1);
    }

    return value.substring(0, end);
}

function GetStablePresetFixtureName(value: string): string {
    const normalized = NormalizeFixtureTypeName(value);
    const upper = normalized.toUpperCase();

    if (upper.indexOf("MAC ") === 0) {
        return upper.substring(4);
    }

    return upper;
}

function Pad2(value: number): string {
    if (value < 10) return "0" + String(value);
    return String(value);
}

function GetStablePresetName(entry: ABERegistryEntry): string {
    if (entry.type !== "PRESET") return entry.name;

    const fixtureName = GetStablePresetFixtureName(entry.fixtureType);

    // MASTER is the Registry/group scope used to build the preset, but it is
    // an implementation detail and should not be exposed in the MA3 label.
    const prefix = entry.zone.toUpperCase() + " " + fixtureName;

    if (entry.attribute.indexOf("Gobo") === 0 && entry.attribute.indexOf("Pos") < 0) {
        const wheel = entry.attribute.substring(4);
        return prefix + " G" + wheel + "-" + Pad2(entry.logicalIndex);
    }

    if (entry.attribute.indexOf("Gobo") === 0 && entry.attribute.indexOf("Pos") >= 0) {
        const wheel = entry.attribute.substring(4, entry.attribute.length - 3);
        const marker = " ROT ";
        const markerIndex = entry.name.indexOf(marker);
        const slot = markerIndex >= 0 ? entry.name.substring(markerIndex + marker.length) : "";
        if (slot.length > 0) return prefix + " G" + wheel + marker + slot;
    }

    if (
        entry.attribute === "Zoom" ||
        entry.attribute === "Frost" ||
        entry.attribute === "Prism"
    ) {
        return prefix + " " + entry.name;
    }

    return entry.name;
}

function QuoteGlobalVar(value: string): string {
    let result = "";

    for (let i = 0; i < value.length; i++) {
        const char = value.charAt(i);
        if (char === "\\") {
            result += "\\\\";
        } else if (char === "\"") {
            result += "\\\"";
        } else {
            result += char;
        }
    }

    return result;
}

function ReadGlobalVar(name: string): string {
    try {
        const value: any = GetVar(GlobalVars(), name);
        if (value !== null && value !== undefined) return String(value);
    } catch (err) {}
    return "";
}

function WriteGlobalVar(name: string, value: string): void {
    Cmd(
        "SetGlobalVar \"" +
        QuoteGlobalVar(name) +
        "\" \"" +
        QuoteGlobalVar(value) +
        "\"",
    );
}

function EnsureRegistryVersion(): void {
    const currentVersion = ReadGlobalVar(ABE_REGISTRY_VERSION_VAR);
    if (currentVersion === ABE_REGISTRY_VERSION) return;

    WriteGlobalVar(ABE_REGISTRY_INDEX_VAR, "");
    WriteGlobalVar(ABE_REGISTRY_VERSION_VAR, ABE_REGISTRY_VERSION);
}

export function BuildRegistryId(
    zoneKey: string,
    fixtureType: string,
    group: string,
    objectType: ABERegistryObjectType,
    logicalName: string,
): string {
    return (
        SanitizeIdPart(zoneKey) + "_" +
        SanitizeIdPart(NormalizeFixtureTypeName(fixtureType)) + "_" +
        SanitizeIdPart(group) + "_" +
        SanitizeIdPart(objectType) + "_" +
        SanitizeIdPart(logicalName)
    );
}

export function RegisterObject(entry: ABERegistryEntry): void {
    EnsureRegistryVersion();

    const normalizedFixtureType = NormalizeFixtureTypeName(entry.fixtureType);
    const stableName = GetStablePresetName(entry);
    const id = SanitizeIdPart(entry.id);
    const key = ABE_REGISTRY_PREFIX + id;
    const payload = [
        ABE_REGISTRY_VERSION,
        entry.type,
        entry.number,
        entry.zone,
        normalizedFixtureType,
        entry.group,
        entry.attribute,
        String(entry.logicalIndex),
        stableName,
    ].join("|");

    WriteGlobalVar(key, payload);

    if (entry.type === "PRESET" && stableName.length > 0) {
        Cmd("Label Preset " + entry.number + " \"" + stableName + "\"");
    }

    const currentIndex = ReadGlobalVar(ABE_REGISTRY_INDEX_VAR);
    const ids = currentIndex.length > 0 ? currentIndex.split(",") : [];
    let exists = false;
    for (let i = 0; i < ids.length; i++) {
        if (ids[i] === id) {
            exists = true;
            break;
        }
    }
    if (!exists) ids.push(id);

    WriteGlobalVar(ABE_REGISTRY_INDEX_VAR, ids.join(","));
}

export function ResolveObjectNumber(id: string): string {
    const sanitized = SanitizeIdPart(id);
    const payload = ReadGlobalVar(ABE_REGISTRY_PREFIX + sanitized);
    if (payload.length === 0) return "";

    const fields = payload.split("|");
    if (fields.length < 3) return "";
    return fields[2];
}

export function GetRegistryIds(): string[] {
    const value = ReadGlobalVar(ABE_REGISTRY_INDEX_VAR);
    if (value.length === 0) return [];
    return value.split(",");
}

export function DebugRegistry(): void {
    const ids = GetRegistryIds();
    Echo("[ABE] =======================================");
    Echo("[ABE] ABE OBJECT REGISTRY");
    Echo("[ABE] VERSION=" + ABE_REGISTRY_VERSION);
    Echo("[ABE] ENTRIES=" + String(ids.length));
    Echo("[ABE] =======================================");

    for (let i = 0; i < ids.length; i++) {
        const id = ids[i];
        const payload = ReadGlobalVar(ABE_REGISTRY_PREFIX + id);
        Echo("[ABE] " + id + " -> " + payload);
    }

    Echo("[ABE] =======================================");
}
