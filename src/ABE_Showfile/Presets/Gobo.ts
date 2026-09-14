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

export interface ABEGoboChannelSetPlan {
    fixtureNumber: number;
    fixtureName: string;
    presetStart: number;
    entries: ABEGoboChannelSetEntry[];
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

function BuildChannelSetPlanForFixture(
    fixtureHandle: any,
    fixtureNumber: number,
    fixtureName: string,
): ABEGoboChannelSetPlan {
    const entries: ABEGoboChannelSetEntry[] = [];
    const zoneStart = Math.floor(fixtureNumber / 1000) * 1000;
    const presetStart = zoneStart + 100;
    const channels: any = GetUIChannels(fixtureHandle, true);

    if (channels === null || channels === undefined) {
        return {
            fixtureNumber,
            fixtureName,
            presetStart,
            entries,
        };
    }

    for (const key in channels) {
        const channel: any = channels[key];
        if (channel === null || channel === undefined) continue;

        const attribute = String(channel.SUBATTRIBUTE);
        if (attribute !== "Gobo1" && attribute !== "Gobo2") continue;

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

        for (let setIndex = 0; setIndex < channelSets.length; setIndex++) {
            const channelSet: any = channelSets[setIndex];
            if (channelSet === null || channelSet === undefined) continue;

            const wheelSlot = Number(GetStringProperty(channelSet, "WHEELSLOTINDEX"));
            const wheelSlotIndex = Number.isFinite(wheelSlot) ? wheelSlot : setIndex + 1;

            entries.push({
                attribute,
                channelSetIndex: setIndex + 1,
                wheelSlotIndex,
                dmxFrom: GetStringProperty(channelSet, "DMXFROM"),
                dmxTo: GetStringProperty(channelSet, "DMXTO"),
                physicalFrom: GetStringProperty(channelSet, "PHYSICALFROM"),
                physicalTo: GetStringProperty(channelSet, "PHYSICALTO"),
                name: GetChannelSetName(channelSet, setIndex + 1),
                address: GetNamedAddress(channelSet),
            });
        }
    }

    return {
        fixtureNumber,
        fixtureName,
        presetStart,
        entries,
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
    // Match every UI channel whose subattribute contains "Gobo".
    // This intentionally includes variants such as Gobo1Pos/Gobo2Pos
    // instead of assuming that only Gobo1/Gobo2 are relevant.
    for (let i = 0; i <= attribute.length - 4; i++) {
        if (
            attribute.substring(i, i + 1) === "G" &&
            attribute.substring(i + 1, i + 2) === "o" &&
            attribute.substring(i + 2, i + 3) === "b" &&
            attribute.substring(i + 3, i + 4) === "o"
        ) {
            return true;
        }
    }
    return false;
}

function DebugGoboUIChannelsForFixture(
    fixtureHandle: any,
    fixtureNumber: number,
    fixtureName: string,
): number {
    const channels: any = GetUIChannels(fixtureHandle, true);
    if (channels === null || channels === undefined) return 0;

    let relatedCount = 0;

    Echo("[ABE] ========================================");
    Echo("[ABE] FIXTURE " + String(fixtureNumber) + " " + fixtureName);
    Echo("[ABE] GOBO-RELATED UI CHANNELS");
    Echo("[ABE] ========================================");

    for (const key in channels) {
        const channel: any = channels[key];
        if (channel === null || channel === undefined) continue;

        const attribute = String(channel.SUBATTRIBUTE);
        if (!IsGoboRelatedAttribute(attribute)) continue;

        relatedCount++;

        const rawIndex: any = channel.INDEX;
        const rawIndexText = String(rawIndex);
        const apiIndex = typeof rawIndex === "number" ? rawIndex - 1 : -1;
        const name = String(channel.NAME);

        Echo("[ABE] UI CHANNEL #" + String(relatedCount));
        Echo("[ABE]   KEY=" + String(key));
        Echo("[ABE]   INDEX(raw)=" + rawIndexText);
        Echo("[ABE]   INDEX(api)=" + String(apiIndex));
        Echo("[ABE]   SUBATTRIBUTE=" + attribute);
        Echo("[ABE]   NAME=" + name);

        let attributeIndex: any = null;
        try {
            attributeIndex = GetAttributeIndex(attribute);
        }
        catch (err) {
            attributeIndex = null;
        }
        Echo("[ABE]   ATTRIBUTE INDEX=" + String(attributeIndex));

        if (apiIndex < 0 || attributeIndex === null || attributeIndex === undefined) {
            Echo("[ABE]   CHANNEL FUNCTION: UNAVAILABLE");
            Echo("[ABE] ----------------------------------------");
            continue;
        }

        let channelFunction: any = null;
        try {
            channelFunction = GetChannelFunction(apiIndex, attributeIndex);
        }
        catch (err) {
            channelFunction = null;
        }

        if (channelFunction === null || channelFunction === undefined) {
            Echo("[ABE]   CHANNEL FUNCTION: UNAVAILABLE");
            Echo("[ABE] ----------------------------------------");
            continue;
        }

        Echo("[ABE]   CHANNEL FUNCTION");
        Echo("[ABE]     NAME=" + GetStringProperty(channelFunction, "NAME"));
        Echo("[ABE]     ATTRIBUTE=" + GetStringProperty(channelFunction, "ATTRIBUTE"));
        Echo("[ABE]     INDEX=" + GetStringProperty(channelFunction, "INDEX"));
        Echo("[ABE]     COUNT=" + GetStringProperty(channelFunction, "COUNT"));
        Echo("[ABE]     WHEEL=" + GetStringProperty(channelFunction, "WHEEL"));
        Echo("[ABE]     DMXFROM=" + GetStringProperty(channelFunction, "DMXFROM"));
        Echo("[ABE]     DMXTO=" + GetStringProperty(channelFunction, "DMXTO"));
        Echo("[ABE]     PHYSICALFROM=" + GetStringProperty(channelFunction, "PHYSICALFROM"));
        Echo("[ABE]     PHYSICALTO=" + GetStringProperty(channelFunction, "PHYSICALTO"));
        Echo("[ABE]     ADDRESS=" + GetNamedAddress(channelFunction));

        let channelSets: any[] = [];
        try {
            channelSets = GetObjectChildren(channelFunction);
        }
        catch (err) {
            channelSets = [];
        }

        Echo("[ABE]   CHANNEL SETS=" + String(channelSets.length));
        for (let s = 0; s < channelSets.length; s++) {
            const channelSet: any = channelSets[s];
            if (channelSet === null || channelSet === undefined) continue;

            Echo("[ABE]     SET #" + String(s + 1));
            Echo("[ABE]       NAME=" + GetChannelSetName(channelSet, s + 1));
            Echo("[ABE]       WHEELSLOTINDEX=" + GetStringProperty(channelSet, "WHEELSLOTINDEX"));
            Echo("[ABE]       DMXFROM=" + GetStringProperty(channelSet, "DMXFROM"));
            Echo("[ABE]       DMXTO=" + GetStringProperty(channelSet, "DMXTO"));
            Echo("[ABE]       PHYSICALFROM=" + GetStringProperty(channelSet, "PHYSICALFROM"));
            Echo("[ABE]       PHYSICALTO=" + GetStringProperty(channelSet, "PHYSICALTO"));
            Echo("[ABE]       ADDRESS=" + GetNamedAddress(channelSet));
        }

        Echo("[ABE] ----------------------------------------");
    }

    Echo("[ABE] GOBO UI CHANNELS FOUND=" + String(relatedCount));
    return relatedCount;
}

/**
 * DEBUG ONLY. Inspects every gobo-related UI Channel, its ChannelFunction
 * and its ChannelSet children. No Cmd(), Store or AutoCreate is executed.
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
    Echo("[ABE] GOBO UI CHANNEL / CHANNEL FUNCTION DEBUG");
    Echo("[ABE] ========================================");
    Echo("[ABE] IMPORTANT: READ ONLY - NOTHING IS WRITTEN");
    Echo("[ABE] TARGET: ALL GOBO-RELATED UI CHANNELS");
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

        const count = DebugGoboUIChannelsForFixture(
            fixtureHandle,
            fixtureNumber,
            fixtureName,
        );

        if (count > 0) {
            fixtureCount++;
            uiChannelCount += count;
        }
    }

    Echo("[ABE] ========================================");
    Echo("[ABE] GOBO UI CHANNEL DEBUG COMPLETE");
    Echo("[ABE] FIXTURES WITH GOBO UI CHANNELS=" + String(fixtureCount));
    Echo("[ABE] GOBO-RELATED UI CHANNELS=" + String(uiChannelCount));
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
