import {
    ABEPresetCaptureStep,
} from "./Types";


export interface ABEPresetExecutionResult {
    executed: number;
    failed: number;
}


/** Execute exactly one complete MA3 command in one Cmd() call. */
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


/**
 * Execute a command sequence.
 *
 * Arrays are the preferred form for generated commands: every complete MA3
 * command is passed directly to Cmd() without semicolon parsing.
 * Legacy string sequences remain supported for existing builders.
 */
function ExecuteCommandSequence(commandSequence: string | string[]): boolean {
    if (Array.isArray(commandSequence)) {
        for (let i = 0; i < commandSequence.length; i++) {
            if (!ExecuteCommand(commandSequence[i])) return false;
        }
        return true;
    }

    const commands = commandSequence.split(";");
    for (let i = 0; i < commands.length; i++) {
        if (!ExecuteCommand(commands[i])) return false;
    }

    return true;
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

        if (
            step.valueCommand !== undefined &&
            !ExecuteCommandSequence(step.valueCommand)
        ) {
            failed++;
            ExecuteCommandSequence(step.clearCommand);
            continue;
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
