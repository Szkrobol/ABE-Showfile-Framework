import {
    ABECapabilities,
    ABEChannelSet,
    ABEDiscoveredAttribute,
    ABEFeatureGroup,
    ABENativeStrobeCapability,
    ABENativeStrobeFunction,
    ABEChannelFunction,
    ABECapabilitySourceKind,
    ABESemanticCapabilityRole,
    ABESemanticCapabilityModel,
    ABESemanticCapabilitySource,
    ABEFixtureCapabilityResolver,
    CreateEmptyCapabilities,
} from "./Types";

import { GetObjectChildren } from "./Patch";

function ContainsAttribute(source: string, tokens: string[]): boolean {
    const lower = source.toLowerCase();
    for (let i = 0; i < tokens.length; i++) if (lower.indexOf(tokens[i]) >= 0) return true;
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

function IsNativeStrobeAttribute(name: string): boolean {
    const normalized = name.trim().toLowerCase();
    if (normalized === "strobe") return true;
    if (normalized.indexOf("strobe") !== 0) return false;
    if (normalized.indexOf("duration") >= 0 || normalized.indexOf("speed") >= 0 || normalized.indexOf("rate") >= 0 || normalized.indexOf("phase") >= 0) return false;
    for (let i = 6; i < normalized.length; i++) {
        const code = normalized.charCodeAt(i);
        if (code < 48 || code > 57) return false;
    }
    return normalized.length > 6;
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
    const groups: { token: string; group: ABEFeatureGroup }[] = [
        { token: "dimmer", group: "DIMMER" }, { token: "position", group: "POSITION" },
        { token: "gobo", group: "GOBO" }, { token: "color", group: "COLOR" },
        { token: "colour", group: "COLOR" }, { token: "beam", group: "BEAM" },
        { token: "focus", group: "FOCUS" }, { token: "control", group: "CONTROL" },
    ];
    for (let i = 0; i < groups.length; i++) if (normalized.indexOf(groups[i].token) >= 0) return groups[i].group;
    return "";
}

function ReadObjectName(value: any): string {
    if (value === null || value === undefined) return "";
    if (typeof value === "string") return value.trim();
    try { const name = value.name; if (typeof name === "string" && name.trim().length > 0) return name.trim(); } catch (err) {}
    try { const name = value.Get(value, "NAME"); if (typeof name === "string" && name.trim().length > 0) return name.trim(); } catch (err) {}
    return "";
}

function ReadFeatureGroupValue(valueHandle: any, property: string): string {
    if (valueHandle === null || valueHandle === undefined) return "";
    try { const value = valueHandle[property]; const name = ReadObjectName(value); if (name.length > 0) return name; } catch (err) {}
    try { const value = valueHandle.Get(valueHandle, property); const name = ReadObjectName(value); if (name.length > 0) return name; } catch (err) {}
    return "";
}

function ReadParentHandle(handle: any): any {
    if (handle === null || handle === undefined) return null;
    try { const parent = handle.Parent(handle); if (parent !== null && parent !== undefined) return parent; } catch (err) {}
    return null;
}

function ResolveFeatureGroupFromAttributeHierarchy(attributeHandle: any): ABEFeatureGroup {
    if (attributeHandle === null || attributeHandle === undefined) return "";
    let feature: any = null;
    try { feature = attributeHandle.Feature; } catch (err) { feature = null; }
    if (feature === null || feature === undefined) { try { feature = attributeHandle.Get(attributeHandle, "Feature"); } catch (err) { feature = null; } }
    if (feature === null || feature === undefined) return "";
    const textGroup = NormalizeFeatureGroup(ReadObjectName(feature));
    if (textGroup !== "") return textGroup;
    const featureGroup = ReadParentHandle(feature);
    if (featureGroup !== null && featureGroup !== undefined) {
        const parentGroup = NormalizeFeatureGroup(ReadObjectName(featureGroup));
        if (parentGroup !== "") return parentGroup;
    }
    return "";
}

function ResolveFeatureGroupFromHandle(handle: any): ABEFeatureGroup {
    if (handle === null || handle === undefined) return "";
    const hierarchyGroup = ResolveFeatureGroupFromAttributeHierarchy(handle);
    if (hierarchyGroup !== "") return hierarchyGroup;
    const groupProperties = ["FEATUREGROUP", "FeatureGroup", "featureGroup", "FEATURE_GROUP", "feature_group"];
    for (let i = 0; i < groupProperties.length; i++) { const group = NormalizeFeatureGroup(ReadFeatureGroupValue(handle, groupProperties[i])); if (group !== "") return group; }
    const featureProperties = ["FEATURE", "Feature", "feature"];
    for (let i = 0; i < featureProperties.length; i++) {
        let feature: any = null;
        try { feature = handle[featureProperties[i]]; } catch (err) { feature = null; }
        if (feature === null || feature === undefined) { try { feature = handle.Get(handle, featureProperties[i]); } catch (err) { feature = null; } }
        if (feature === null || feature === undefined) continue;
        const featureTextGroup = NormalizeFeatureGroup(ReadObjectName(feature));
        if (featureTextGroup !== "") return featureTextGroup;
        const featureGroup = ReadParentHandle(feature);
        const parentGroup = NormalizeFeatureGroup(ReadObjectName(featureGroup));
        if (parentGroup !== "") return parentGroup;
        for (let p = 0; p < groupProperties.length; p++) { const group = NormalizeFeatureGroup(ReadFeatureGroupValue(feature, groupProperties[p])); if (group !== "") return group; }
    }
    return "";
}

function ResolveFeatureGroup(channelHandle: any, attributeHandle: any): ABEFeatureGroup {
    const fromAttribute = ResolveFeatureGroupFromAttributeHierarchy(attributeHandle); if (fromAttribute !== "") return fromAttribute;
    const fromChannel = ResolveFeatureGroupFromHandle(channelHandle); if (fromChannel !== "") return fromChannel;
    const fromAttributeProperties = ResolveFeatureGroupFromHandle(attributeHandle); if (fromAttributeProperties !== "") return fromAttributeProperties;
    if (channelHandle !== null && channelHandle !== undefined) {
        const attributeProperties = ["ATTRIBUTE", "Attribute", "attribute"];
        for (let i = 0; i < attributeProperties.length; i++) {
            let attribute: any = null;
            try { attribute = channelHandle[attributeProperties[i]]; } catch (err) { attribute = null; }
            if (attribute === null || attribute === undefined) { try { attribute = channelHandle.Get(channelHandle, attributeProperties[i]); } catch (err) { attribute = null; } }
            const group = ResolveFeatureGroupFromAttributeHierarchy(attribute); if (group !== "") return group;
        }
    }
    return "";
}

function GetUIChannelAttributeName(channel: any): string | null {
    if (channel == null) return null;
    try { const subAttr: unknown = channel.SUBATTRIBUTE; if (typeof subAttr === "string" && subAttr.trim().length > 0) return subAttr.trim(); } catch (err) {}
    try { const index: unknown = channel.INDEX; if (typeof index === "number") { const attribute: any = GetAttributeByUIChannel(index - 1); const attributeName: unknown = attribute && attribute.name; if (typeof attributeName === "string" && attributeName.trim().length > 0) return attributeName.trim(); } } catch (err) {}
    return null;
}

function GetUIChannelIndex(channel: any): number | null { try { const index = channel.INDEX; if (typeof index === "number") return index; } catch (err) {} return null; }

function ReadChannelSetName(handle: any, index: number): string {
    try { const name = handle.name; if (typeof name === "string" && name.trim().length > 0) return name.trim(); } catch (err) {}
    try { const name = handle.Get(handle, "NAME"); if (name !== null && name !== undefined && String(name).trim().length > 0) return String(name).trim(); } catch (err) {}
    return "#" + String(index);
}

export function ResolveChannelSetsForUIChannel(uiChannelIndex: number): ABEChannelSet[] {
    let mainAttributeName = "";
    try {
        const attribute = GetAttributeByUIChannel(uiChannelIndex);
        if (attribute !== null && attribute !== undefined) {
            try { if (typeof attribute.name === "string" && attribute.name.trim().length > 0) mainAttributeName = attribute.name.trim(); } catch (err) {}
            if (mainAttributeName.length === 0) {
                try { const name = (attribute as any).Get(attribute, "NAME"); if (name !== null && name !== undefined) mainAttributeName = String(name).trim(); } catch (err) {}
            }
        }
    } catch (err) {}
    if (mainAttributeName.length === 0) return [];

    let attributeIndex: any = null;
    try { attributeIndex = GetAttributeIndex(mainAttributeName); } catch (err) { attributeIndex = null; }
    if (attributeIndex === null || attributeIndex === undefined) return [];

    let channelFunction: any = null;
    try { channelFunction = GetChannelFunction(uiChannelIndex, attributeIndex); } catch (err) { channelFunction = null; }
    if (channelFunction === null || channelFunction === undefined) return [];

    let children: any[] = [];
    try { children = GetObjectChildren(channelFunction); } catch (err) { children = []; }

    const functionHandles: any[] = [channelFunction];
    const parent = ReadParentHandle(channelFunction);
    if (parent !== null && parent !== undefined) {
        const siblings = GetObjectChildren(parent);
        const prefix = mainAttributeName.trim().toLowerCase() + " ";
        for (let s = 0; s < siblings.length; s++) {
            const sibling = siblings[s];
            if (sibling === null || sibling === undefined || sibling === channelFunction) continue;
            const siblingName = ReadObjectName(sibling).toLowerCase();
            if (siblingName.indexOf(prefix) !== 0) continue;
            let suffix = siblingName.substring(prefix.length).trim();
            let numericSuffix = true;
            if (suffix.length === 0) numericSuffix = false;
            for (let q = 0; q < suffix.length; q++) {
                const code = suffix.charCodeAt(q);
                if (code < 48 || code > 57) { numericSuffix = false; break; }
            }
            if (numericSuffix) functionHandles.push(sibling);
        }
    }

    const result: ABEChannelSet[] = [];
    for (let f = 0; f < functionHandles.length; f++) {
        const functionChildren = f === 0 ? children : GetObjectChildren(functionHandles[f]);
        for (let i = 0; i < functionChildren.length; i++) {
            const child = functionChildren[i];
            if (child === null || child === undefined) continue;
            const name = ReadChannelSetName(child, i + 1);
            if (name.trim().toLowerCase() === "no feature") continue;
            let exists = false;
            for (let r = 0; r < result.length; r++) {
                if (result[r].name.trim().toLowerCase() === name.trim().toLowerCase()) { exists = true; break; }
            }
            if (!exists) result.push({ index: result.length + 1, name });
        }
    }
    return result;
}

function ReadUIChannels(fixture: any): any[] {
    let channels: any[] = [];
    try { const returned: any = GetUIChannels(fixture, true); if (returned !== null && returned !== undefined) channels = returned as any[]; } catch (err) {}
    if (channels.length > 0) return channels;
    let fixtureNumber: number | null = null;
    try { const rawNo = fixture.no; if (typeof rawNo === "number") fixtureNumber = rawNo; } catch (err) {}
    if (fixtureNumber !== null) {
        try { const subfixture = GetSubfixture(fixtureNumber); if (subfixture !== null && subfixture !== undefined) { const returned: any = GetUIChannels(subfixture, true); if (returned !== null && returned !== undefined) channels = returned as any[]; } } catch (err) {}
    }
    if (channels.length > 0) return channels;
    function FindChannels(parent: any, depth: number): any[] {
        if (depth > 4 || parent === null || parent === undefined) return [];
        const children: any[] = GetObjectChildren(parent);
        for (let i = 0; i < children.length; i++) {
            const child = children[i];
            try { const returned: any = GetUIChannels(child, true); if (returned !== null && returned !== undefined && (returned as any[]).length > 0) return returned as any[]; } catch (err) {}
            const nested = FindChannels(child, depth + 1); if (nested.length > 0) return nested;
        }
        return [];
    }
    return FindChannels(fixture, 0);
}

function DumpObjectChildren(label: string, handle: any, depth: number): void {
    const children = GetObjectChildren(handle);
    Echo("[ABE] " + label + " CHILDREN=" + String(children.length));
    for (let i = 0; i < children.length; i++) {
        const child = children[i];
        let name = ReadObjectName(child);
        if (name.length === 0) name = "<NO NAME>";
        let noText = "";
        try { const no = child.no; if (typeof no === "number") noText = " NO=" + String(no); } catch (err) {}
        let indexText = "";
        try { const index = child.INDEX; if (typeof index === "number") indexText = " INDEX=" + String(index); } catch (err) {}
        Echo("[ABE] " + label + " #" + String(i + 1) + " NAME=" + name + noText + indexText);
        if (depth > 0) DumpObjectChildren(label + "." + String(i + 1), child, depth - 1);
    }
}

export function DebugShutterHierarchy(fixtureHandle: any, fixtureNumber: number): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] SHUTTER HIERARCHY DEBUG");
    Echo("[ABE] FIXTURE=" + String(fixtureNumber));
    Echo("[ABE] =======================================");
    if (fixtureHandle === null || fixtureHandle === undefined) {
        Echo("[ABE] FAILED TO RECEIVE PATCH FIXTURE HANDLE");
        Echo("[ABE] =======================================");
        return;
    }
    const channels = ReadUIChannels(fixtureHandle);
    Echo("[ABE] UI CHANNELS=" + String(channels.length));
    for (let i = 0; i < channels.length; i++) {
        const channel = channels[i];
        const name = GetUIChannelAttributeName(channel);
        const index = GetUIChannelIndex(channel);
        if (name !== "Shutter1" || index === null) continue;
        Echo("[ABE] TARGET UI CHANNEL INDEX=" + String(index) + " ATTRIBUTE=" + name);
        let attributeHandle: any = null;
        let attributeIndex: any = null;
        try { attributeHandle = GetAttributeByUIChannel(index - 1); } catch (err) { attributeHandle = null; }
        try { attributeIndex = GetAttributeIndex(name); } catch (err) { attributeIndex = null; }
        Echo("[ABE] ATTRIBUTE INDEX=" + String(attributeIndex));
        DumpObjectChildren("ATTRIBUTE", attributeHandle, 1);
        let channelFunction: any = null;
        try { channelFunction = GetChannelFunction(index - 1, attributeIndex); } catch (err) { channelFunction = null; }
        if (channelFunction === null || channelFunction === undefined) Echo("[ABE] CHANNEL FUNCTION=nil");
        else {
            Echo("[ABE] CHANNEL FUNCTION NAME=" + ReadObjectName(channelFunction));
            DumpObjectChildren("CHANNELFUNCTION", channelFunction, 2);
            const parent = ReadParentHandle(channelFunction);
            if (parent !== null && parent !== undefined) {
                Echo("[ABE] CHANNEL FUNCTION PARENT=" + ReadObjectName(parent));
                DumpObjectChildren("CHANNELFUNCTION.PARENT", parent, 1);
            }
        }
        return;
    }
    Echo("[ABE] SHUTTER1 UI CHANNEL NOT FOUND");
    Echo("[ABE] =======================================");
}

function ClassifyNativeStrobeFunction(name: string): string {
    const normalized = name.trim().toLowerCase();
    if (normalized.indexOf("strobemode") >= 0 || normalized.indexOf("strobe mode") >= 0) return "MODE";
    if (normalized.indexOf("stroberandom") >= 0 || normalized.indexOf("random") >= 0) return "RANDOM";
    if (normalized.indexOf("pulseopen") >= 0 || normalized.indexOf("pulse open") >= 0) return "PULSE";
    if (normalized.indexOf("pulseclose") >= 0 || normalized.indexOf("pulse close") >= 0) return "PULSE";
    if (normalized.indexOf("strobe") >= 0) return "STROBE";
    return "";
}

function ResolveNativeStrobeCapability(fixture: any): ABENativeStrobeCapability | null {
    const channels = ReadUIChannels(fixture);
    for (let i = 0; i < channels.length; i++) {
        const channel = channels[i];
        const name = GetUIChannelAttributeName(channel);
        const index = GetUIChannelIndex(channel);
        if (name === null || index === null || name.trim().toLowerCase() !== "shutter1") continue;
        let attributeIndex: any = null;
        try { attributeIndex = GetAttributeIndex(name); } catch (err) { attributeIndex = null; }
        if (attributeIndex === null || attributeIndex === undefined) continue;
        let channelFunction: any = null;
        try { channelFunction = GetChannelFunction(index - 1, attributeIndex); } catch (err) { channelFunction = null; }
        if (channelFunction === null || channelFunction === undefined) continue;
        const parent = ReadParentHandle(channelFunction);
        if (parent === null || parent === undefined) continue;
        const siblings = GetObjectChildren(parent);
        const functions: ABENativeStrobeFunction[] = [];
        for (let s = 0; s < siblings.length; s++) {
            const sibling = siblings[s];
            const classification = ClassifyNativeStrobeFunction(ReadObjectName(sibling));
            if (classification === "") continue;
            let type: "STROBE" | "RANDOM" | "PULSE" | "MODE";
            if (classification === "RANDOM") type = "RANDOM";
            else if (classification === "MODE") type = "MODE";
            else if (classification === "PULSE") type = "PULSE";
            else type = "STROBE";
            const rawSets = GetObjectChildren(sibling);
            const channelSets: ABEChannelSet[] = [];
            for (let c = 0; c < rawSets.length; c++) {
                const child = rawSets[c];
                const childName = ReadObjectName(child);
                if (childName.trim().toLowerCase() === "no feature") continue;
                let duplicate = false;
                for (let d = 0; d < channelSets.length; d++) {
                    if (channelSets[d].name.trim().toLowerCase() === childName.trim().toLowerCase()) { duplicate = true; break; }
                }
                if (!duplicate && childName.length > 0) channelSets.push({ index: channelSets.length + 1, name: childName });
            }
            functions.push({ type, name: ReadObjectName(sibling), attribute: ReadObjectName(sibling), channelSets });
        }
        let hasStrobe = false;
        for (let f = 0; f < functions.length; f++) if (functions[f].type === "STROBE") { hasStrobe = true; break; }
        if (!hasStrobe) continue;
        return { attribute: name, functions };
    }
    return null;
}

export function DebugNativeStrobeDiscovery(fixtureHandle: any, fixtureNumber: number): void {
    Echo("[ABE] ========================================");
    Echo("[ABE] NATIVE STROBE DISCOVERY DEBUG");
    Echo("[ABE] FIXTURE=" + String(fixtureNumber));
    Echo("[ABE] =======================================");
    if (fixtureHandle === null || fixtureHandle === undefined) {
        Echo("[ABE] FAILED TO RECEIVE PATCH FIXTURE HANDLE");
        Echo("[ABE] =======================================");
        return;
    }
    const channels = ReadUIChannels(fixtureHandle);
    Echo("[ABE] UI CHANNELS=" + String(channels.length));
    let found = false;
    for (let i = 0; i < channels.length; i++) {
        const channel = channels[i];
        const name = GetUIChannelAttributeName(channel);
        const index = GetUIChannelIndex(channel);
        Echo("[ABE] UI #" + String(i + 1) + " ATTRIBUTE=" + String(name) + " INDEX=" + String(index));
        if (name === null || index === null) continue;
        if (name.trim().toLowerCase() !== "shutter1") continue;
        found = true;
        Echo("[ABE] SHUTTER ATTRIBUTE=" + name + " UI CHANNEL=" + String(index));
        let attributeIndex: any = null;
        try { attributeIndex = GetAttributeIndex(name); } catch (err) { attributeIndex = null; }
        let channelFunction: any = null;
        try { channelFunction = GetChannelFunction(index - 1, attributeIndex); } catch (err) { channelFunction = null; }
        if (channelFunction === null || channelFunction === undefined) { Echo("[ABE] CHANNEL FUNCTION=nil"); break; }
        const parent = ReadParentHandle(channelFunction);
        if (parent === null || parent === undefined) { Echo("[ABE] CHANNEL FUNCTION PARENT=nil"); break; }
        const siblings = GetObjectChildren(parent);
        Echo("[ABE] NATIVE STROBE FUNCTION CANDIDATES=" + String(siblings.length));
        for (let s = 0; s < siblings.length; s++) {
            const sibling = siblings[s];
            const siblingName = ReadObjectName(sibling);
            const classification = ClassifyNativeStrobeFunction(siblingName);
            if (classification === "") continue;
            Echo("[ABE] CANDIDATE #" + String(s + 1) + " CLASS=" + classification + " NAME=" + siblingName);
            const childSets = GetObjectChildren(sibling);
            for (let c = 0; c < childSets.length; c++) {
                const childName = ReadObjectName(childSets[c]);
                Echo("[ABE]   CHANNELSET #" + String(c + 1) + " NAME=" + (childName.length > 0 ? childName : "<NO NAME>"));
            }
        }
        break;
    }
    if (!found) Echo("[ABE] Shutter1 UI CHANNEL NOT FOUND");
    Echo("[ABE] ========================================");
}

export function DebugShutterChannels(fixtureHandle: any, fixtureNumber: number): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] SHUTTER CHANNEL DISCOVERY DEBUG");
    Echo("[ABE] FIXTURE=" + String(fixtureNumber));
    if (fixtureHandle === null || fixtureHandle === undefined) {
        Echo("[ABE] FAILED TO RECEIVE PATCH FIXTURE HANDLE");
        Echo("[ABE] =======================================");
        return;
    }
    Echo("[ABE] PATCH FIXTURE HANDLE RECEIVED");
    const channels = ReadUIChannels(fixtureHandle);
    Echo("[ABE] UI CHANNELS=" + String(channels.length));
    for (let i = 0; i < channels.length; i++) {
        const channel = channels[i];
        const name = GetUIChannelAttributeName(channel);
        const index = GetUIChannelIndex(channel);
        if (name === null) continue;
        const channelSets = index !== null ? ResolveChannelSetsForUIChannel(index - 1) : [];
        Echo("[ABE] CHANNEL #" + String(i + 1) + " INDEX=" + String(index) + " ATTRIBUTE=" + name + " SETS=" + String(channelSets.length));
        for (let s = 0; s < channelSets.length; s++) Echo("[ABE]   SET #" + String(s + 1) + " INDEX=" + String(channelSets[s].index) + " NAME=" + channelSets[s].name);
    }
    Echo("[ABE] =======================================");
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
        if (uiChannelIndex !== null) { try { attributeHandle = GetAttributeByUIChannel(uiChannelIndex - 1); } catch (err) { attributeHandle = null; } }
        const featureGroup = ResolveFeatureGroup(channel, attributeHandle);
        const channelSets = uiChannelIndex !== null ? ResolveChannelSetsForUIChannel(uiChannelIndex - 1) : [];
        let exists = false;
        for (let a = 0; a < attributes.length; a++) {
            if (attributes[a].name === name && attributes[a].uiChannelIndex === uiChannelIndex) {
                exists = true;
                if (attributes[a].channelSets.length === 0 && channelSets.length > 0) attributes[a].channelSets = channelSets;
                break;
            }
        }
        if (!exists) attributes.push({ name, featureGroup, uiChannelIndex, channelSets });
        ApplyAttributeName(caps, name);
    }
    return { checked, attributes };
}

export function ApplyAttributeName(caps: ABECapabilities, name: string): void {
    if (ContainsAttribute(name, ["dimmer"])) { caps.dimmer = true; return; }
    if (ContainsAttribute(name, ["pan"])) { caps.pan = true; return; }
    if (ContainsAttribute(name, ["tilt"])) { caps.tilt = true; return; }
    if (ContainsAttribute(name, ["colorrgb", "cto", "color"])) { caps.color = true; return; }
    if (IsZoomAttribute(name)) { caps.zoom = true; if (caps.zoomAttribute === null) caps.zoomAttribute = name; return; }
    if (ContainsAttribute(name, ["focus"])) { caps.focus = true; return; }
    if (ContainsAttribute(name, ["gobo1"])) { caps.gobo1 = true; return; }
    if (ContainsAttribute(name, ["gobo2"])) { caps.gobo2 = true; return; }
    if (ContainsAttribute(name, ["prism"])) { caps.prism = true; if (caps.prismAttribute === null) caps.prismAttribute = name; return; }
    if (ContainsAttribute(name, ["frost"])) { caps.frost = true; if (caps.frostAttribute === null) caps.frostAttribute = name; return; }
    if (IsNativeStrobeAttribute(name)) { caps.strobe = true; if (caps.strobeAttribute === null) caps.strobeAttribute = name; return; }
    if (ContainsAttribute(name, ["shutter"])) { caps.shutter = true; if (caps.shutterAttribute === null) caps.shutterAttribute = name; return; }
}

export function FinalizeStrobeCapability(caps: ABECapabilities): void {
    if (caps.strobe) caps.strobeMode = "NATIVE";
    else if (caps.shutter) caps.strobeMode = "SHUTTER";
    else if (caps.dimmer) caps.strobeMode = "DIMMER";
    else caps.strobeMode = "NONE";
}

export function CollectFixtureHierarchyAttributes(fixture: any): ABEDiscoveredAttribute[] {
    const result: ABEDiscoveredAttribute[] = [];

    function Collect(handle: any, path: string, depth: number): void {
        if (handle === null || handle === undefined || depth > 8) return;

        let sourceName = ReadObjectName(handle);
        if (sourceName.length === 0) sourceName = depth === 0 ? "<ROOT>" : "<OBJECT>";

        let sourceNumber: number | null = null;
        try {
            const no = handle.no;
            if (typeof no === "number") sourceNumber = no;
        } catch (err) {}

        let channels: any[] = [];
        try {
            const returned: any = GetUIChannels(handle, true);
            if (returned !== null && returned !== undefined) channels = returned as any[];
        } catch (err) {}

        for (let i = 0; i < channels.length; i++) {
            const channel = channels[i];
            const name = GetUIChannelAttributeName(channel);
            const uiChannelIndex = GetUIChannelIndex(channel);
            if (name === null) continue;

            let attributeHandle: any = null;
            if (uiChannelIndex !== null) {
                try { attributeHandle = GetAttributeByUIChannel(uiChannelIndex - 1); } catch (err) { attributeHandle = null; }
            }

            const featureGroup = ResolveFeatureGroup(channel, attributeHandle);
            const channelSets = uiChannelIndex !== null
                ? ResolveChannelSetsForUIChannel(uiChannelIndex - 1)
                : [];

            const channelFunctions: ABEChannelFunction[] = [];
            if (uiChannelIndex !== null) {
                let attributeIndex: any = null;
                let channelFunction: any = null;
                try { attributeIndex = GetAttributeIndex(name); } catch (err) { attributeIndex = null; }
                try { channelFunction = GetChannelFunction(uiChannelIndex - 1, attributeIndex); } catch (err) { channelFunction = null; }

                if (channelFunction !== null && channelFunction !== undefined) {
                    const parent = ReadParentHandle(channelFunction);
                    const handles: any[] = [channelFunction];
                    if (parent !== null && parent !== undefined) {
                        const siblings = GetObjectChildren(parent);
                        for (let s = 0; s < siblings.length; s++) {
                            const sibling = siblings[s];
                            if (sibling === channelFunction) continue;
                            const siblingName = ReadObjectName(sibling);
                            if (siblingName.length > 0 && siblingName.toLowerCase().indexOf(name.toLowerCase() + " ") === 0) {
                                handles.push(sibling);
                            }
                        }
                    }
                    for (let h = 0; h < handles.length; h++) {
                        const functionName = ReadObjectName(handles[h]);
                        if (functionName.length === 0) continue;
                        const rawSets = GetObjectChildren(handles[h]);
                        const sets: ABEChannelSet[] = [];
                        for (let s = 0; s < rawSets.length; s++) {
                            const setName = ReadObjectName(rawSets[s]);
                            if (setName.length === 0 || setName.toLowerCase() === "no feature") continue;
                            let duplicate = false;
                            for (let d = 0; d < sets.length; d++) {
                                if (sets[d].name.toLowerCase() === setName.toLowerCase()) { duplicate = true; break; }
                            }
                            if (!duplicate) sets.push({ index: sets.length + 1, name: setName });
                        }
                        channelFunctions.push({ name: functionName, channelSets: sets });
                    }
                }
            }

            let exists = false;
            for (let a = 0; a < result.length; a++) {
                const item = result[a];
                if (
                    item.name === name &&
                    item.uiChannelIndex === uiChannelIndex &&
                    item.sourcePath === path
                ) {
                    exists = true;
                    if (item.channelSets.length === 0 && channelSets.length > 0) item.channelSets = channelSets;
                    if ((!item.channelFunctions || item.channelFunctions.length === 0) && channelFunctions.length > 0) item.channelFunctions = channelFunctions;
                    break;
                }
            }

            if (!exists) {
                result.push({
                    name,
                    featureGroup,
                    uiChannelIndex,
                    channelSets,
                    channelFunctions,
                    sourceName,
                    sourcePath: path,
                    sourceNumber,
                    sourceDepth: depth,
                });
            }
        }

        const children = GetObjectChildren(handle);
        for (let i = 0; i < children.length; i++) {
            const child = children[i];
            let childName = ReadObjectName(child);
            if (childName.length === 0) childName = "OBJECT_" + String(i + 1);
            Collect(child, path + " > " + childName, depth + 1);
        }
    }

    Collect(fixture, ReadObjectName(fixture).length > 0 ? ReadObjectName(fixture) : "<ROOT>", 0);
    return result;
}

function ClassifySemanticRoles(attribute: ABEDiscoveredAttribute): ABESemanticCapabilityRole[] {
    const roles: ABESemanticCapabilityRole[] = [];
    const name = attribute.name.trim().toLowerCase();
    const functions = attribute.channelFunctions || [];
    let functionText = "";
    for (let i = 0; i < functions.length; i++) {
        if (functionText.length > 0) functionText += " ";
        functionText += functions[i].name.toLowerCase();
        for (let s = 0; s < functions[i].channelSets.length; s++) functionText += " " + functions[i].channelSets[s].name.toLowerCase();
    }
    const haystack = name + " " + functionText;
    if (attribute.featureGroup === "DIMMER" || name.indexOf("dimmer") >= 0) roles.push("DIMMER");
    if (attribute.featureGroup === "POSITION" || name.indexOf("pan") === 0 || name.indexOf("tilt") === 0) roles.push("POSITION");
    if (attribute.featureGroup === "COLOR" || name.indexOf("color") >= 0 || name.indexOf("colour") >= 0) roles.push("COLOR");
    if (name.indexOf("colorrgb_") === 0 || name.indexOf("rgb") >= 0) roles.push("COLOR_RGB");
    if (attribute.featureGroup === "GOBO" || name.indexOf("gobo") >= 0) roles.push("GOBO");
    if ((name.indexOf("zoom") >= 0 || name.indexOf("prism") >= 0 || name.indexOf("iris") >= 0 || name.indexOf("gobo") >= 0 || name.indexOf("beam") >= 0) &&
        name.indexOf("strobe") < 0 && name.indexOf("shutter") < 0 && name.indexOf("flash") < 0 &&
        name.indexOf("pulse") < 0 && name.indexOf("random") < 0 && name.indexOf("effect") < 0 &&
        name.indexOf("rate") < 0 && name.indexOf("speed") < 0 && name.indexOf("fade") < 0 &&
        name.indexOf("duration") < 0 && name.indexOf("mode") < 0 && name.indexOf("frost") < 0) roles.push("BEAM");
    if (attribute.featureGroup === "FOCUS" || name.indexOf("focus") >= 0) roles.push("FOCUS");
    if (name.indexOf("frost") >= 0 || haystack.indexOf("frost") >= 0) roles.push("FROST");
    if (name.indexOf("strobe") >= 0 || name.indexOf("shutter") >= 0 || name.indexOf("flash") >= 0 || name.indexOf("pulse") >= 0 || name.indexOf("random") >= 0 || haystack.indexOf("strobe") >= 0 || haystack.indexOf("flash") >= 0) roles.push("STROBE");
    if (name.indexOf("effect") >= 0 || name.indexOf("fx") >= 0 || name.indexOf("ramp") >= 0 || name.indexOf("animation") >= 0) roles.push("EFFECT");
    if (attribute.featureGroup === "CONTROL" || name.indexOf("control") >= 0) roles.push("CONTROL");
    if (roles.length === 0) roles.push("OTHER");
    return roles;
}

function ClassifyCapabilitySource(name: string, depth: number, childCount: number): ABECapabilitySourceKind {
    const normalized = name.trim().toLowerCase();
    if (depth === 0) return "ROOT";
    if (normalized.indexOf("instance") >= 0) return "INSTANCE";
    if (normalized.indexOf("pixel") >= 0 && normalized.indexOf("group") >= 0) return "PIXEL_GROUP";
    if (normalized.indexOf("pixel_group") >= 0 || normalized.indexOf("pixel group") >= 0) return "PIXEL_GROUP";
    if (depth === 1) return "MODULE";
    return "OTHER";
}

export function ResolveSemanticCapabilityModel(fixture: any): ABESemanticCapabilityModel {
    const attributes = CollectFixtureHierarchyAttributes(fixture);
    const sources: ABESemanticCapabilitySource[] = [];
    const paths: string[] = [];

    for (let i = 0; i < attributes.length; i++) {
        const attribute = attributes[i];
        const path = attribute.sourcePath !== undefined ? attribute.sourcePath : "<ROOT>";
        let sourceIndex = -1;
        for (let s = 0; s < paths.length; s++) if (paths[s] === path) sourceIndex = s;
        if (sourceIndex < 0) {
            paths.push(path);
            const parts = path.split(" > ");
            const name = attribute.sourceName !== undefined ? attribute.sourceName : parts[parts.length - 1];
            const depth = attribute.sourceDepth !== undefined ? attribute.sourceDepth : Math.max(0, parts.length - 1);
            let childCount = 0;
            try {
                const handle = depth === 0 ? fixture : null;
                if (handle !== null) childCount = GetObjectChildren(handle).length;
            } catch (err) {}
            sources.push({
                kind: ClassifyCapabilitySource(name, depth, childCount),
                name,
                path,
                depth,
                number: attribute.sourceNumber !== undefined && attribute.sourceNumber !== null ? attribute.sourceNumber : null,
                attributes: [],
                roles: [],
            });
            sourceIndex = sources.length - 1;
        }
        attribute.semanticRoles = ClassifySemanticRoles(attribute);
        for (let r = 0; r < attribute.semanticRoles.length; r++) {
            const role = attribute.semanticRoles[r];
            let existsRole = false;
            for (let sr = 0; sr < sources[sourceIndex].roles.length; sr++) if (sources[sourceIndex].roles[sr] === role) existsRole = true;
            if (!existsRole) sources[sourceIndex].roles.push(role);
        }
        sources[sourceIndex].attributes.push(attribute);
    }

    return { sources };
}

export function GetSemanticSourcesByRole(model: ABESemanticCapabilityModel, role: ABESemanticCapabilityRole): ABESemanticCapabilitySource[] {
    const result: ABESemanticCapabilitySource[] = [];
    for (let i = 0; i < model.sources.length; i++) {
        const source = model.sources[i];
        for (let r = 0; r < source.roles.length; r++) {
            if (source.roles[r] === role) {
                result.push(source);
                break;
            }
        }
    }
    return result;
}

export function GetSemanticAttributesByRole(model: ABESemanticCapabilityModel, role: ABESemanticCapabilityRole): ABEDiscoveredAttribute[] {
    const result: ABEDiscoveredAttribute[] = [];
    for (let i = 0; i < model.sources.length; i++) {
        const source = model.sources[i];
        for (let a = 0; a < source.attributes.length; a++) {
            const attribute = source.attributes[a];
            const roles = attribute.semanticRoles || [];
            for (let r = 0; r < roles.length; r++) {
                if (roles[r] === role) {
                    result.push(attribute);
                    break;
                }
            }
        }
    }
    return result;
}

export function FindSemanticAttribute(model: ABESemanticCapabilityModel, role: ABESemanticCapabilityRole, preferredSourceKind?: ABECapabilitySourceKind): ABEDiscoveredAttribute | null {
    let fallback: ABEDiscoveredAttribute | null = null;
    for (let i = 0; i < model.sources.length; i++) {
        const source = model.sources[i];
        if (preferredSourceKind !== undefined && source.kind !== preferredSourceKind) continue;
        for (let a = 0; a < source.attributes.length; a++) {
            const attribute = source.attributes[a];
            const roles = attribute.semanticRoles || [];
            for (let r = 0; r < roles.length; r++) {
                if (roles[r] === role) return attribute;
            }
        }
    }
    if (preferredSourceKind !== undefined) {
        for (let i = 0; i < model.sources.length; i++) {
            const source = model.sources[i];
            for (let a = 0; a < source.attributes.length; a++) {
                const attribute = source.attributes[a];
                const roles = attribute.semanticRoles || [];
                for (let r = 0; r < roles.length; r++) {
                    if (roles[r] === role) {
                        fallback = attribute;
                        break;
                    }
                }
                if (fallback !== null) break;
            }
            if (fallback !== null) break;
        }
    }
    return fallback;
}

export function GetSemanticSourceByKind(model: ABESemanticCapabilityModel, kind: ABECapabilitySourceKind): ABESemanticCapabilitySource | null {
    for (let i = 0; i < model.sources.length; i++) {
        if (model.sources[i].kind === kind) return model.sources[i];
    }
    return null;
}

export function FindSemanticAttributeInSource(source: ABESemanticCapabilitySource | null, role: ABESemanticCapabilityRole): ABEDiscoveredAttribute | null {
    if (source === null) return null;
    for (let a = 0; a < source.attributes.length; a++) {
        const attribute = source.attributes[a];
        const roles = attribute.semanticRoles || [];
        for (let r = 0; r < roles.length; r++) {
            if (roles[r] === role) return attribute;
        }
    }
    return null;
}

export function ResolveSemanticAttribute(model: ABESemanticCapabilityModel, role: ABESemanticCapabilityRole, preferredKinds?: ABECapabilitySourceKind[]): ABEDiscoveredAttribute | null {
    if (preferredKinds !== undefined) {
        for (let k = 0; k < preferredKinds.length; k++) {
            const source = GetSemanticSourceByKind(model, preferredKinds[k]);
            const attribute = FindSemanticAttributeInSource(source, role);
            if (attribute !== null) return attribute;
        }
    }
    return FindSemanticAttribute(model, role);
}

export function ResolveSemanticAttributes(model: ABESemanticCapabilityModel, role: ABESemanticCapabilityRole, preferredKinds?: ABECapabilitySourceKind[]): ABEDiscoveredAttribute[] {
    const result: ABEDiscoveredAttribute[] = [];
    const seen: string[] = [];
    const addFromSource = (source: ABESemanticCapabilitySource | null): void => {
        if (source === null) return;
        for (let a = 0; a < source.attributes.length; a++) {
            const attribute = source.attributes[a];
            const roles = attribute.semanticRoles || [];
            for (let r = 0; r < roles.length; r++) {
                if (roles[r] !== role) continue;
                const key = (attribute.sourcePath || "") + "|" + attribute.name;
                let exists = false;
                for (let s = 0; s < seen.length; s++) if (seen[s] === key) exists = true;
                if (!exists) { seen.push(key); result.push(attribute); }
                break;
            }
        }
    };
    if (preferredKinds !== undefined) for (let k = 0; k < preferredKinds.length; k++) addFromSource(GetSemanticSourceByKind(model, preferredKinds[k]));
    for (let i = 0; i < model.sources.length; i++) addFromSource(model.sources[i]);
    return result;
}


export function CreateSemanticCapabilityResolver(fixture: any): ABEFixtureCapabilityResolver {
    const model = ResolveSemanticCapabilityModel(fixture);
    return {
        get: (role: ABESemanticCapabilityRole, preferredKinds?: ABECapabilitySourceKind[]): ABEDiscoveredAttribute | null =>
            ResolveSemanticAttribute(model, role, preferredKinds),
        getAll: (role: ABESemanticCapabilityRole, preferredKinds?: ABECapabilitySourceKind[]): ABEDiscoveredAttribute[] =>
            ResolveSemanticAttributes(model, role, preferredKinds),
    };
}

export function GetFixtureSemanticCapability(fixture: any, role: ABESemanticCapabilityRole, preferredKinds?: ABECapabilitySourceKind[]): ABEDiscoveredAttribute | null {
    return CreateSemanticCapabilityResolver(fixture).get(role, preferredKinds);
}


export function DebugSemanticCapabilityModel(fixture: any, fixtureNumber: number): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] SEMANTIC CAPABILITY MODEL");
    Echo("[ABE] FIXTURE=" + String(fixtureNumber));
    Echo("[ABE] =======================================");

    const model = ResolveSemanticCapabilityModel(fixture);
    for (let i = 0; i < model.sources.length; i++) {
        const source = model.sources[i];
        Echo("[ABE] " + source.kind + " | " + source.name + " | depth=" + String(source.depth) + " | attrs=" + String(source.attributes.length));
        for (let r = 0; r < source.roles.length; r++) {
            const role = source.roles[r];
            Echo("[ABE]   ROLE " + role);
            for (let a = 0; a < source.attributes.length; a++) {
                const attribute = source.attributes[a];
                const roles = attribute.semanticRoles || [];
                for (let ar = 0; ar < roles.length; ar++) {
                    if (roles[ar] === role) { Echo("[ABE]     " + attribute.name); break; }
                }
            }
        }
    }

    Echo("[ABE] =======================================");
    Echo("[ABE] SEMANTIC CAPABILITY MODEL COMPLETE");
    Echo("[ABE] =======================================");
}

export function DebugFixtureCapabilityHierarchy(fixtureHandle: any, fixtureNumber: number): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] GENERIC CAPABILITY HIERARCHY DEBUG");
    Echo("[ABE] FIXTURE=" + String(fixtureNumber));
    Echo("[ABE] =======================================");

    if (fixtureHandle === null || fixtureHandle === undefined) {
        Echo("[ABE] FAILED TO RECEIVE PATCH FIXTURE HANDLE");
        return;
    }

    const attributes = CollectFixtureHierarchyAttributes(fixtureHandle);
    Echo("[ABE] DISCOVERED ATTRIBUTES=" + String(attributes.length));

    let currentPath = "";
    for (let i = 0; i < attributes.length; i++) {
        const item = attributes[i];
        const path = item.sourcePath !== undefined ? item.sourcePath : "<UNKNOWN>";
        if (path !== currentPath) {
            currentPath = path;
            Echo("[ABE] SOURCE: " + path);
        }

        const feature = item.featureGroup.length > 0 ? item.featureGroup : "UNKNOWN";
        Echo(
            "[ABE]   " + item.name +
            " | FEATURE=" + feature +
            " | UI=" + String(item.uiChannelIndex) +
            " | SETS=" + String(item.channelSets.length)
        );
    }

    Echo("[ABE] =======================================");
    Echo("[ABE] GENERIC CAPABILITY HIERARCHY DEBUG COMPLETE");
    Echo("[ABE] =======================================");
}

export function DetectCapabilities(fixture: any): { caps: ABECapabilities; channels: number; attributes: ABEDiscoveredAttribute[] } {
    const caps = CreateEmptyCapabilities();
    if (fixture == null) return { caps, channels: 0, attributes: [] };
    const channels = ReadUIChannels(fixture);
    const detected = DetectFromChannels(channels, caps);
    const nativeStrobe = ResolveNativeStrobeCapability(fixture);
    if (nativeStrobe !== null) {
        caps.nativeStrobe = nativeStrobe;
        caps.strobe = true;
        caps.strobeAttribute = nativeStrobe.attribute;
    }
    FinalizeStrobeCapability(caps);
    return { caps, channels: detected.checked, attributes: detected.attributes };
}

export function DebugFullChannelHierarchy(fixtureHandle: any, fixtureNumber: number): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] FULL GENERIC CHANNEL HIERARCHY DEBUG");
    Echo("[ABE] FIXTURE=" + String(fixtureNumber));
    Echo("[ABE] =======================================");
    if (fixtureHandle === null || fixtureHandle === undefined) {
        Echo("[ABE] FAILED TO RECEIVE PATCH FIXTURE HANDLE");
        return;
    }

    const channels = ReadUIChannels(fixtureHandle);
    Echo("[ABE] UI CHANNELS=" + String(channels.length));

    for (let i = 0; i < channels.length; i++) {
        const channel = channels[i];
        const name = GetUIChannelAttributeName(channel);
        const index = GetUIChannelIndex(channel);
        if (name === null || index === null) continue;

        let attributeHandle: any = null;
        let attributeIndex: any = null;
        let channelFunction: any = null;
        try { attributeHandle = GetAttributeByUIChannel(index - 1); } catch (err) { attributeHandle = null; }
        try { attributeIndex = GetAttributeIndex(name); } catch (err) { attributeIndex = null; }
        try { channelFunction = GetChannelFunction(index - 1, attributeIndex); } catch (err) { channelFunction = null; }

        const featureGroup = ResolveFeatureGroup(channel, attributeHandle);
        const interesting = ContainsAttribute(name, ["strobe", "shutter", "pulse", "random", "flash", "effect", "rate", "speed", "mode"]);

        Echo("[ABE] UI #" + String(i + 1) +
            " INDEX=" + String(index) +
            " ATTRIBUTE=" + name +
            " FEATUREGROUP=" + (featureGroup.length > 0 ? featureGroup : "<UNKNOWN>") +
            (interesting ? " **INTERESTING**" : ""));

        if (channelFunction === null || channelFunction === undefined) {
            Echo("[ABE]   CHANNEL FUNCTION=nil");
            continue;
        }

        const functionName = ReadObjectName(channelFunction);
        Echo("[ABE]   CHANNEL FUNCTION=" + (functionName.length > 0 ? functionName : "<NO NAME>"));

        const parent = ReadParentHandle(channelFunction);
        if (parent !== null && parent !== undefined) {
            const parentName = ReadObjectName(parent);
            const siblings = GetObjectChildren(parent);
            Echo("[ABE]   PARENT=" + (parentName.length > 0 ? parentName : "<NO NAME>") + " SIBLINGS=" + String(siblings.length));

            for (let s = 0; s < siblings.length; s++) {
                const sibling = siblings[s];
                const siblingName = ReadObjectName(sibling);
                const siblingInteresting = ContainsAttribute(siblingName, ["strobe", "shutter", "pulse", "random", "flash", "effect", "rate", "speed", "mode"]);
                if (!interesting && !siblingInteresting) continue;
                Echo("[ABE]     SIBLING #" + String(s + 1) + " NAME=" + (siblingName.length > 0 ? siblingName : "<NO NAME>"));
                const sets = GetObjectChildren(sibling);
                for (let c = 0; c < sets.length; c++) {
                    const setName = ReadObjectName(sets[c]);
                    Echo("[ABE]       CHANNELSET #" + String(c + 1) + " NAME=" + (setName.length > 0 ? setName : "<NO NAME>"));
                }
            }
        }

        const directSets = GetObjectChildren(channelFunction);
        if (directSets.length > 0) {
            Echo("[ABE]   DIRECT CHANNELSETS=" + String(directSets.length));
            for (let c = 0; c < directSets.length; c++) {
                const setName = ReadObjectName(directSets[c]);
                Echo("[ABE]     SET #" + String(c + 1) + " NAME=" + (setName.length > 0 ? setName : "<NO NAME>"));
            }
        }
    }

    Echo("[ABE] =======================================");
    Echo("[ABE] FULL GENERIC CHANNEL DEBUG COMPLETE");
    Echo("[ABE] =======================================");
}


function DebugHierarchyUIChannels(handle: any, label: string): void {
    let channels: any[] = [];
    try {
        const returned: any = GetUIChannels(handle, true);
        if (returned !== null && returned !== undefined) channels = returned as any[];
    } catch (err) {}
    Echo("[ABE] " + label + " UI CHANNELS=" + String(channels.length));

    for (let i = 0; i < channels.length; i++) {
        const channel = channels[i];
        const name = GetUIChannelAttributeName(channel);
        const index = GetUIChannelIndex(channel);
        if (name === null) continue;

        Echo("[ABE]   UI #" + String(i + 1) + " INDEX=" + String(index) + " ATTRIBUTE=" + name);
        if (index === null) continue;

        let attributeIndex: any = null;
        let channelFunction: any = null;
        try { attributeIndex = GetAttributeIndex(name); } catch (err) {}
        try { channelFunction = GetChannelFunction(index - 1, attributeIndex); } catch (err) {}

        if (channelFunction === null || channelFunction === undefined) {
            Echo("[ABE]     CHANNEL FUNCTION=nil");
            continue;
        }

        Echo("[ABE]     CHANNEL FUNCTION=" + ReadObjectName(channelFunction));
        const directSets = GetObjectChildren(channelFunction);
        for (let s = 0; s < directSets.length; s++) {
            Echo("[ABE]       SET #" + String(s + 1) + " NAME=" + ReadObjectName(directSets[s]));
        }
    }
}

function DebugFixtureHierarchyRecursive(handle: any, label: string, depth: number): void {
    if (handle === null || handle === undefined || depth > 3) return;

    let numberText = "";
    let name = ReadObjectName(handle);
    try {
        const no = handle.no;
        if (typeof no === "number") numberText = String(no);
    } catch (err) {}

    if (name.length === 0) name = "<NO NAME>";

    Echo("[ABE] " + label + " OBJECT=" + name + (numberText.length > 0 ? " NO=" + numberText : ""));
    DebugHierarchyUIChannels(handle, label);

    const children = GetObjectChildren(handle);
    Echo("[ABE] " + label + " CHILDREN=" + String(children.length));

    for (let i = 0; i < children.length; i++) {
        DebugFixtureHierarchyRecursive(children[i], label + "." + String(i + 1), depth + 1);
    }
}

export function DebugFixtureSubfixtureHierarchy(fixtureHandle: any, fixtureNumber: number): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] FIXTURE / SUBFIXTURE HIERARCHY DEBUG");
    Echo("[ABE] FIXTURE=" + String(fixtureNumber));
    Echo("[ABE] =======================================");

    if (fixtureHandle === null || fixtureHandle === undefined) {
        Echo("[ABE] FAILED TO RECEIVE PATCH FIXTURE HANDLE");
        return;
    }

    DebugFixtureHierarchyRecursive(fixtureHandle, "ROOT", 0);

    Echo("[ABE] =======================================");
    Echo("[ABE] FIXTURE / SUBFIXTURE HIERARCHY DEBUG COMPLETE");
    Echo("[ABE] =======================================");
}

export function DebugAdvancedChannelHierarchy(fixtureHandle: any, fixtureNumber: number): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] ADVANCED CHANNEL / ATTRIBUTE DEBUG");
    Echo("[ABE] FIXTURE=" + String(fixtureNumber));
    Echo("[ABE] =======================================");

    const channels = ReadUIChannels(fixtureHandle);
    Echo("[ABE] UI CHANNELS=" + String(channels.length));

    for (let i = 0; i < channels.length; i++) {
        const channel = channels[i];
        const name = GetUIChannelAttributeName(channel);
        const index = GetUIChannelIndex(channel);
        if (name === null || index === null) continue;

        let attributeHandle: any = null;
        let attributeIndex: any = null;
        let channelFunction: any = null;
        try { attributeHandle = GetAttributeByUIChannel(index - 1); } catch (err) { attributeHandle = null; }
        try { attributeIndex = GetAttributeIndex(name); } catch (err) { attributeIndex = null; }
        try { channelFunction = GetChannelFunction(index - 1, attributeIndex); } catch (err) { channelFunction = null; }

        const interesting = ContainsAttribute(name, ["strobe", "shutter", "pulse", "random", "flash", "effect", "rate", "speed", "mode", "fan"]);
        if (!interesting && name !== "Control1") continue;

        Echo("[ABE] >>> ATTRIBUTE=" + name + " INDEX=" + String(index) + " ATTRIBUTE_INDEX=" + String(attributeIndex));

        if (attributeHandle !== null && attributeHandle !== undefined) {
            const attributeChildren = GetObjectChildren(attributeHandle);
            Echo("[ABE] ATTRIBUTE CHILDREN=" + String(attributeChildren.length));
            for (let a = 0; a < attributeChildren.length; a++) {
                Echo("[ABE]   ATTRIBUTE CHILD #" + String(a + 1) + " NAME=" + ReadObjectName(attributeChildren[a]));
            }

            let feature: any = null;
            try { feature = attributeHandle.Feature; } catch (err) { feature = null; }
            if (feature === null || feature === undefined) {
                try { feature = attributeHandle.Get(attributeHandle, "Feature"); } catch (err) { feature = null; }
            }
            if (feature !== null && feature !== undefined) {
                Echo("[ABE] FEATURE=" + ReadObjectName(feature));
                const featureChildren = GetObjectChildren(feature);
                Echo("[ABE] FEATURE CHILDREN=" + String(featureChildren.length));
                for (let fc = 0; fc < featureChildren.length; fc++) {
                    Echo("[ABE]   FEATURE CHILD #" + String(fc + 1) + " NAME=" + ReadObjectName(featureChildren[fc]));
                }
            }
        }

        if (channelFunction === null || channelFunction === undefined) {
            Echo("[ABE] CHANNEL FUNCTION=nil");
            continue;
        }

        Echo("[ABE] CHANNEL FUNCTION=" + ReadObjectName(channelFunction));
        const parent = ReadParentHandle(channelFunction);
        if (parent !== null && parent !== undefined) {
            const siblings = GetObjectChildren(parent);
            Echo("[ABE] PARENT=" + ReadObjectName(parent) + " SIBLINGS=" + String(siblings.length));
            for (let s = 0; s < siblings.length; s++) {
                const sibling = siblings[s];
                const siblingName = ReadObjectName(sibling);
                Echo("[ABE]   SIBLING #" + String(s + 1) + " NAME=" + siblingName);
                const sets = GetObjectChildren(sibling);
                for (let cs = 0; cs < sets.length; cs++) {
                    Echo("[ABE]     SET #" + String(cs + 1) + " NAME=" + ReadObjectName(sets[cs]));
                }
            }
        }
        const directSets = GetObjectChildren(channelFunction);
        Echo("[ABE] DIRECT CHANNELSETS=" + String(directSets.length));
        for (let ds = 0; ds < directSets.length; ds++) Echo("[ABE]   SET #" + String(ds + 1) + " NAME=" + ReadObjectName(directSets[ds]));
    }

    Echo("[ABE] =======================================");
    Echo("[ABE] ADVANCED CHANNEL DEBUG COMPLETE");
    Echo("[ABE] =======================================");
}
