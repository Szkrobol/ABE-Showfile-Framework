import { ABEFixture } from "../Fixtures/Types";
import { GetGoboPresetStart } from "./Numbers";

export interface ABEGoboBuildStep {
    fixtureNumber: number;
    fixtureName: string;
    presetStart: number;
    command: string;
}

/**
 * Gobo presets are generated from the fixture's own channel sets.
 * We deliberately do not hardcode wheel slot counts, wheel names, or
 * rotation speeds. grandMA3 already knows those values in the fixture type.
 */
export function BuildGoboAutoCreateStep(
    fixture: ABEFixture,
): ABEGoboBuildStep | null {
    if (!fixture.capabilities.gobo1 && !fixture.capabilities.gobo2) {
        return null;
    }

    const presetStart = GetGoboPresetStart(fixture.zone);
    const command =
        "AutoCreate Fixture " + String(fixture.number) +
        " At Preset 3." + String(presetStart) +
        " /ChannelSet /Overwrite /NoConfirmation";

    return {
        fixtureNumber: fixture.number,
        fixtureName: fixture.name,
        presetStart,
        command,
    };
}

export function BuildGoboPresetPlan(
    fixture: ABEFixture,
): ABEGoboBuildStep[] {
    const step = BuildGoboAutoCreateStep(fixture);
    if (step === null) return [];
    return [step];
}

export function ReportGoboPresetPlan(
    fixture: ABEFixture,
): void {
    const steps = BuildGoboPresetPlan(fixture);

    Echo("[ABE] GOBO PRESET PLAN -> " + fixture.name);

    if (steps.length === 0) {
        Echo("[ABE]   NO GOBO CAPABILITY");
        return;
    }

    for (let i = 0; i < steps.length; i++) {
        Echo(
            "[ABE]   AUTO-CREATE CHANNEL SETS -> " +
            steps[i].command,
        );
    }
}

export function ExecuteGoboPresetBuild(
    fixture: ABEFixture,
): number {
    const steps = BuildGoboPresetPlan(fixture);
    if (steps.length === 0) return 0;

    for (let i = 0; i < steps.length; i++) {
        Echo(
            "[ABE] GOBO BUILD -> " + fixture.name +
            " / " + steps[i].command,
        );
        Cmd(steps[i].command);
    }

    return steps.length;
}
