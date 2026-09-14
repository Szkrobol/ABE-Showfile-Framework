import { ABEFixture } from "../Fixtures/Types";
import {
    GetPatchContext,
    GetPatchFixtures,
    FindGroupingFixture,
    GetObjectChildren,
    GetPatchedFixtureNumber,
    GetPatchedFixtureName,
} from "../Fixtures/Patch";
import { GetGoboPresetStart } from "./Numbers";

export interface ABEGoboBuildStep {
    fixtureNumber: number;
    fixtureName: string;
    presetNumber: number;
    attribute: string;
    wheelSlotIndex: number;
    name: string;
    valuePercent: number;
    command: string;
    labelCommand: string;
}

export interface ABEGoboChannelSetEntry {
    attribute: string;
    channelSetIndex: number;
    wheelSlotIndex: number;
    dmxFrom: string;
    dmxTo: string;
    physicalFrom: string;
    physicalTo: string;
    name: string;
    address: string;
}

export interface ABEGoboLogicalEntry {
    attribute: string;
    wheelSlotIndex: number;
    name: string;
    channelSets: ABEGoboChannelSetEntry[];
    valuePercent: number;
}

export interface ABEGoboRotationEntry {
    attribute: string;
    channelSetIndex: number;
    name: string;
    dmxFrom: string;
    dmxTo: string;
    physicalFrom: string;
    physicalTo: string;
    address: string;
}

export interface ABEGoboChannelSetPlan {
    fixtureNumber: number;
    fixtureName: string;
    presetStart: number;
    entries: ABEGoboChannelSetEntry[];
    logicalGobos: ABEGoboLogicalEntry[];
    rotations: ABEGoboRotationEntry[];
}

function GetStringProperty(handle: any, property: string): string {
    try {
        const value = handle.Get(handle, property);
        if (value !== null && value !== undefined) return String(value);
    }
    catch (err) {
        // Read-only probe.
    }
    return "";
}

function GetNamedAddress(handle: any): string {
    try {
        const address = handle.ToAddr(handle, true);
        if (address !== null && address !== undefined) return String(address);
    }
    catch (err) {
        // Address is optional.
    }
    return "";
}

function GetChannelSetName(handle: any, fallbackIndex: number): string {
    const name = GetStringProperty(handle, "NAME");
    if (name.length > 0) return name;

    const address = GetNamedAddress(handle);
    if (address.length > 0) {
        let slash = -1;
        for (let i = 0; i < address.length; i++) {
            if (address.substring(i, i + 1) === "/") slash = i;
        }
        if (slash >= 0 && slash + 1 < address.length) {
            return address.substring(slash + 1);
        }
    }

    return "#" + String(fallbackIndex);
}

function IsGoboAttribute(attribute: string): boolean {
    return attribute.indexOf("Gobo") === 0 && attribute.indexOf("Pos") < 0;
}

function IsGoboRotationAttribute(attribute: string): boolean {
    return attribute.indexOf("Gobo") === 0 && attribute.indexOf("Pos") >= 0;
}

function GetWheelSlotIndex(channelSet: any, fallbackIndex: number): number {
    const raw = GetStringProperty(channelSet, "WHEELSLOTINDEX");
    const wheelSlot = Number(raw);
    if (Number.isFinite(wheelSlot) && wheelSlot > 0) return wheelSlot;
    return fallbackIndex;
}

function GetDmxNumber(value: string): number | null {
    if (value.length === 0) return null;
    const number = Number(value);
    if (!Number.isFinite(number)) return null;
    return number;
}

/*
 * Select a representative percentage inside a logical wheel slot.
 * The fixture data exposes DMX ranges; using the midpoint means duplicate
 * ChannelSets belonging to one WHEELSLOTINDEX do not become duplicate presets.
 */
function GetRepresentativePercent(entry: ABEGoboChannelSetEntry): number {
    const from = GetDmxNumber(entry.dmxFrom);
    const to = GetDmxNumber(entry.dmxTo);
    if (from === null || to === null) return 0;

    const midpoint = (from + to) / 2;
    const percent = (midpoint / 16777215) * 100;
    if (percent < 0) return 0;
    if (percent > 100) return 100;
    return Math.round(percent * 100) / 100;
}

function BuildChannelSetPlanForFixture(
    fixtureHandle: any,
    fixtureNumber: number,
    fixtureName: string,
    presetStart: number,
): ABEGoboChannelSetPlan {
    const entries: ABEGoboChannelSetEntry[] = [];
    const logicalGobos: ABEGoboLogicalEntry[] = [];
    const rotations: ABEGoboRotationEntry[] = [];
    const channels: any = GetUIChannels(fixtureHandle, true);

    if (channels === null || channels === undefined) {
        return { fixtureNumber, fixtureName, presetStart, entries, logicalGobos, rotations };
    }

    for (const key in channels) {
        const channel: any = channels[key];
        if (channel === null || channel === undefined) continue;

        const attribute = String(channel.SUBATTRIBUTE);
        if (!IsGoboAttribute(attribute) && !IsGoboRotationAttribute(attribute)) continue;

        const rawIndex: any = channel.INDEX;
        const uiIndex = typeof rawIndex === "number" ? rawIndex - 1 : null;
        if (uiIndex === null) continue;

        let attributeIndex: any = null;
        try {
            attributeIndex = GetAttributeIndex(attribute);
        }
        catch (err) {
            attributeIndex = null;
        }
        if (attributeIndex === null || attributeIndex === undefined) continue;

        let channelFunction: any = null;
        try {
            channelFunction = GetChannelFunction(uiIndex, attributeIndex);
        }
        catch (err) {
            channelFunction = null;
        }
        if (channelFunction === null || channelFunction === undefined) continue;

        let channelSets: any[] = [];
        try {
            channelSets = GetObjectChildren(channelFunction);
        }
        catch (err) {
            channelSets = [];
        }

        if (IsGoboRotationAttribute(attribute)) {
            for (let setIndex = 0; setIndex < channelSets.length; setIndex++) {
                const channelSet: any = channelSets[setIndex];
                if (channelSet === null || channelSet === undefined) continue;
                rotations.push({
                    attribute,
                    channelSetIndex: setIndex + 1,
                    name: GetChannelSetName(channelSet, setIndex + 1),
                    dmxFrom: GetStringProperty(channelSet, "DMXFROM"),
                    dmxTo: GetStringProperty(channelSet, "DMXTO"),
                    physicalFrom: GetStringProperty(channelSet, "PHYSICALFROM"),
                    physicalTo: GetStringProperty(channelSet, "PHYSICALTO"),
                    address: GetNamedAddress(channelSet),
                });
            }
            continue;
        }

        for (let setIndex = 0; setIndex < channelSets.length; setIndex++) {
            const channelSet: any = channelSets[setIndex];
            if (channelSet === null || channelSet === undefined) continue;

            const wheelSlotIndex = GetWheelSlotIndex(channelSet, setIndex + 1);
            const entry: ABEGoboChannelSetEntry = {
                attribute,
                channelSetIndex: setIndex + 1,
                wheelSlotIndex,
                dmxFrom: GetStringProperty(channelSet, "DMXFROM"),
                dmxTo: GetStringProperty(channelSet, "DMXTO"),
                physicalFrom: GetStringProperty(channelSet, "PHYSICALFROM"),
                physicalTo: GetStringProperty(channelSet, "PHYSICALTO"),
                name: GetChannelSetName(channelSet, setIndex + 1),
                address: GetNamedAddress(channelSet),
            };
            entries.push(entry);

            let logical: ABEGoboLogicalEntry | null = null;
            for (let i = 0; i < logicalGobos.length; i++) {
                if (logicalGobos[i].attribute === attribute && logicalGobos[i].wheelSlotIndex === wheelSlotIndex) {
                    logical = logicalGobos[i];
                    break;
                }
            }

            if (logical === null) {
                logical = {
                    attribute,
                    wheelSlotIndex,
                    name: entry.name,
                    channelSets: [],
                    valuePercent: GetRepresentativePercent(entry),
                };
                logicalGobos.push(logical);
            }
            logical.channelSets.push(entry);
        }
    }

    return { fixtureNumber, fixtureName, presetStart, entries, logicalGobos, rotations };
}

export function BuildGoboChannelSetPlan(
    fixtureHandle: any,
    fixtureNumber: number,
    fixtureName: string,
): ABEGoboChannelSetPlan {
    const zoneStart = Math.floor(fixtureNumber / 1000) * 1000;
    return BuildChannelSetPlanForFixture(fixtureHandle, fixtureNumber, fixtureName, zoneStart);
}

function FindFixtureHandle(fixture: ABEFixture): any | null {
    const context = GetPatchContext();
    if (context === null) return null;

    const grouping = FindGroupingFixture(context.fixtures, fixture.zone.start);
    if (grouping === null) return null;

    const children = GetObjectChildren(grouping);
    for (let i = 0; i < children.length; i++) {
        const child = children[i];
        if (child === null || child === undefined) continue;
        if (GetPatchedFixtureNumber(child) === fixture.number) return child;
    }
    return null;
}

export function BuildGoboPresetPlan(fixture: ABEFixture): ABEGoboBuildStep[] {
    const handle = FindFixtureHandle(fixture);
    if (handle === null) return [];

    const presetStart = GetGoboPresetStart(fixture.zone);
    const plan = BuildChannelSetPlanForFixture(handle, fixture.number, fixture.name, presetStart);
    const steps: ABEGoboBuildStep[] = [];

    for (let i = 0; i < plan.logicalGobos.length; i++) {
        const logical = plan.logicalGobos[i];
        const presetNumber = presetStart + i;
        const groupNumber = fixture.zone.start;
        const value = logical.valuePercent;

        steps.push({
            fixtureNumber: fixture.number,
            fixtureName: fixture.name,
            presetNumber,
            attribute: logical.attribute,
            wheelSlotIndex: logical.wheelSlotIndex,
            name: logical.name,
            valuePercent: value,
            command: "Group " + String(groupNumber) + " At " + logical.attribute + " " + String(value),
            labelCommand:
                "Label Preset 3." + String(presetNumber) +
                " \"" + logical.attribute + " " + String(logical.wheelSlotIndex) +
                " - " + logical.name + "\"",
        });
    }
    return steps;
}

export function ReportGoboPresetPlan(fixture: ABEFixture): void {
    const steps = BuildGoboPresetPlan(fixture);
    Echo("[ABE] GOBO PRESET PLAN -> " + fixture.name + " (" + String(fixture.number) + ")");
    Echo("[ABE]   TARGET START: 3." + String(GetGoboPresetStart(fixture.zone)));
    Echo("[ABE]   LOGICAL GOBO PRESETS=" + String(steps.length));
    for (let i = 0; i < steps.length; i++) {
        const step = steps[i];
        Echo(
            "[ABE]   3." + String(step.presetNumber) +
            " " + step.attribute + " SLOT " + String(step.wheelSlotIndex) +
            " -> " + step.name + " | VALUE=" + String(step.valuePercent) + "%",
        );
    }
}

function IsGoboRelatedAttribute(attribute: string): boolean {
    return IsGoboAttribute(attribute) || IsGoboRotationAttribute(attribute);
}

function DebugGoboUIChannelsForFixture(
    fixtureHandle: any,
    fixtureNumber: number,
    fixtureName: string,
): number {
    const zoneStart = Math.floor(fixtureNumber / 1000) * 1000;
    const plan = BuildChannelSetPlanForFixture(fixtureHandle, fixtureNumber, fixtureName, zoneStart);
    const channels: any = GetUIChannels(fixtureHandle, true);
    if (channels === null || channels === undefined) return 0;

    let relatedCount = 0;
    Echo("[ABE] ========================================");
    Echo("[ABE] FIXTURE " + String(fixtureNumber) + " " + fixtureName);
    Echo("[ABE] GOBO / ROTATION CHANNELS");
    Echo("[ABE] ========================================");

    for (const key in channels) {
        const channel: any = channels[key];
        if (channel === null || channel === undefined) continue;
        const attribute = String(channel.SUBATTRIBUTE);
        if (!IsGoboRelatedAttribute(attribute)) continue;
        relatedCount++;
        Echo("[ABE] UI CHANNEL #" + String(relatedCount));
        Echo("[ABE]   KEY=" + String(key));
        Echo("[ABE]   INDEX(raw)=" + String(channel.INDEX));
        Echo("[ABE]   SUBATTRIBUTE=" + attribute);
        Echo("[ABE]   NAME=" + String(channel.NAME));
    }

    Echo("[ABE] LOGICAL GOBO SLOTS");
    for (let i = 0; i < plan.logicalGobos.length; i++) {
        const logical = plan.logicalGobos[i];
        Echo(
            "[ABE]   " + logical.attribute + " SLOT " + String(logical.wheelSlotIndex) +
            " -> " + logical.name + " | ChannelSets=" + String(logical.channelSets.length) +
            " | VALUE=" + String(logical.valuePercent) + "%",
        );
        for (let s = 0; s < logical.channelSets.length; s++) {
            const entry = logical.channelSets[s];
            Echo("[ABE]      SET #" + String(entry.channelSetIndex) + " " + entry.name + " DMX=" + entry.dmxFrom + "-" + entry.dmxTo);
        }
    }

    Echo("[ABE] GOBO ROTATION CHANNEL SETS");
    for (let i = 0; i < plan.rotations.length; i++) {
        const rotation = plan.rotations[i];
        Echo(
            "[ABE]   " + rotation.attribute + " SET " + String(rotation.channelSetIndex) +
            " -> " + rotation.name + " DMX=" + rotation.dmxFrom + "-" + rotation.dmxTo +
            " PHYS=" + rotation.physicalFrom + "-" + rotation.physicalTo,
        );
    }

    Echo("[ABE] PRESET COMMANDS");
    for (let i = 0; i < plan.logicalGobos.length; i++) {
        const logical = plan.logicalGobos[i];
        Echo(
            "[ABE]   3." + String(zoneStart + i) + " <- Group " + String(zoneStart) +
            " At " + logical.attribute + " " + String(logical.valuePercent),
        );
    }
    Echo("[ABE] ----------------------------------------");
    Echo("[ABE] GOBO UI CHANNELS FOUND=" + String(relatedCount));
    return relatedCount;
}

/**
 * Read-only discovery of all logical gobo slots and rotation channels.
 * Gobo*Pos is rotation and is deliberately not converted into gobo presets.
 */
export function DebugGoboChannelSetPlan(): void {
    const context = GetPatchContext();
    if (context === null) {
        Echo("[ABE] GOBO UI CHANNEL DEBUG: patch unavailable");
        return;
    }

    const patchFixtures = GetPatchFixtures(context.fixtures);
    Echo("[ABE] ========================================");
    Echo("[ABE] GOBO LOGICAL SLOT / ROTATION PLAN");
    Echo("[ABE] ========================================");
    Echo("[ABE] NUMBERING: FIRST GOBO = 3.<ZONE START>");
    Echo("[ABE] EXAMPLE: Z01 -> 3.1000, Z02 -> 3.2000");
    Echo("[ABE] IMPORTANT: READ ONLY - NOTHING IS WRITTEN");
    Echo("[ABE] ========================================");

    let fixtureCount = 0;
    let uiChannelCount = 0;

    for (let g = 0; g < patchFixtures.length; g++) {
        const grouping = patchFixtures[g];
        if (grouping === null || grouping === undefined) continue;
        const zoneStart = GetPatchedFixtureNumber(grouping);
        if (zoneStart === null || zoneStart < 1000 || zoneStart % 1000 !== 0) continue;

        const children = GetObjectChildren(grouping);
        for (let i = 0; i < children.length; i++) {
            const fixtureHandle = children[i];
            if (fixtureHandle === null || fixtureHandle === undefined) continue;
            const fixtureNumber = GetPatchedFixtureNumber(fixtureHandle);
            if (fixtureNumber === null || fixtureNumber < zoneStart + 1) continue;
            const fixtureNameValue = GetPatchedFixtureName(fixtureHandle);
            const fixtureName = fixtureNameValue === null ? "Fixture " + String(fixtureNumber) : fixtureNameValue;
            const count = DebugGoboUIChannelsForFixture(fixtureHandle, fixtureNumber, fixtureName);
            if (count > 0) {
                fixtureCount++;
                uiChannelCount += count;
            }
        }
    }

    Echo("[ABE] ========================================");
    Echo("[ABE] GOBO LOGICAL PLAN COMPLETE");
    Echo("[ABE] FIXTURES WITH GOBO CHANNELS=" + String(fixtureCount));
    Echo("[ABE] GOBO / ROTATION UI CHANNELS=" + String(uiChannelCount));
    Echo("[ABE] NOTHING WAS WRITTEN TO THE SHOWFILE");
    Echo("[ABE] ========================================");
}

/**
 * Write only logical gobo presets. Rotation remains read-only until its
 * semantic modes are normalized across fixture types.
 */
export function ExecuteGoboPresetBuild(fixture: ABEFixture): number {
    const steps = BuildGoboPresetPlan(fixture);
    if (steps.length === 0) return 0;

    for (let i = 0; i < steps.length; i++) {
        const step = steps[i];
        Echo(
            "[ABE] GOBO BUILD -> 3." + String(step.presetNumber) +
            " " + step.attribute + " SLOT " + String(step.wheelSlotIndex) +
            " -> " + step.name + " @ " + String(step.valuePercent) + "%",
        );
        Cmd(step.command);
        Cmd("Store Preset 3." + String(step.presetNumber) + " /Overwrite");
        Cmd(step.labelCommand);
    }

    return steps.length;
}
