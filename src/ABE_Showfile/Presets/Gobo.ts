import { ABEFixture } from "../Fixtures/Types";
import {
    GetPatchContext,
    GetPatchFixtures,
    FindGroupingFixture,
    GetObjectChildren,
    GetPatchedFixtureNumber,
    GetPatchedFixtureName,
} from "../Fixtures/Patch";
import { GetZoneGroupNumber, GROUP_ROLE_MASTER } from "../Groups/Numbers";
import { GetGoboPresetStart } from "./Numbers";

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
    valuePercent: number;
}

export interface ABEGoboChannelSetPlan {
    fixtureNumber: number;
    fixtureName: string;
    presetStart: number;
    logicalGobos: ABEGoboLogicalEntry[];
    rotations: ABEGoboRotationEntry[];
}

export interface ABEGoboBuildStep {
    presetNumber: number;
    category: "GOBO" | "ROTATION";
    attribute: string;
    index: number;
    name: string;
    valuePercent: number;
    selectionCommand: string;
    valueCommand: string;
    storeCommand: string;
    clearCommand: string;
}

function GetStringProperty(handle: any, property: string): string {
    try {
        const value = handle.Get(handle, property);
        if (value !== null && value !== undefined) return String(value);
    }
    catch (err) {
        // Optional fixture-data property.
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
        if (slash >= 0 && slash + 1 < address.length) return address.substring(slash + 1);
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
    const value = Number(GetStringProperty(channelSet, "WHEELSLOTINDEX"));
    if (Number.isFinite(value) && value > 0) return value;
    return fallbackIndex;
}

function GetDmxNumber(value: string): number | null {
    if (value.length === 0) return null;
    const number = Number(value);
    return Number.isFinite(number) ? number : null;
}

function GetRepresentativePercent(dmxFrom: string, dmxTo: string): number {
    const from = GetDmxNumber(dmxFrom);
    const to = GetDmxNumber(dmxTo);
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
    const logicalGobos: ABEGoboLogicalEntry[] = [];
    const rotations: ABEGoboRotationEntry[] = [];
    const channels: any = GetUIChannels(fixtureHandle, true);

    if (channels === null || channels === undefined) {
        return { fixtureNumber, fixtureName, presetStart, logicalGobos, rotations };
    }

    for (const key in channels) {
        const channel: any = channels[key];
        if (channel === null || channel === undefined) continue;

        const attribute = String(channel.SUBATTRIBUTE);
        if (!IsGoboAttribute(attribute) && !IsGoboRotationAttribute(attribute)) continue;

        const rawIndex: any = channel.INDEX;
        if (typeof rawIndex !== "number") continue;
        const uiIndex = rawIndex - 1;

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
            for (let s = 0; s < channelSets.length; s++) {
                const channelSet: any = channelSets[s];
                if (channelSet === null || channelSet === undefined) continue;
                const dmxFrom = GetStringProperty(channelSet, "DMXFROM");
                const dmxTo = GetStringProperty(channelSet, "DMXTO");
                rotations.push({
                    attribute,
                    channelSetIndex: s + 1,
                    name: GetChannelSetName(channelSet, s + 1),
                    dmxFrom,
                    dmxTo,
                    physicalFrom: GetStringProperty(channelSet, "PHYSICALFROM"),
                    physicalTo: GetStringProperty(channelSet, "PHYSICALTO"),
                    address: GetNamedAddress(channelSet),
                    valuePercent: GetRepresentativePercent(dmxFrom, dmxTo),
                });
            }
            continue;
        }

        for (let s = 0; s < channelSets.length; s++) {
            const channelSet: any = channelSets[s];
            if (channelSet === null || channelSet === undefined) continue;

            const wheelSlotIndex = GetWheelSlotIndex(channelSet, s + 1);
            let logical: ABEGoboLogicalEntry | null = null;

            for (let i = 0; i < logicalGobos.length; i++) {
                if (
                    logicalGobos[i].attribute === attribute &&
                    logicalGobos[i].wheelSlotIndex === wheelSlotIndex
                ) {
                    logical = logicalGobos[i];
                    break;
                }
            }

            const dmxFrom = GetStringProperty(channelSet, "DMXFROM");
            const dmxTo = GetStringProperty(channelSet, "DMXTO");
            const entry: ABEGoboChannelSetEntry = {
                attribute,
                channelSetIndex: s + 1,
                wheelSlotIndex,
                dmxFrom,
                dmxTo,
                physicalFrom: GetStringProperty(channelSet, "PHYSICALFROM"),
                physicalTo: GetStringProperty(channelSet, "PHYSICALTO"),
                name: GetChannelSetName(channelSet, s + 1),
                address: GetNamedAddress(channelSet),
            };

            if (logical === null) {
                logical = {
                    attribute,
                    wheelSlotIndex,
                    name: entry.name,
                    channelSets: [],
                    valuePercent: GetRepresentativePercent(dmxFrom, dmxTo),
                };
                logicalGobos.push(logical);
            }

            logical.channelSets.push(entry);
        }
    }

    return { fixtureNumber, fixtureName, presetStart, logicalGobos, rotations };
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

export function BuildGoboChannelSetPlan(
    fixtureHandle: any,
    fixtureNumber: number,
    fixtureName: string,
): ABEGoboChannelSetPlan {
    const zoneStart = Math.floor(fixtureNumber / 1000) * 1000;
    return BuildChannelSetPlanForFixture(fixtureHandle, fixtureNumber, fixtureName, zoneStart);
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
        const masterGroup = GetZoneGroupNumber(fixture.zone, GROUP_ROLE_MASTER);
        steps.push({
            presetNumber,
            category: "GOBO",
            attribute: logical.attribute,
            index: logical.wheelSlotIndex,
            name: logical.name,
            valuePercent: logical.valuePercent,
            selectionCommand: "ClearAll; Group " + String(masterGroup),
            valueCommand: "Attribute \"" + logical.attribute + "\" At " + String(logical.valuePercent),
            storeCommand:
                "Store Preset 3." + String(presetNumber) +
                " \"" + logical.attribute + " " + String(logical.wheelSlotIndex) + " - " + logical.name +
                "\" /Overwrite /NoConfirmation",
            clearCommand: "ClearAll",
        });
    }

    return steps;
}

export function BuildGoboRotationPresetPlan(fixture: ABEFixture): ABEGoboBuildStep[] {
    const handle = FindFixtureHandle(fixture);
    if (handle === null) return [];

    const presetStart = GetGoboPresetStart(fixture.zone);
    const plan = BuildChannelSetPlanForFixture(handle, fixture.number, fixture.name, presetStart);
    const steps: ABEGoboBuildStep[] = [];
    const rotationStart = presetStart + plan.logicalGobos.length;

    for (let i = 0; i < plan.rotations.length; i++) {
        const rotation = plan.rotations[i];
        const presetNumber = rotationStart + i;
        const masterGroup = GetZoneGroupNumber(fixture.zone, GROUP_ROLE_MASTER);
        steps.push({
            presetNumber,
            category: "ROTATION",
            attribute: rotation.attribute,
            index: rotation.channelSetIndex,
            name: rotation.name,
            valuePercent: rotation.valuePercent,
            selectionCommand: "ClearAll; Group " + String(masterGroup),
            valueCommand: "Attribute \"" + rotation.attribute + "\" At " + String(rotation.valuePercent),
            storeCommand:
                "Store Preset 3." + String(presetNumber) +
                " \"" + rotation.attribute + " " + String(rotation.channelSetIndex) + " - " + rotation.name +
                "\" /Overwrite /NoConfirmation",
            clearCommand: "ClearAll",
        });
    }

    return steps;
}

export function ReportGoboPresetPlan(fixture: ABEFixture): void {
    const goboSteps = BuildGoboPresetPlan(fixture);
    const rotationSteps = BuildGoboRotationPresetPlan(fixture);

    Echo("[ABE] GOBO PRESET PLAN -> " + fixture.name + " (" + String(fixture.number) + ")");
    Echo("[ABE]   GOBO START: 3." + String(GetGoboPresetStart(fixture.zone)));
    Echo("[ABE]   LOGICAL GOBO PRESETS=" + String(goboSteps.length));
    for (let i = 0; i < goboSteps.length; i++) {
        const step = goboSteps[i];
        Echo("[ABE]   3." + String(step.presetNumber) + " GOBO " + step.attribute + " SLOT " + String(step.index) + " -> " + step.name + " @ " + String(step.valuePercent) + "%");
    }

    Echo("[ABE]   ROTATION PRESETS=" + String(rotationSteps.length));
    for (let i = 0; i < rotationSteps.length; i++) {
        const step = rotationSteps[i];
        Echo("[ABE]   3." + String(step.presetNumber) + " ROTATION " + step.attribute + " SET " + String(step.index) + " -> " + step.name + " @ " + String(step.valuePercent) + "%");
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
    const plan = BuildGoboChannelSetPlan(fixtureHandle, fixtureNumber, fixtureName);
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
        Echo("[ABE]   " + logical.attribute + " SLOT " + String(logical.wheelSlotIndex) + " -> " + logical.name + " | ChannelSets=" + String(logical.channelSets.length) + " | VALUE=" + String(logical.valuePercent) + "%");
    }

    Echo("[ABE] GOBO ROTATION CHANNEL SETS");
    for (let i = 0; i < plan.rotations.length; i++) {
        const rotation = plan.rotations[i];
        Echo("[ABE]   " + rotation.attribute + " SET " + String(rotation.channelSetIndex) + " -> " + rotation.name + " DMX=" + rotation.dmxFrom + "-" + rotation.dmxTo + " VALUE=" + String(rotation.valuePercent) + "%");
    }

    const goboSteps = BuildGoboPresetPlan({
        number: fixtureNumber,
        name: fixtureName,
        zone: { id: Math.floor(fixtureNumber / 1000), key: "Z" + String(Math.floor(fixtureNumber / 1000)), name: "", start: Math.floor(fixtureNumber / 1000) * 1000, end: Math.floor(fixtureNumber / 1000) * 1000 + 999 },
        capabilities: { gobo1: true, gobo2: true } as any,
    } as ABEFixture);
    const rotationSteps = BuildGoboRotationPresetPlan({
        number: fixtureNumber,
        name: fixtureName,
        zone: { id: Math.floor(fixtureNumber / 1000), key: "Z" + String(Math.floor(fixtureNumber / 1000)), name: "", start: Math.floor(fixtureNumber / 1000) * 1000, end: Math.floor(fixtureNumber / 1000) * 1000 + 999 },
        capabilities: { gobo1: true, gobo2: true } as any,
    } as ABEFixture);

    Echo("[ABE] PRESET COMMANDS");
    for (let i = 0; i < goboSteps.length; i++) Echo("[ABE]   " + goboSteps[i].storeCommand + " | " + goboSteps[i].valueCommand);
    for (let i = 0; i < rotationSteps.length; i++) Echo("[ABE]   " + rotationSteps[i].storeCommand + " | " + rotationSteps[i].valueCommand);
    Echo("[ABE] GOBO UI CHANNELS FOUND=" + String(relatedCount));
    return relatedCount;
}

export function DebugGoboChannelSetPlan(): void {
    const context = GetPatchContext();
    if (context === null) {
        Echo("[ABE] GOBO UI CHANNEL DEBUG: patch unavailable");
        return;
    }

    const patchFixtures = GetPatchFixtures(context.fixtures);
    Echo("[ABE] ========================================");
    Echo("[ABE] GOBO LOGICAL SLOT / ROTATION PLAN");
    Echo("[ABE] NUMBERING: GOBO START = 3.<ZONE START>");
    Echo("[ABE] ROTATION START = AFTER LAST LOGICAL GOBO");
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

export function ExecuteGoboPresetBuild(fixture: ABEFixture): number {
    const goboSteps = BuildGoboPresetPlan(fixture);
    const rotationSteps = BuildGoboRotationPresetPlan(fixture);
    const steps = goboSteps.concat(rotationSteps);

    if (steps.length === 0) return 0;

    let created = 0;
    for (let i = 0; i < steps.length; i++) {
        const step = steps[i];
        Echo("[ABE] GOBO BUILD -> 3." + String(step.presetNumber) + " " + step.category + " " + step.attribute + " #" + String(step.index) + " -> " + step.name + " @ " + String(step.valuePercent) + "%");
        try {
            Cmd(step.selectionCommand);
            Cmd(step.valueCommand);
            Cmd(step.storeCommand);
            created++;
            Echo("[ABE]   STORED 3." + String(step.presetNumber));
        }
        catch (err) {
            Echo("[ABE]   FAILED 3." + String(step.presetNumber));
        }
        Cmd(step.clearCommand);
    }

    return created;
}
