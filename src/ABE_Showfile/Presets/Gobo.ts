import { ABEFixture } from "../Fixtures/Types";
import {
    GetPatchContext,
    FindGroupingFixture,
    GetObjectChildren,
    GetPatchedFixtureNumber,
    GetPatchedFixtureName,
} from "../Fixtures/Patch";
import { GetGoboPresetStart } from "./Numbers";

export interface ABEGoboBuildStep {
    fixtureNumber: number;
    fixtureName: string;
    presetStart: number;
    command: string;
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

export function BuildGoboPresetPlan(
    fixture: ABEFixture,
): ABEGoboBuildStep[] {
    if (!fixture.capabilities.gobo1 && !fixture.capabilities.gobo2) {
        return [];
    }

    const presetStart = GetGoboPresetStart(fixture.zone);

    return [{
        fixtureNumber: fixture.number,
        fixtureName: fixture.name,
        presetStart,
        command:
            "AutoCreate Fixture " + String(fixture.number) +
            " At Preset 3." + String(presetStart) +
            " /ChannelSet /Overwrite /NoConfirmation",
    }];
}

export function ReportGoboPresetPlan(
    fixture: ABEFixture,
): void {
    const steps = BuildGoboPresetPlan(fixture);

    Echo("[ABE] GOBO PLAN -> " + fixture.name + " (" + String(fixture.number) + ")");
    Echo(
        "[ABE]   CAPABILITY: Gobo1=" + String(fixture.capabilities.gobo1) +
        " Gobo2=" + String(fixture.capabilities.gobo2),
    );

    if (steps.length === 0) {
        Echo("[ABE]   PLAN: EMPTY / NOTHING WILL BE WRITTEN");
        return;
    }

    Echo("[ABE]   TARGET PRESET START: 3." + String(steps[0].presetStart));
    Echo("[ABE]   WARNING: AUTO-CREATE IS NOT EXECUTED BY THIS TEST");
    Echo("[ABE]   COMMAND THAT WOULD BE EXECUTED:");
    Echo("[ABE]     " + steps[0].command);
}

function GetStringProperty(handle: any, property: string): string {
    try {
        const value = handle.Get(handle, property);
        if (value !== null && value !== undefined) return String(value);
    }
    catch (err) {
        // Read-only probe: missing properties are ignored.
    }
    return "";
}

function GetNamedAddress(handle: any): string {
    try {
        const address = handle.ToAddr(handle, true);
        if (address !== null && address !== undefined) return String(address);
    }
    catch (err) {
        // Read-only probe: address is optional.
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
    return attribute === "Gobo1" || attribute === "Gobo2" || attribute === "Gobo3" || attribute === "Gobo4";
}

function IsGoboRotationAttribute(attribute: string): boolean {
    return attribute === "Gobo1Pos" || attribute === "Gobo2Pos" || attribute === "Gobo3Pos" || attribute === "Gobo4Pos";
}

function GetWheelSlotIndex(channelSet: any, fallbackIndex: number): number {
    const wheelSlot = Number(GetStringProperty(channelSet, "WHEELSLOTINDEX"));
    if (Number.isFinite(wheelSlot) && wheelSlot > 0) return wheelSlot;
    return fallbackIndex;
}

function BuildChannelSetPlanForFixture(
    fixtureHandle: any,
    fixtureNumber: number,
    fixtureName: string,
): ABEGoboChannelSetPlan {
    const entries: ABEGoboChannelSetEntry[] = [];
    const logicalGobos: ABEGoboLogicalEntry[] = [];
    const rotations: ABEGoboRotationEntry[] = [];
    const zoneStart = Math.floor(fixtureNumber / 1000) * 1000;
    const presetStart = zoneStart + 100;
    const channels: any = GetUIChannels(fixtureHandle, true);

    if (channels === null || channels === undefined) {
        return {
            fixtureNumber,
            fixtureName,
            presetStart,
            entries,
            logicalGobos,
            rotations,
        };
    }

    for (const key in channels) {
        const channel: any = channels[key];
        if (channel === null || channel === undefined) continue;

        const attribute = String(channel.SUBATTRIBUTE);
        if (!IsGoboAttribute(attribute) && !IsGoboRotationAttribute(attribute)) continue;

        const uiIndexRaw: any = channel.INDEX;
        const uiIndex = typeof uiIndexRaw === "number" ? uiIndexRaw - 1 : null;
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
                if (
                    logicalGobos[i].attribute === attribute &&
                    logicalGobos[i].wheelSlotIndex === wheelSlotIndex
                ) {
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
                };
                logicalGobos.push(logical);
            }

            logical.channelSets.push(entry);
            if (logical.name.length === 0 && entry.name.length > 0) {
                logical.name = entry.name;
            }
        }
    }

    return {
        fixtureNumber,
        fixtureName,
        presetStart,
        entries,
        logicalGobos,
        rotations,
    };
}

export function BuildGoboChannelSetPlan(
    fixtureHandle: any,
    fixtureNumber: number,
    fixtureName: string,
): ABEGoboChannelSetPlan {
    return BuildChannelSetPlanForFixture(fixtureHandle, fixtureNumber, fixtureName);
}

function IsGoboRelatedAttribute(attribute: string): boolean {
    return IsGoboAttribute(attribute) || IsGoboRotationAttribute(attribute);
}

function DebugGoboUIChannelsForFixture(
    fixtureHandle: any,
    fixtureNumber: number,
    fixtureName: string,
): number {
    const plan = BuildChannelSetPlanForFixture(fixtureHandle, fixtureNumber, fixtureName);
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

        const rawIndex: any = channel.INDEX;
        const apiIndex = typeof rawIndex === "number" ? rawIndex - 1 : -1;
        Echo("[ABE] UI CHANNEL #" + String(relatedCount));
        Echo("[ABE]   KEY=" + String(key));
        Echo("[ABE]   INDEX(raw)=" + String(rawIndex));
        Echo("[ABE]   INDEX(api)=" + String(apiIndex));
        Echo("[ABE]   SUBATTRIBUTE=" + attribute);
        Echo("[ABE]   NAME=" + String(channel.NAME));
        Echo("[ABE] ----------------------------------------");
    }

    Echo("[ABE] LOGICAL GOBO SLOTS");
    for (let i = 0; i < plan.logicalGobos.length; i++) {
        const logical = plan.logicalGobos[i];
        Echo(
            "[ABE]   " + logical.attribute +
            " SLOT " + String(logical.wheelSlotIndex) +
            " -> " + logical.name +
            " | ChannelSets=" + String(logical.channelSets.length),
        );
        for (let s = 0; s < logical.channelSets.length; s++) {
            const entry = logical.channelSets[s];
            Echo(
                "[ABE]      SET #" + String(entry.channelSetIndex) +
                " " + entry.name +
                " DMX=" + entry.dmxFrom + "-" + entry.dmxTo,
            );
        }
    }

    Echo("[ABE] GOBO ROTATION CHANNEL SETS");
    for (let i = 0; i < plan.rotations.length; i++) {
        const rotation = plan.rotations[i];
        Echo(
            "[ABE]   " + rotation.attribute +
            " SET " + String(rotation.channelSetIndex) +
            " -> " + rotation.name +
            " DMX=" + rotation.dmxFrom + "-" + rotation.dmxTo +
            " PHYS=" + rotation.physicalFrom + "-" + rotation.physicalTo,
        );
    }

    Echo("[ABE] ----------------------------------------");
    Echo("[ABE] GOBO UI CHANNELS FOUND=" + String(relatedCount));
    return relatedCount;
}

/**
 * DEBUG ONLY. Builds the logical gobo/rotation model without writing anything.
 * Gobo1Pos/Gobo2Pos are treated as rotation channels, never as gobos.
 */
export function DebugGoboChannelSetPlan(): void {
    const context = GetPatchContext();
    if (context === null) {
        Echo("[ABE] GOBO UI CHANNEL DEBUG: patch unavailable");
        return;
    }

    const grouping = FindGroupingFixture(context.fixtures, 1000);
    if (grouping === null) {
        Echo("[ABE] GOBO UI CHANNEL DEBUG: grouping Fixture 1000 not found");
        return;
    }

    const children = GetObjectChildren(grouping);

    Echo("[ABE] ========================================");
    Echo("[ABE] GOBO LOGICAL SLOT / ROTATION PLAN");
    Echo("[ABE] ========================================");
    Echo("[ABE] IMPORTANT: READ ONLY - NOTHING IS WRITTEN");
    Echo("[ABE] ========================================");

    let fixtureCount = 0;
    let uiChannelCount = 0;

    for (let i = 0; i < children.length; i++) {
        const fixtureHandle = children[i];
        if (fixtureHandle === null || fixtureHandle === undefined) continue;

        const fixtureNumber = GetPatchedFixtureNumber(fixtureHandle);
        if (fixtureNumber === null || fixtureNumber < 1001) continue;

        const fixtureNameValue = GetPatchedFixtureName(fixtureHandle);
        const fixtureName = fixtureNameValue === null ? "Fixture " + String(fixtureNumber) : fixtureNameValue;
        const count = DebugGoboUIChannelsForFixture(fixtureHandle, fixtureNumber, fixtureName);

        if (count > 0) {
            fixtureCount++;
            uiChannelCount += count;
        }
    }

    Echo("[ABE] ========================================");
    Echo("[ABE] GOBO LOGICAL PLAN COMPLETE");
    Echo("[ABE] FIXTURES WITH GOBO CHANNELS=" + String(fixtureCount));
    Echo("[ABE] GOBO / ROTATION UI CHANNELS=" + String(uiChannelCount));
    Echo("[ABE] NOTHING WAS WRITTEN TO THE SHOWFILE");
    Echo("[ABE] ========================================");
}

export function ExecuteGoboPresetBuild(
    fixture: ABEFixture,
): number {
    const steps = BuildGoboPresetPlan(fixture);
    if (steps.length === 0) return 0;

    for (let i = 0; i < steps.length; i++) {
        Echo("[ABE] GOBO BUILD -> " + steps[i].command);
        Cmd(steps[i].command);
    }

    return steps.length;
}
