import {
    ABECapabilities,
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

function DetectFromChannels(channels: any[], caps: ABECapabilities): number {
    let checked = 0;
    for (let i = 0; i < channels.length; i++) {
        const name = GetUIChannelAttributeName(channels[i]);
        if (name === null) continue;
        checked++;
        ApplyAttributeName(caps, name);
    }
    return checked;
}

export function DetectCapabilities(fixture: any): { caps: ABECapabilities; channels: number } {
    const caps = CreateEmptyCapabilities();
    if (fixture == null) return { caps, channels: 0 };

    let channels: any[] = [];
    try {
        const returned: any = GetUIChannels(fixture, true);
        if (Array.isArray(returned)) channels = returned;
    } catch (err) {}

    return { caps, channels: DetectFromChannels(channels, caps) };
}
