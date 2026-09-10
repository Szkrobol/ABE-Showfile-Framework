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


export function ExecutePresetCapturePlan(
    steps: ABEPresetCaptureStep[],
): ABEPresetExecutionResult {
    let executed = 0;
    let failed = 0;

    for (let i = 0; i < steps.length; i++) {
        const step = steps[i];

        Echo("[ABE] PRESET BUILD -> " + step.name);

        if (!ExecuteCommandString(step.clearCommand)) {
            failed++;
            continue;
        }

        if (!ExecuteCommandString(step.selectionCommand)) {
            failed++;
            ExecuteCommandString(step.clearCommand);
            continue;
        }

        if (step.valueCommand !== undefined) {
            if (typeof step.valueCommand === "string") {
                if (!ExecuteCommandString(step.valueCommand)) {
                    failed++;
                    ExecuteCommandString(step.clearCommand);
                    continue;
                }
            }
            else {
                if (!ExecuteCommandList(step.valueCommand)) {
                    failed++;
                    ExecuteCommandString(step.clearCommand);
                    continue;
                }
            }
        }

        if (!ExecuteCommandString(step.storeCommand)) {
            failed++;
            ExecuteCommandString(step.clearCommand);
            continue;
        }

        ExecuteCommandString(step.clearCommand);
        executed++;
    }

    return {
        executed,
        failed,
    };
}
