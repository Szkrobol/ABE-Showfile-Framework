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
        const slash = address.lastIndexOf("/");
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

/**
 * Universal read-only planner for fixture-defined gobo ChannelSets.
 *
 * No Cmd(), Store, AutoCreate or other write operation is executed here.
 * The planner reads the actual ChannelFunction -> ChannelSet hierarchy from
 * every directly patched fixture and produces the exact source data that a
 * later gobo preset builder can consume.
 */
export function BuildGoboChannelSetPlan(
    fixtureHandle: any,
    fixtureNumber: number,
    fixtureName: string,
): ABEGoboChannelSetPlan {
    return BuildChannelSetPlanForFixture(fixtureHandle, fixtureNumber, fixtureName);
}

export function DebugGoboChannelSetPlan(): void {
    const context = GetPatchContext();
    if (context === null) {
        Echo("[ABE] GOBO CHANNEL SET PLAN: patch unavailable");
        return;
    }

    const grouping = FindGroupingFixture(context.fixtures, 1000);
    if (grouping === null) {
        Echo("[ABE] GOBO CHANNEL SET PLAN: grouping Fixture 1000 not found");
        return;
    }

    const children = GetObjectChildren(grouping);

    Echo("[ABE] ==========================================");
    Echo("[ABE] GOBO CHANNEL SET PLAN / READ-ONLY");
    Echo("[ABE] ==========================================");
    Echo("[ABE] IMPORTANT: NOTHING IS WRITTEN");

    let fixtureCount = 0;
    let entryCount = 0;

    for (let i = 0; i < children.length; i++) {
        const fixtureHandle = children[i];
        if (fixtureHandle === null || fixtureHandle === undefined) continue;

        const fixtureNumber = GetPatchedFixtureNumber(fixtureHandle);
        if (fixtureNumber === null || fixtureNumber < 1001) continue;

        const fixtureNameValue = GetPatchedFixtureName(fixtureHandle);
        const fixtureName = fixtureNameValue === null ? "Fixture " + String(fixtureNumber) : fixtureNameValue;
        const plan = BuildGoboChannelSetPlanForFixture(
            fixtureHandle,
            fixtureNumber,
            fixtureName,
        );

        if (plan.entries.length === 0) continue;

        fixtureCount++;
        entryCount += plan.entries.length;

        Echo("[ABE] ------------------------------------------");
        Echo(
            "[ABE] FIXTURE " + String(plan.fixtureNumber) +
            " " + plan.fixtureName,
        );
        Echo("[ABE]   GOBO PRESET BASE: 3." + String(plan.presetStart));
        Echo("[ABE]   CHANNEL SET COUNT: " + String(plan.entries.length));

        for (let e = 0; e < plan.entries.length; e++) {
            const entry = plan.entries[e];
            Echo(
                "[ABE]   " + entry.attribute +
                " #" + String(entry.channelSetIndex) +
                " | wheel=" + String(entry.wheelSlotIndex) +
                " | name=" + entry.name,
            );
            Echo(
                "[ABE]       DMX=" + entry.dmxFrom + "-" + entry.dmxTo +
                " | PHYS=" + entry.physicalFrom + "-" + entry.physicalTo,
            );
            Echo("[ABE]       ADDR=" + entry.address);
        }
    }

    Echo("[ABE] ------------------------------------------");
    Echo("[ABE] GOBO CHANNEL SET PLAN COMPLETE");
    Echo("[ABE] FIXTURES WITH GOBO=" + String(fixtureCount));
    Echo("[ABE] CHANNEL SET ENTRIES=" + String(entryCount));
    Echo("[ABE] NOTHING WAS WRITTEN TO THE SHOWFILE");
    Echo("[ABE] ==========================================");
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
