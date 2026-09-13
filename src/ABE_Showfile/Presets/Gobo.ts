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

/**
 * Gobo generation is deliberately split into PLAN and EXECUTE.
 *
 * The plan contains only the exact commands ABE intends to write.
 * No AutoCreate command is executed by the debug path.
 */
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

/**
 * Read-only report. This intentionally does NOT call Cmd().
 */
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

/**
 * Read-only MA3 object probe for fixture 1001 (Viper in the current test show).
 *
 * The important part here is GetUIChannels(..., true): MA3 returns handles to
 * the UI Channel objects, which expose the fixture's attribute/channel data.
 * We dump those objects instead of guessing ChannelSet property names.
 * Nothing is written to the showfile.
 */
export function DebugGoboChannelSets(): void {
    const context = GetPatchContext();
    if (context === null) {
        Echo("[ABE] GOBO CHANNEL DEBUG: patch unavailable");
        return;
    }

    const grouping = FindGroupingFixture(context.fixtures, 1000);
    if (grouping === null) {
        Echo("[ABE] GOBO CHANNEL DEBUG: grouping Fixture 1000 not found");
        return;
    }

    const children = GetObjectChildren(grouping);
    let fixtureHandle: any = null;

    for (let i = 0; i < children.length; i++) {
        const child = children[i];
        const number = GetPatchedFixtureNumber(child);
        if (number === 1001) {
            fixtureHandle = child;
            break;
        }
    }

    if (fixtureHandle === null) {
        Echo("[ABE] GOBO CHANNEL DEBUG: Fixture 1001 not found");
        return;
    }

    const name = GetPatchedFixtureName(fixtureHandle);

    Echo("[ABE] =======================================");
    Echo("[ABE] GOBO CHANNEL / CHANNELSET RAW DEBUG");
    Echo("[ABE] =======================================");
    Echo("[ABE] FIXTURE: 1001 " + String(name));
    Echo("[ABE] IMPORTANT: READ ONLY - NOTHING IS WRITTEN");
    Echo("[ABE] ---------------------------------------");

    try {
        const fixtureDump = (fixtureHandle as any).Dump;
        if (typeof fixtureDump === "function") {
            Echo("[ABE] FIXTURE HANDLE DUMP:");
            fixtureDump.call(fixtureHandle);
        } else {
            Echo("[ABE] Fixture handle has no Dump() method");
        }
    }
    catch (err) {
        Echo("[ABE] Fixture Dump() failed");
    }

    Echo("[ABE] ---------------------------------------");
    Echo("[ABE] UI CHANNEL HANDLES:");

    let channels: any = null;
    try {
        channels = GetUIChannels(fixtureHandle, true);
    }
    catch (err) {
        channels = null;
    }

    if (channels === null || channels === undefined) {
        Echo("[ABE] GetUIChannels(1001, true) returned NIL");
        Echo("[ABE] =======================================");
        return;
    }

    let channelCount = 0;
    for (const key in channels) {
        const channel = channels[key];
        if (channel === null || channel === undefined) continue;
        channelCount++;

        Echo("[ABE] UI CHANNEL #" + String(key));

        try {
            const dump = channel.Dump;
            if (typeof dump === "function") {
                dump.call(channel);
            } else {
                Echo("[ABE]   UIChannel has no Dump() method");
            }
        }
        catch (err) {
            Echo("[ABE]   UIChannel Dump() failed");
        }

        try {
            Echo("[ABE]   INDEX=" + String(channel.INDEX));
        }
        catch (err) {
            // ignore
        }
        try {
            Echo("[ABE]   ATTRIBUTE=" + String(channel.ATTRIBUTE));
        }
        catch (err) {
            // ignore
        }
        try {
            Echo("[ABE]   SUBATTRIBUTE=" + String(channel.SUBATTRIBUTE));
        }
        catch (err) {
            // ignore
        }
        try {
            Echo("[ABE]   NAME=" + String(channel.NAME));
        }
        catch (err) {
            // ignore
        }
        try {
            Echo("[ABE]   CHANNELSET=" + String(channel.CHANNELSET));
        }
        catch (err) {
            // ignore
        }
    }

    Echo("[ABE] ---------------------------------------");
    Echo("[ABE] UI CHANNEL COUNT=" + String(channelCount));
    Echo("[ABE] GOBO CHANNEL DEBUG COMPLETE");
    Echo("[ABE] =======================================");
}

/**
 * Execution is kept separate and is intentionally not used by debug 7.
 * It will only be enabled after the exact generated content is verified.
 */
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
