import {
    ABECapabilities,
    ABEDiscoveredAttribute,
    ABEFeatureGroup,
    CreateEmptyCapabilities,
} from "./Types";

function ContainsAttribute(source: string, tokens: string[]): boolean {
    const lower = source.toLowerCase();
    for (let i = 0; i < tokens.length; i++) {
        if (lower.indexOf(tokens[i]) >= 0) return true;
    }
    return false;
}

function IsZoomAttribute(name: string): boolean {
    const normalized = name.trim().toLowerCase();
    if (normalized === "zoom") return true;
    if (normalized.indexOf("zoom") !== 0) return false;
    for (let i = 4; i < normalized.length; i++) {
        const code = normalized.charCodeAt(i);
        if (code < 48 || code > 57) return false;
    }
    return normalized.length > 4;
}

function NormalizeFeatureGroup(value: string): ABEFeatureGroup {
    const normalized = value.trim().toLowerCase();
    if (normalized === "dimmer") return "DIMMER";
    if (normalized === "position") return "POSITION";
    if (normalized === "gobo") return "GOBO";
    if (normalized === "color" || normalized === "colour") return "COLOR";
    if (normalized === "beam") return "BEAM";
    if (normalized === "focus") return "FOCUS";
    if (normalized === "control") return "CONTROL";
    return "";
}

function ReadObjectName(value: any): string {
    if (value === null || value === undefined) return "";
    if (typeof value === "string") return value.trim();
    try {
        const name = value.name;
        if (typeof name === "string" && name.trim().length > 0) return name.trim();
    } catch (err) {}
    try {
        const name = value.Get(value, "NAME");
        if (typeof name === "string" && name.trim().length > 0) return name.trim();
    } catch (err) {}
    return "";
}

function ReadFeatureGroupValue(handle: any, property: string): string {
    try {
        const value = handle[property];
        const name = ReadObjectName(value);
        if (name.length > 0) return name;
    } catch (err) {}

    try {
        const value = handle.Get(handle, property);
        const name = ReadObjectName(value);
        if (name.length > 0) return name;
    } catch (err) {}

    return "";
}

function ResolveFeatureGroup(handle: any): ABEFeatureGroup {
    if (handle === null || handle === undefined) return "";

    const properties = [
        "FEATUREGROUP",
        "FeatureGroup",
        "featureGroup",
        "FEATURE_GROUP",
        "feature_group",
    ];

    for (let i = 0; i < properties.length; i++) {
        const name = ReadFeatureGroupValue(handle, properties[i]);
        const group = NormalizeFeatureGroup(name);
        if (group !== "") return group;
    }

    const featureProperties = ["FEATURE", "Feature", "feature"];
    for (let i = 0; i < featureProperties.length; i++) {
        let feature: any = null;
        try { feature = handle[featureProperties[i]]; } catch (err) { feature = null; }
        if (feature === null || feature === undefined) {
            try { feature = handle.Get(handle, featureProperties[i]); } catch (err) { feature = null; }
        }
        if (feature === null || feature === undefined) continue;

        for (let p = 0; p < properties.length; p++) {
            const name = ReadFeatureGroupValue(feature, properties[p]);
            const group = NormalizeFeatureGroup(name);
            if (group !== "") return group;
        }
    }

    return "";
}

function GetUIChannelAttributeName(channel: any): string | null {
    if (channel == null) return null;

    try {
        const subAttr: unknown = channel.SUBATTRIBUTE;
        if (typeof subAttr === "string" && subAttr.trim().length > 0) return subAttr.trim();
    } catch (err) {}

    try {
        const index: unknown = channel.INDEX;
        if (typeof index === "number") {
            const attribute: any = GetAttributeByUIChannel(index - 1);
            const attributeName: unknown = attribute && attribute.name;
            if (typeof attributeName === "string" && attributeName.trim().length > 0) return attributeName.trim();
        }
    } catch (err) {}

    return null;
}

function GetUIChannelIndex(channel: any): number | null {
    try {
        const index = channel.INDEX;
        if (typeof index === "number") return index;
    } catch (err) {}
    return null;
}

function DetectFromChannels(channels: any[], caps: ABECapabilities): { checked: number; attributes: ABEDiscoveredAttribute[] } {
    let checked = 0;
    const attributes: ABEDiscoveredAttribute[] = [];

    for (let i = 0; i < channels.length; i++) {
        const channel = channels[i];
        const name = GetUIChannelAttributeName(channel);
        if (name === null) continue;
        checked++;

        const uiChannelIndex = GetUIChannelIndex(channel);
        let attributeHandle: any = null;
        if (uiChannelIndex !== null) {
            try { attributeHandle = GetAttributeByUIChannel(uiChannelIndex - 1); } catch (err) { attributeHandle = null; }
        }

        const featureGroup = ResolveFeatureGroup(attributeHandle);
        let exists = false;
        for (let a = 0; a < attributes.length; a++) {
            if (attributes[a].name === name && attributes[a].uiChannelIndex === uiChannelIndex) {
                exists = true;
                break;
            }
        }
        if (!exists) attributes.push({ name, featureGroup, uiChannelIndex });

        ApplyAttributeName(caps, name);
    }

    return { checked, attributes };
}

export function ApplyAttributeName(caps: ABECapabilities, name: string): void {
    if (ContainsAttribute(name, ["dimmer"])) { caps.dimmer = true; return; }
    if (ContainsAttribute(name, ["pan"])) { caps.pan = true; return; }
    if (ContainsAttribute(name, ["tilt"])) { caps.tilt = true; return; }
    if (ContainsAttribute(name, ["colorrgb", "cto", "color"])) { caps.color = true; return; }
    if (IsZoomAttribute(name)) {
        caps.zoom = true;
        if (caps.zoomAttribute === null) caps.zoomAttribute = name;
        return;
    }
    if (ContainsAttribute(name, ["focus"])) { caps.focus = true; return; }
    if (ContainsAttribute(name, ["gobo1"])) { caps.gobo1 = true; return; }
    if (ContainsAttribute(name, ["gobo2"])) { caps.gobo2 = true; return; }
    if (ContainsAttribute(name, ["prism"])) {
        caps.prism = true;
        if (caps.prismAttribute === null) caps.prismAttribute = name;
        return;
    }
    if (ContainsAttribute(name, ["frost"])) {
        caps.frost = true;
        if (caps.frostAttribute === null) caps.frostAttribute = name;
        return;
    }
    if (ContainsAttribute(name, ["shutter", "strobe", "stro"])) { caps.strobe = true; return; }
}

export function DetectCapabilities(fixture: any): { caps: ABECapabilities; channels: number; attributes: ABEDiscoveredAttribute[] } {
    const caps = CreateEmptyCapabilities();
    if (fixture == null) return { caps, channels: 0, attributes: [] };

    let channels: any[] = [];
    try {
        const returned: any = GetUIChannels(fixture, true);
        if (Array.isArray(returned)) channels = returned;
    } catch (err) {}

    const detected = DetectFromChannels(channels, caps);
    return { caps, channels: detected.checked, attributes: detected.attributes };
}
