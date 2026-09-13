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

/**
 * Read-only MA3 probe.
 *
 * GetUIChannels() exposes the UI channels, but ChannelSet is not a direct
 * UIChannel property. The useful MA3 object is the ChannelFunction returned
 * by GetChannelFunction(UIChannelIndex, AttributeIndex).
 *
 * IMPORTANT: Dump is an Object API function. With TypeScriptToLua we call the
 * object function explicitly with the handle as its first argument. This is
 * equivalent to MA3's documented `channelFunction:Dump()` call.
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
        if (GetPatchedFixtureNumber(child) === 1001) {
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
    Echo("[ABE] GOBO CHANNEL FUNCTION / CHANNELSET DEBUG");
    Echo("[ABE] =======================================");
    Echo("[ABE] FIXTURE: 1001 " + String(name));
    Echo("[ABE] IMPORTANT: READ ONLY - NOTHING IS WRITTEN");
    Echo("[ABE] ---------------------------------------");

    const channels: any = GetUIChannels(fixtureHandle, true);
    if (channels === null || channels === undefined) {
        Echo("[ABE] GetUIChannels(1001, true) returned NIL");
        return;
    }

    let inspected = 0;

    for (const key in channels) {
        const channel: any = channels[key];
        if (channel === null || channel === undefined) continue;

        const subattribute = String(channel.SUBATTRIBUTE);
        if (subattribute !== "Gobo1" && subattribute !== "Gobo2") continue;

        inspected++;
        const uiIndexRaw: any = channel.INDEX;
        const uiIndex = typeof uiIndexRaw === "number" ? uiIndexRaw - 1 : null;

        Echo("[ABE] ---------------------------------------");
        Echo("[ABE] GOBO UI CHANNEL #" + String(key));
        Echo("[ABE]   SUBATTRIBUTE=" + subattribute);
        Echo("[ABE]   UI CHANNEL INDEX(raw)=" + String(uiIndexRaw));
        Echo("[ABE]   UI CHANNEL INDEX(api)=" + String(uiIndex));

        if (uiIndex === null) {
            Echo("[ABE]   ERROR: invalid UI channel index");
        } else {
            let attributeIndex: any = null;
            try {
                attributeIndex = GetAttributeIndex(subattribute);
            }
            catch (err) {
                attributeIndex = null;
            }

            Echo("[ABE]   ATTRIBUTE INDEX=" + String(attributeIndex));

            if (attributeIndex === null || attributeIndex === undefined) {
                Echo("[ABE]   ERROR: GetAttributeIndex failed");
            } else {
                let functionIndex: any = null;
                try {
                    functionIndex = GetChannelFunctionIndex(uiIndex, attributeIndex);
                }
                catch (err) {
                    functionIndex = null;
                }

                Echo("[ABE]   CHANNEL FUNCTION INDEX=" + String(functionIndex));

                let channelFunction: any = null;
                try {
                    channelFunction = GetChannelFunction(uiIndex, attributeIndex);
                }
                catch (err) {
                    channelFunction = null;
                }

                if (channelFunction === null || channelFunction === undefined) {
                    Echo("[ABE]   ERROR: GetChannelFunction returned NIL");
                } else {
                    Echo("[ABE]   CHANNEL FUNCTION DUMP:");
                    try {
                        channelFunction.Dump(channelFunction);
                    }
                    catch (err) {
                        Echo("[ABE]   Dump(channelFunction) failed: " + String(err));
                    }

                    Echo("[ABE]   CHANNEL SET CHILDREN:");
                    let channelSets: any[] = [];
                    let childrenOk = true;
                    try {
                        channelSets = GetObjectChildren(channelFunction);
                    }
                    catch (err) {
                        childrenOk = false;
                        Echo("[ABE]     GetObjectChildren(ChannelFunction) failed: " + String(err));
                    }

                    if (childrenOk) {
                        Echo("[ABE]     COUNT=" + String(channelSets.length));

                        for (let setIndex = 0; setIndex < channelSets.length; setIndex++) {
                            const channelSet: any = channelSets[setIndex];
                            if (channelSet !== null && channelSet !== undefined) {
                                Echo("[ABE]     CHANNEL SET #" + String(setIndex + 1));
                                try {
                                    channelSet.Dump(channelSet);
                                }
                                catch (err) {
                                    Echo("[ABE]       Dump(ChannelSet) failed: " + String(err));
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    Echo("[ABE] ---------------------------------------");
    Echo("[ABE] GOBO CHANNEL FUNCTION DEBUG COMPLETE");
    Echo("[ABE] INSPECTED GOBO CHANNELS=" + String(inspected));
    Echo("[ABE] =======================================");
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
