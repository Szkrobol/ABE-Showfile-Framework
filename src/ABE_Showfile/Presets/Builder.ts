import {
    ABEPresetCaptureStep,
} from "./Types";


export interface ABEPresetExecutionResult {
    executed: number;
    failed: number;
}


/**
 * Execute one MA3 command.
 *
 * MA3 Cmd() does not reliably execute a complete semicolon-separated
 * command sequence as one call. Keep command sequencing in ABE explicit
 * so every selection/value/store command is actually sent to MA3.
 */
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
 * Execute an ABE command sequence one MA3 command at a time.
 * ABE builders may still return convenient semicolon-separated strings,
 * but the executor is responsible for splitting them before Cmd().
 */
function ExecuteCommandSequence(commandSequence: string): boolean {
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

        Echo(
            "[ABE] PRESET BUILD -> " +
            step.name,
        );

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
