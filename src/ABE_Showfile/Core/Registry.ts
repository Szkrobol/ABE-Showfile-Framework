export const ABE_REGISTRY_VERSION = "1";
export const ABE_REGISTRY_INDEX_VAR = "ABE_Registry_Index";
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

export function BuildRegistryId(
    zoneKey: string,
    fixtureType: string,
    group: string,
    objectType: ABERegistryObjectType,
    logicalName: string,
): string {
    return (
        SanitizeIdPart(zoneKey) + "_" +
        SanitizeIdPart(fixtureType) + "_" +
        SanitizeIdPart(group) + "_" +
        SanitizeIdPart(objectType) + "_" +
        SanitizeIdPart(logicalName)
    );
}

export function RegisterObject(entry: ABERegistryEntry): void {
    const id = SanitizeIdPart(entry.id);
    const key = ABE_REGISTRY_PREFIX + id;
    const payload = [
        ABE_REGISTRY_VERSION,
        entry.type,
        entry.number,
        entry.zone,
        entry.fixtureType,
        entry.group,
        entry.attribute,
        String(entry.logicalIndex),
        entry.name,
    ].join("|");

    WriteGlobalVar(key, payload);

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
