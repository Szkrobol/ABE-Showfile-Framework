import {
    ABEPresetCaptureStep,
} from "./Types";


export interface ABEPresetExecutionResult {
    executed: number;
    failed: number;
}


function ExecuteCommand(command: string): boolean {
    const trimmed = command.trim();
    if (trimmed === "") return true;

    try {
        Cmd(trimmed);
        Echo("OK:" + trimmed);
        return true;
    }
    catch (err) {
        Echo("[ABE] PRESET CMD ERROR -> " + trimmed);
        return false;
    }
}


function ExecuteCommandString(commandSequence: string): boolean {
    const commands = commandSequence.split(";");

    for (let i = 0; i < commands.length; i++) {
        if (!ExecuteCommand(commands[i])) return false;
    }

    return true;
}


function ExecuteCommandList(commands: string[]): boolean {
    for (let i = 0; i < commands.length; i++) {
        if (!ExecuteCommand(commands[i])) return false;
    }

    return true;
}


function ExecuteFixtureValues(values: { fixtureNumber: number; pan: number; tilt: number }[]): boolean {
    for (let i = 0; i < values.length; i++) {
        const value = values[i];

        try {
            Cmd("Fixture " + value.fixtureNumber);
            Echo("OK:Fixture " + value.fixtureNumber);

            Cmd('Attribute "Pan" At ' + value.pan);
            Echo('OK:Attribute "Pan" At ' + value.pan);

            Cmd('Attribute "Tilt" At ' + value.tilt);
            Echo('OK:Attribute "Tilt" At ' + value.tilt);
        }
        catch (err) {
            Echo("[ABE] PRESET FIXTURE VALUE ERROR -> " + value.fixtureNumber);
            return false;
        }
    }

    return true;
}


function ExecuteCommandSequence(commandSequence: string | string[]): boolean {
    if (typeof commandSequence === "string") {
        return ExecuteCommandString(commandSequence);
    }

    return ExecuteCommandList(commandSequence);
}


export function ExecutePresetCapturePlan(
    steps: ABEPresetCaptureStep[],
): ABEPresetExecutionResult {
    let executed = 0;
    let failed = 0;

    for (let i = 0; i < steps.length; i++) {
        const step = steps[i];

        Echo("[ABE] PRESET BUILD -> " + step.name);

        if (!ExecuteCommandSequence(step.clearCommand)) {
            failed++;
            continue;
        }

        if (!ExecuteCommandSequence(step.selectionCommand)) {
            failed++;
            ExecuteCommandSequence(step.clearCommand);
            continue;
        }

        if (step.fixtureValues !== undefined) {
            if (!ExecuteFixtureValues(step.fixtureValues)) {
                failed++;
                ExecuteCommandSequence(step.clearCommand);
                continue;
            }
        }
        else if (step.valueCommand !== undefined) {
            if (!ExecuteCommandSequence(step.valueCommand)) {
                failed++;
                ExecuteCommandSequence(step.clearCommand);
                continue;
            }
        }

        if (step.finalSelectionCommand !== undefined) {
            if (!ExecuteCommandSequence(step.finalSelectionCommand)) {
                failed++;
                ExecuteCommandSequence(step.clearCommand);
                continue;
            }
        }

        if (!ExecuteCommandSequence(step.storeCommand)) {
            failed++;
            ExecuteCommandSequence(step.clearCommand);
            continue;
        }

        ExecuteCommandSequence(step.clearCommand);
        executed++;
    }

    return {
        executed,
        failed,
    };
}
