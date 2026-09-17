import { ABEFixture, ABEStrobeMode } from "../Fixtures/Types";
import { GetPatchContext, FindGroupingFixture, GetObjectChildren, GetPatchedFixtureNumber } from "../Fixtures/Patch";
import { GetZoneGroupNumber, GROUP_ROLE_MASTER } from "../Groups/Numbers";

export type ABEStrobeEffect = "OFF" | "STROBE" | "RANDOM";

export interface ABEStrobeChannelSet {
    index: number;
    name: string;
}

export interface ABEStrobePlanStep {
    key: string;
    name: string;
    effect: ABEStrobeEffect;
    mode: ABEStrobeMode;
    attribute: string | null;
    channelSetName: string | null;
    selectionCommand: string;
    valueCommand: string;
    fallback: boolean;
}

function Normalize(value: string): string {
    return value.trim().toLowerCase();
}

function ReadString(handle: any, property: string): string {
    try {
        const value = handle.Get(handle, property);
        if (value !== null && value !== undefined) return String(value);
    } catch (err) {}
    return "";
}

function ReadChannelSetName(handle: any, index: number): string {
    const name = ReadString(handle, "NAME");
    if (name.length > 0) return name;
    return "#" + String(index);
}

function GetAttributeChannelSets(fixtureHandle: any, attributeName: string): ABEStrobeChannelSet[] {
    const channels: any = GetUIChannels(fixtureHandle, true);
    if (channels === null || channels === undefined) return [];

    let uiChannelIndex: number | null = null;
    for (const key in channels) {
        const channel = channels[key];
        if (channel === null || channel === undefined) continue;
        const subAttribute = channel.SUBATTRIBUTE;
        if (typeof subAttribute === "string" && subAttribute.trim() === attributeName.trim()) {
            const rawIndex = channel.INDEX;
            if (typeof rawIndex === "number") {
                uiChannelIndex = rawIndex - 1;
                break;
            }
        }
    }
    if (uiChannelIndex === null) return [];

    let attributeIndex: any = null;
    try { attributeIndex = GetAttributeIndex(attributeName); } catch (err) { attributeIndex = null; }
    if (attributeIndex === null || attributeIndex === undefined) return [];

    let channelFunction: any = null;
    try { channelFunction = GetChannelFunction(uiChannelIndex, attributeIndex); } catch (err) { channelFunction = null; }
    if (channelFunction === null || channelFunction === undefined) return [];

    let children: any[] = [];
    try { children = GetObjectChildren(channelFunction); } catch (err) { children = []; }

    const result: ABEStrobeChannelSet[] = [];
    for (let i = 0; i < children.length; i++) {
        const child = children[i];
        if (child === null || child === undefined) continue;
        const name = ReadChannelSetName(child, i + 1);
        if (Normalize(name) === "no feature") continue;
        result.push({ index: i + 1, name });
    }
    return result;
}

function FindFixtureHandle(fixture: ABEFixture): any | null {
    const context = GetPatchContext();
    if (context === null) return null;
    const grouping = FindGroupingFixture(context.fixtures, fixture.zone.start);
    if (grouping === null) return null;
    const children = GetObjectChildren(grouping);
    for (let i = 0; i < children.length; i++) {
        const child = children[i];
        if (child !== null && child !== undefined && GetPatchedFixtureNumber(child) === fixture.number) return child;
    }
    return null;
}

function FindNamedChannelSet(channelSets: ABEStrobeChannelSet[], tokens: string[]): ABEStrobeChannelSet | null {
    for (let i = 0; i < channelSets.length; i++) {
        const normalized = Normalize(channelSets[i].name);
        for (let t = 0; t < tokens.length; t++) {
            if (normalized.indexOf(tokens[t]) >= 0) return channelSets[i];
        }
    }
    return null;
}

function FindMaxStrobe(channelSets: ABEStrobeChannelSet[]): ABEStrobeChannelSet | null {
    const max = FindNamedChannelSet(channelSets, ["max strobe", "strobe max", "maximum strobe", "max"]);
    if (max !== null) return max;
    return FindNamedChannelSet(channelSets, ["strobe"]);
}

function FindRandomStrobe(channelSets: ABEStrobeChannelSet[]): ABEStrobeChannelSet | null {
    return FindNamedChannelSet(channelSets, ["random"]);
}

function FindStrobeOff(channelSets: ABEStrobeChannelSet[]): ABEStrobeChannelSet | null {
    return FindNamedChannelSet(channelSets, ["off", "open", "no strobe"]);
}

function BuildNativeStep(
    fixture: ABEFixture,
    effect: ABEStrobeEffect,
    channelSet: ABEStrobeChannelSet | null,
): ABEStrobePlanStep {
    const attribute = fixture.capabilities.strobeAttribute;
    const group = GetZoneGroupNumber(fixture.zone, GROUP_ROLE_MASTER);
    const valueCommand = channelSet !== null && attribute !== null
        ? "Attribute \"" + attribute + "\" At ChannelSet \"" + channelSet.name + "\""
        : "";
    const mode: ABEStrobeMode = fixture.capabilities.strobeMode;
    return {
        key: "STROBE_" + effect,
        name: "STROBE " + effect,
        effect,
        mode,
        attribute,
        channelSetName: channelSet !== null ? channelSet.name : null,
        selectionCommand: "ClearAll; Group " + String(group),
        valueCommand,
        fallback: false,
    };
}

function BuildFallbackStep(
    fixture: ABEFixture,
    effect: ABEStrobeEffect,
): ABEStrobePlanStep {
    const group = GetZoneGroupNumber(fixture.zone, GROUP_ROLE_MASTER);
    const attribute = fixture.capabilities.strobeMode === "SHUTTER"
        ? fixture.capabilities.shutterAttribute
        : "Dimmer";
    return {
        key: "STROBE_" + effect,
        name: "STROBE " + effect,
        effect,
        mode: fixture.capabilities.strobeMode,
        attribute,
        channelSetName: null,
        selectionCommand: "ClearAll; Group " + String(group),
        valueCommand: "",
        fallback: true,
    };
}

export function BuildStrobePlan(fixture: ABEFixture): ABEStrobePlanStep[] {
    const result: ABEStrobePlanStep[] = [];
    const handle = FindFixtureHandle(fixture);
    if (handle === null) return result;

    const mode = fixture.capabilities.strobeMode;
    if (mode === "NATIVE" && fixture.capabilities.strobeAttribute !== null) {
        const channelSets = GetAttributeChannelSets(handle, fixture.capabilities.strobeAttribute);
        const off = FindStrobeOff(channelSets);
        const strobe = FindMaxStrobe(channelSets);
        const random = FindRandomStrobe(channelSets);

        result.push(BuildNativeStep(fixture, "OFF", off));
        result.push(BuildNativeStep(fixture, "STROBE", strobe));
        if (random !== null) result.push(BuildNativeStep(fixture, "RANDOM", random));
        else result.push(BuildFallbackStep(fixture, "RANDOM"));
        return result;
    }

    if (mode === "SHUTTER" || mode === "DIMMER") {
        result.push(BuildFallbackStep(fixture, "OFF"));
        result.push(BuildFallbackStep(fixture, "STROBE"));
        result.push(BuildFallbackStep(fixture, "RANDOM"));
    }

    return result;
}

export function ReportStrobePlan(fixture: ABEFixture): void {
    const steps = BuildStrobePlan(fixture);
    Echo("[ABE] STROBE PLAN -> " + fixture.name + " (" + String(fixture.number) + ")");
    Echo("[ABE]   MODE=" + fixture.capabilities.strobeMode);
    Echo("[ABE]   STROBE ATTRIBUTE=" + String(fixture.capabilities.strobeAttribute));
    Echo("[ABE]   SHUTTER ATTRIBUTE=" + String(fixture.capabilities.shutterAttribute));
    for (let i = 0; i < steps.length; i++) {
        const step = steps[i];
        Echo("[ABE]   " + step.name + " -> mode=" + step.mode + " fallback=" + String(step.fallback));
        Echo("[ABE]     ATTRIBUTE=" + String(step.attribute) + " CHANNELSET=" + String(step.channelSetName));
        if (step.valueCommand.length > 0) Echo("[ABE]     VALUE=" + step.valueCommand);
        else Echo("[ABE]     VALUE=<PHASER FALLBACK TO IMPLEMENT>");
    }
}
