import { ABEFixture } from "../Fixtures/Types";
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
