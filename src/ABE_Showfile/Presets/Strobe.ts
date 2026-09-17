import { ABEFixture, ABEStrobeMode } from "../Fixtures/Types";
import { GetPatchContext, FindGroupingFixture, GetObjectChildren, GetPatchedFixtureNumber } from "../Fixtures/Patch";
import { GetZoneGroupNumber, GROUP_ROLE_MASTER } from "../Groups/Numbers";

export type ABEStrobeEffect = "OFF" | "STROBE" | "RANDOM";
export interface ABEStrobeChannelSet { index: number; name: string; }
export interface ABEStrobePhaserPlan { attribute: string; offChannelSet: string | null; activeChannelSet: string | null; stepCount: number; rate: string; random: boolean; implementation: string; }
export interface ABEStrobePlanStep { key: string; name: string; effect: ABEStrobeEffect; mode: ABEStrobeMode; attribute: string | null; channelSetName: string | null; selectionCommand: string; valueCommand: string; fallback: boolean; phaser: ABEStrobePhaserPlan | null; }

function Normalize(value: string): string { return value.trim().toLowerCase(); }
function ReadString(handle: any, property: string): string { try { const value = handle.Get(handle, property); if (value !== null && value !== undefined) return String(value); } catch (err) {} return ""; }
function ReadChannelSetName(handle: any, index: number): string { const name = ReadString(handle, "NAME"); if (name.length > 0) return name; return "#" + String(index); }

function GetMainAttributeName(uiChannelIndex: number): string {
    try {
        const attribute = GetAttributeByUIChannel(uiChannelIndex);
        if (attribute !== null && attribute !== undefined) {
            try { const name = attribute.name; if (typeof name === "string" && name.trim().length > 0) return name.trim(); } catch (err) {}
            const name = ReadString(attribute, "NAME"); if (name.length > 0) return name;
        }
    } catch (err) {}
    return "";
}

function AddUniqueChannelSets(target: ABEStrobeChannelSet[], source: ABEStrobeChannelSet[]): void {
    for (let i = 0; i < source.length; i++) {
        const candidate = source[i]; let exists = false;
        for (let j = 0; j < target.length; j++) if (Normalize(target[j].name) === Normalize(candidate.name)) { exists = true; break; }
        if (!exists) target.push(candidate);
    }
}

function GetAttributeChannelSetsForUIChannel(uiChannelIndex: number): ABEStrobeChannelSet[] {
    const mainAttributeName = GetMainAttributeName(uiChannelIndex);
    if (mainAttributeName.length === 0) return [];
    let attributeIndex: any = null;
    try { attributeIndex = GetAttributeIndex(mainAttributeName); } catch (err) { attributeIndex = null; }
    if (attributeIndex === null || attributeIndex === undefined) return [];
    let channelFunction: any = null;
    try { channelFunction = GetChannelFunction(uiChannelIndex, attributeIndex); } catch (err) { channelFunction = null; }
    if (channelFunction === null || channelFunction === undefined) return [];
    let children: any[] = [];
    try { children = GetObjectChildren(channelFunction); } catch (err) { children = []; }
    const result: ABEStrobeChannelSet[] = [];
    for (let i = 0; i < children.length; i++) {
        const child = children[i]; if (child === null || child === undefined) continue;
        const name = ReadChannelSetName(child, i + 1); if (Normalize(name) === "no feature") continue;
        result.push({ index: i + 1, name });
    }
    return result;
}

function GetAttributeChannelSets(fixture: ABEFixture, attributeName: string, fixtureHandle: any): ABEStrobeChannelSet[] {
    const result: ABEStrobeChannelSet[] = [];

    for (let i = 0; i < fixture.attributes.length; i++) {
        const discovered = fixture.attributes[i];
        if (discovered.name.trim() !== attributeName.trim() || discovered.uiChannelIndex === null) continue;
        AddUniqueChannelSets(result, GetAttributeChannelSetsForUIChannel(discovered.uiChannelIndex - 1));
    }
    if (result.length > 0) return result;

    const channels: any = GetUIChannels(fixtureHandle, true);
    if (channels === null || channels === undefined) return result;
    for (const key in channels) {
        const channel = channels[key]; if (channel === null || channel === undefined) continue;
        const subAttribute = channel.SUBATTRIBUTE;
        if (typeof subAttribute !== "string" || subAttribute.trim() !== attributeName.trim()) continue;
        const rawIndex = channel.INDEX; if (typeof rawIndex !== "number") continue;
        AddUniqueChannelSets(result, GetAttributeChannelSetsForUIChannel(rawIndex - 1));
    }
    return result;
}

function FindFixtureHandle(fixture: ABEFixture): any | null {
    const context = GetPatchContext(); if (context === null) return null;
    const grouping = FindGroupingFixture(context.fixtures, fixture.zone.start); if (grouping === null) return null;
    const children = GetObjectChildren(grouping);
    for (let i = 0; i < children.length; i++) { const child = children[i]; if (child !== null && child !== undefined && GetPatchedFixtureNumber(child) === fixture.number) return child; }
    return null;
}

function DebugShutterResolution(fixture: ABEFixture, fixtureHandle: any): void {
    Echo("[ABE] ========================================");
    Echo("[ABE] DEBUG SHUTTER1 RESOLUTION");
    Echo("[ABE] FIXTURE " + String(fixture.number) + " " + fixture.name);
    Echo("[ABE] ========================================");

    let matchCount = 0;
    for (let i = 0; i < fixture.attributes.length; i++) {
        const discovered = fixture.attributes[i];
        if (discovered.name.trim() !== "Shutter1") continue;
        matchCount++;
        Echo("[ABE] MATCH #" + String(matchCount));
        Echo("[ABE]   DISCOVERED NAME=" + discovered.name);
        Echo("[ABE]   UI CHANNEL INDEX RAW=" + String(discovered.uiChannelIndex));
        if (discovered.uiChannelIndex === null) continue;
        const uiIndex = discovered.uiChannelIndex - 1;
        Echo("[ABE]   UI CHANNEL INDEX USED=" + String(uiIndex));
        Echo("[ABE]   MAIN ATTRIBUTE=" + GetMainAttributeName(uiIndex));
        let attributeIndex: any = null;
        try { attributeIndex = GetAttributeIndex(GetMainAttributeName(uiIndex)); } catch (err) { attributeIndex = null; }
        Echo("[ABE]   ATTRIBUTE INDEX=" + String(attributeIndex));

        let channelFunction: any = null;
        try { channelFunction = GetChannelFunction(uiIndex, attributeIndex); } catch (err) { channelFunction = null; }
        Echo("[ABE]   CHANNEL FUNCTION=" + (channelFunction === null || channelFunction === undefined ? "<nil>" : "<object>"));

        let children: any[] = [];
        if (channelFunction !== null && channelFunction !== undefined) {
            try { children = GetObjectChildren(channelFunction); } catch (err) { children = []; }
        }
        Echo("[ABE]   CHANNEL FUNCTION CHILDREN=" + String(children.length));
        for (let c = 0; c < children.length; c++) {
            const child = children[c];
            if (child === null || child === undefined) {
                Echo("[ABE]     CHILD #" + String(c + 1) + "=<nil>");
                continue;
            }
            Echo("[ABE]     CHILD #" + String(c + 1) + " NAME=" + ReadChannelSetName(child, c + 1));
            Echo("[ABE]     CHILD #" + String(c + 1) + " NAME_RAW=" + ReadString(child, "NAME"));
        }
    }

    if (matchCount === 0) Echo("[ABE] NO DISCOVERED Shutter1 ATTRIBUTE");

    const resolved = GetAttributeChannelSets(fixture, "Shutter1", fixtureHandle);
    Echo("[ABE] RESOLVED CHANNELSETS=" + String(resolved.length));
    for (let r = 0; r < resolved.length; r++) Echo("[ABE]   RESOLVED #" + String(r + 1) + " INDEX=" + String(resolved[r].index) + " NAME=" + resolved[r].name);
    Echo("[ABE] ========================================");
}

function FindNamedChannelSet(channelSets: ABEStrobeChannelSet[], tokens: string[]): ABEStrobeChannelSet | null {
    for (let i = 0; i < channelSets.length; i++) { const normalized = Normalize(channelSets[i].name); for (let t = 0; t < tokens.length; t++) if (normalized.indexOf(tokens[t]) >= 0) return channelSets[i]; }
    return null;
}
function FindMaxStrobe(channelSets: ABEStrobeChannelSet[]): ABEStrobeChannelSet | null { const max = FindNamedChannelSet(channelSets, ["max strobe", "strobe max", "maximum strobe", "max"]); if (max !== null) return max; return FindNamedChannelSet(channelSets, ["strobe"]); }
function FindRandomStrobe(channelSets: ABEStrobeChannelSet[]): ABEStrobeChannelSet | null { return FindNamedChannelSet(channelSets, ["random"]); }
function FindStrobeOff(channelSets: ABEStrobeChannelSet[]): ABEStrobeChannelSet | null { return FindNamedChannelSet(channelSets, ["off", "open", "no strobe"]); }
function FindShutterOpen(channelSets: ABEStrobeChannelSet[]): ABEStrobeChannelSet | null { return FindNamedChannelSet(channelSets, ["open"]); }
function FindShutterClosed(channelSets: ABEStrobeChannelSet[]): ABEStrobeChannelSet | null { return FindNamedChannelSet(channelSets, ["closed", "close"]); }

function BuildNativeStep(fixture: ABEFixture, effect: ABEStrobeEffect, channelSet: ABEStrobeChannelSet | null): ABEStrobePlanStep {
    const attribute = fixture.capabilities.strobeAttribute; const group = GetZoneGroupNumber(fixture.zone, GROUP_ROLE_MASTER);
    const valueCommand = channelSet !== null && attribute !== null ? "Attribute \"" + attribute + "\" At ChannelSet \"" + channelSet.name + "\"" : "";
    const mode: ABEStrobeMode = fixture.capabilities.strobeMode;
    return { key: "STROBE_" + effect, name: "STROBE " + effect, effect, mode, attribute, channelSetName: channelSet !== null ? channelSet.name : null, selectionCommand: "ClearAll; Group " + String(group), valueCommand, fallback: false, phaser: null };
}

function BuildFallbackStep(fixture: ABEFixture, effect: ABEStrobeEffect, handle: any): ABEStrobePlanStep {
    const group = GetZoneGroupNumber(fixture.zone, GROUP_ROLE_MASTER); const mode = fixture.capabilities.strobeMode;
    const attribute = mode === "SHUTTER" ? fixture.capabilities.shutterAttribute : "Dimmer";
    if (mode === "SHUTTER" && attribute !== null) {
        const channelSets = GetAttributeChannelSets(fixture, attribute, handle); const open = FindShutterOpen(channelSets); const closed = FindShutterClosed(channelSets);
        if (effect === "OFF") return { key: "STROBE_OFF", name: "STROBE OFF", effect, mode, attribute, channelSetName: open !== null ? open.name : null, selectionCommand: "ClearAll; Group " + String(group), valueCommand: open !== null ? "Attribute \"" + attribute + "\" At ChannelSet \"" + open.name + "\"" : "", fallback: true, phaser: null };
        const random = effect === "RANDOM";
        return { key: "STROBE_" + effect, name: "STROBE " + effect, effect, mode, attribute, channelSetName: null, selectionCommand: "ClearAll; Group " + String(group), valueCommand: "", fallback: true, phaser: { attribute, offChannelSet: open !== null ? open.name : null, activeChannelSet: closed !== null ? closed.name : null, stepCount: 2, rate: "TO BE CALIBRATED", random, implementation: random ? "PHASER OPEN/CLOSED + PER-FIXTURE RANDOMIZATION" : "PHASER OPEN/CLOSED" } };
    }
    if (mode === "DIMMER") {
        if (effect === "OFF") return { key: "STROBE_OFF", name: "STROBE OFF", effect, mode, attribute, channelSetName: null, selectionCommand: "ClearAll; Group " + String(group), valueCommand: "Attribute \"Dimmer\" At 100", fallback: true, phaser: null };
        const random = effect === "RANDOM";
        return { key: "STROBE_" + effect, name: "STROBE " + effect, effect, mode, attribute, channelSetName: null, selectionCommand: "ClearAll; Group " + String(group), valueCommand: "", fallback: true, phaser: { attribute: "Dimmer", offChannelSet: "100", activeChannelSet: "0", stepCount: 2, rate: "TO BE CALIBRATED", random, implementation: random ? "PHASER DIMMER 100/0 + PER-FIXTURE RANDOMIZATION" : "PHASER DIMMER 100/0" } };
    }
    return { key: "STROBE_" + effect, name: "STROBE " + effect, effect, mode, attribute, channelSetName: null, selectionCommand: "ClearAll; Group " + String(group), valueCommand: "", fallback: true, phaser: null };
}

export function BuildStrobePlan(fixture: ABEFixture): ABEStrobePlanStep[] {
    const result: ABEStrobePlanStep[] = []; const handle = FindFixtureHandle(fixture); if (handle === null) return result;
    const mode = fixture.capabilities.strobeMode;
    if (mode === "NATIVE" && fixture.capabilities.strobeAttribute !== null) {
        const channelSets = GetAttributeChannelSets(fixture, fixture.capabilities.strobeAttribute, handle); const off = FindStrobeOff(channelSets); const strobe = FindMaxStrobe(channelSets); const random = FindRandomStrobe(channelSets);
        result.push(BuildNativeStep(fixture, "OFF", off)); result.push(BuildNativeStep(fixture, "STROBE", strobe)); result.push(random !== null ? BuildNativeStep(fixture, "RANDOM", random) : BuildFallbackStep(fixture, "RANDOM", handle)); return result;
    }
    if (mode === "SHUTTER" || mode === "DIMMER") { result.push(BuildFallbackStep(fixture, "OFF", handle)); result.push(BuildFallbackStep(fixture, "STROBE", handle)); result.push(BuildFallbackStep(fixture, "RANDOM", handle)); }
    return result;
}

export function ReportStrobePlan(fixture: ABEFixture): void {
    const handle = FindFixtureHandle(fixture);
    if (handle !== null && fixture.capabilities.shutterAttribute !== null) DebugShutterResolution(fixture, handle);
    const steps = BuildStrobePlan(fixture); Echo("[ABE] STROBE PLAN -> " + fixture.name + " (" + String(fixture.number) + ")"); Echo("[ABE]   MODE=" + fixture.capabilities.strobeMode); Echo("[ABE]   STROBE ATTRIBUTE=" + String(fixture.capabilities.strobeAttribute)); Echo("[ABE]   SHUTTER ATTRIBUTE=" + String(fixture.capabilities.shutterAttribute));
    for (let i = 0; i < steps.length; i++) { const step = steps[i]; Echo("[ABE]   " + step.name + " -> mode=" + step.mode + " fallback=" + String(step.fallback)); Echo("[ABE]     ATTRIBUTE=" + String(step.attribute) + " CHANNELSET=" + String(step.channelSetName)); if (step.valueCommand.length > 0) Echo("[ABE]     VALUE=" + step.valueCommand); else if (step.phaser !== null) { Echo("[ABE]     PHASER ATTRIBUTE=" + step.phaser.attribute); Echo("[ABE]     PHASER STEP 1=" + String(step.phaser.offChannelSet)); Echo("[ABE]     PHASER STEP 2=" + String(step.phaser.activeChannelSet)); Echo("[ABE]     PHASER STEPS=" + String(step.phaser.stepCount)); Echo("[ABE]     PHASER RATE=" + step.phaser.rate); Echo("[ABE]     PHASER RANDOM=" + String(step.phaser.random)); Echo("[ABE]     IMPLEMENTATION=" + step.phaser.implementation); } else Echo("[ABE]     VALUE=<NO IMPLEMENTATION>"); }
}
