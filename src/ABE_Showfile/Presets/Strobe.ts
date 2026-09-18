import { ABEFixture, ABEStrobeMode, ABEChannelSet } from "../Fixtures/Types";
import { GetPatchContext, FindGroupingFixture, GetObjectChildren, GetPatchedFixtureNumber } from "../Fixtures/Patch";
import { GetZoneGroupNumber, GROUP_ROLE_MASTER } from "../Groups/Numbers";

export type ABEStrobeEffect = "OFF" | "STROBE" | "RANDOM";
export interface ABEStrobeChannelSet { index: number; name: string; }
export interface ABEStrobePhaserPlan { attribute: string; offChannelSet: string | null; activeChannelSet: string | null; stepCount: number; rate: string; random: boolean; implementation: string; }
export interface ABEStrobePlanStep { key: string; name: string; effect: ABEStrobeEffect; mode: ABEStrobeMode; attribute: string | null; channelSetName: string | null; selectionCommand: string; valueCommand: string; fallback: boolean; phaser: ABEStrobePhaserPlan | null; }

function Normalize(value: string): string { return value.trim().toLowerCase(); }
function FindAttribute(fixture: ABEFixture, attributeName: string): ABEChannelSet[] {
    for (let i = 0; i < fixture.attributes.length; i++) if (Normalize(fixture.attributes[i].name) === Normalize(attributeName)) return fixture.attributes[i].channelSets;
    return [];
}
function FindNamedChannelSet(channelSets: ABEChannelSet[], tokens: string[]): ABEStrobeChannelSet | null {
    for (let i = 0; i < channelSets.length; i++) { const normalized = Normalize(channelSets[i].name); for (let t = 0; t < tokens.length; t++) if (normalized.indexOf(tokens[t]) >= 0) return channelSets[i]; }
    return null;
}
function FindMaxStrobe(channelSets: ABEChannelSet[]): ABEStrobeChannelSet | null { const max = FindNamedChannelSet(channelSets, ["max strobe", "strobe max", "maximum strobe", "max"]); if (max !== null) return max; return FindNamedChannelSet(channelSets, ["strobe"]); }
function FindRandomStrobe(channelSets: ABEChannelSet[]): ABEStrobeChannelSet | null { const max = FindNamedChannelSet(channelSets, ["max rnd", "rnd max", "maximum rnd"]); if (max !== null) return max; const mid = FindNamedChannelSet(channelSets, ["rnd 50%", "random 50%", "50%"]); if (mid !== null) return mid; return FindNamedChannelSet(channelSets, ["random", "rnd"]); }
function FindStrobeOff(channelSets: ABEChannelSet[]): ABEStrobeChannelSet | null { return FindNamedChannelSet(channelSets, ["off", "open", "no strobe"]); }
function FindShutterOpen(channelSets: ABEChannelSet[]): ABEStrobeChannelSet | null { return FindNamedChannelSet(channelSets, ["open"]); }
function FindShutterClosed(channelSets: ABEChannelSet[]): ABEStrobeChannelSet | null { return FindNamedChannelSet(channelSets, ["closed", "close"]); }

function FindFixtureHandle(fixture: ABEFixture): any | null {
    const context = GetPatchContext(); if (context === null) return null;
    const grouping = FindGroupingFixture(context.fixtures, fixture.zone.start); if (grouping === null) return null;
    const children = GetObjectChildren(grouping);
    for (let i = 0; i < children.length; i++) { const child = children[i]; if (child !== null && child !== undefined && GetPatchedFixtureNumber(child) === fixture.number) return child; }
    return null;
}

function DebugShutterResolution(fixture: ABEFixture): void {
    Echo("[ABE] ========================================"); Echo("[ABE] DEBUG SHUTTER1 RESOLUTION"); Echo("[ABE] FIXTURE " + String(fixture.number) + " " + fixture.name); Echo("[ABE] ========================================");
    let matchCount = 0;
    for (let i = 0; i < fixture.attributes.length; i++) {
        const discovered = fixture.attributes[i]; if (Normalize(discovered.name) !== "shutter1") continue; matchCount++;
        Echo("[ABE] MATCH #" + String(matchCount)); Echo("[ABE]   DISCOVERED NAME=" + discovered.name); Echo("[ABE]   UI CHANNEL INDEX RAW=" + String(discovered.uiChannelIndex)); Echo("[ABE]   CHANNEL SETS FROM DISCOVERY=" + String(discovered.channelSets.length));
        for (let c = 0; c < discovered.channelSets.length; c++) Echo("[ABE]     DISCOVERY SET #" + String(c + 1) + " INDEX=" + String(discovered.channelSets[c].index) + " NAME=" + discovered.channelSets[c].name);
    }
    if (matchCount === 0) Echo("[ABE] NO DISCOVERED Shutter1 ATTRIBUTE");
    const resolved = FindAttribute(fixture, "Shutter1"); Echo("[ABE] RESOLVED CHANNELSETS=" + String(resolved.length));
    for (let r = 0; r < resolved.length; r++) Echo("[ABE]   RESOLVED #" + String(r + 1) + " INDEX=" + String(resolved[r].index) + " NAME=" + resolved[r].name);
    Echo("[ABE] ========================================");
}

function BuildNativeStep(fixture: ABEFixture, effect: ABEStrobeEffect, attribute: string | null, channelSet: ABEStrobeChannelSet | null): ABEStrobePlanStep {
    const group = GetZoneGroupNumber(fixture.zone, GROUP_ROLE_MASTER);
    const valueCommand = channelSet !== null && attribute !== null ? "Attribute \"" + attribute + "\" At ChannelSet \"" + channelSet.name + "\"" : "";
    return { key: "STROBE_" + effect, name: "STROBE " + effect, effect, mode: fixture.capabilities.strobeMode, attribute, channelSetName: channelSet !== null ? channelSet.name : null, selectionCommand: "ClearAll; Group " + String(group), valueCommand, fallback: false, phaser: null };
}

function BuildFallbackStep(fixture: ABEFixture, effect: ABEStrobeEffect): ABEStrobePlanStep {
    const group = GetZoneGroupNumber(fixture.zone, GROUP_ROLE_MASTER); const mode = fixture.capabilities.strobeMode; const attribute = mode === "SHUTTER" ? fixture.capabilities.shutterAttribute : "Dimmer";
    if (mode === "SHUTTER" && attribute !== null) {
        const channelSets = FindAttribute(fixture, attribute); const open = FindShutterOpen(channelSets); const closed = FindShutterClosed(channelSets);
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
    const result: ABEStrobePlanStep[] = []; if (FindFixtureHandle(fixture) === null) return result;
    const mode = fixture.capabilities.strobeMode;
    if (mode === "NATIVE" && fixture.capabilities.nativeStrobe !== null) {
        const native = fixture.capabilities.nativeStrobe;
        let strobe: ABEStrobeChannelSet | null = null;
        let strobe: ABEStrobeChannelSet | null = null;
        let strobeAttribute: string | null = null;
        let random: ABEStrobeChannelSet | null = null;
        let randomAttribute: string | null = null;
        for (let i = 0; i < native.functions.length; i++) {
            const fn = native.functions[i];
            if (fn.type === "STROBE" && strobe === null) {
                strobe = FindMaxStrobe(fn.channelSets);
                if (strobe !== null) strobeAttribute = fn.attribute;
            }
            if (fn.type === "RANDOM" && random === null) {
                random = FindRandomStrobe(fn.channelSets);
                if (random !== null) randomAttribute = fn.attribute;
            }
        }

        const shutterSets = fixture.capabilities.shutterAttribute !== null
            ? FindAttribute(fixture, fixture.capabilities.shutterAttribute)
            : [];
        const off = FindShutterOpen(shutterSets);

        result.push(BuildNativeStep(fixture, "OFF", fixture.capabilities.shutterAttribute, off));
        result.push(BuildNativeStep(fixture, "STROBE", strobeAttribute, strobe));
        result.push(random !== null
            ? BuildNativeStep(fixture, "RANDOM", randomAttribute, random)
            : BuildFallbackStep(fixture, "RANDOM"));
        return result;
    }
    if (mode === "SHUTTER" || mode === "DIMMER") { result.push(BuildFallbackStep(fixture, "OFF")); result.push(BuildFallbackStep(fixture, "STROBE")); result.push(BuildFallbackStep(fixture, "RANDOM")); }
    return result;
}

export function ReportStrobePlan(fixture: ABEFixture): void {
    if (FindFixtureHandle(fixture) !== null && fixture.capabilities.shutterAttribute !== null) DebugShutterResolution(fixture);
    const steps = BuildStrobePlan(fixture); Echo("[ABE] STROBE PLAN -> " + fixture.name + " (" + String(fixture.number) + ")"); Echo("[ABE]   MODE=" + fixture.capabilities.strobeMode); Echo("[ABE]   STROBE ATTRIBUTE=" + String(fixture.capabilities.strobeAttribute)); Echo("[ABE]   SHUTTER ATTRIBUTE=" + String(fixture.capabilities.shutterAttribute));
    for (let i = 0; i < steps.length; i++) { const step = steps[i]; Echo("[ABE]   " + step.name + " -> mode=" + step.mode + " fallback=" + String(step.fallback)); Echo("[ABE]     ATTRIBUTE=" + String(step.attribute) + " CHANNELSET=" + String(step.channelSetName)); if (step.valueCommand.length > 0) Echo("[ABE]     VALUE=" + step.valueCommand); else if (step.phaser !== null) { Echo("[ABE]     PHASER ATTRIBUTE=" + step.phaser.attribute); Echo("[ABE]     PHASER STEP 1=" + String(step.phaser.offChannelSet)); Echo("[ABE]     PHASER STEP 2=" + String(step.phaser.activeChannelSet)); Echo("[ABE]     PHASER STEPS=" + String(step.phaser.stepCount)); Echo("[ABE]     PHASER RATE=" + step.phaser.rate); Echo("[ABE]     PHASER RANDOM=" + String(step.phaser.random)); Echo("[ABE]     IMPLEMENTATION=" + step.phaser.implementation); } else Echo("[ABE]     VALUE=<NO IMPLEMENTATION>"); }
}
