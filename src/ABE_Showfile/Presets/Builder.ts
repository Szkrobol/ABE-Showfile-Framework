import {
    ABEPresetCaptureStep,
} from "./Types";


export interface ABEPresetExecutionResult {
    executed: number;
    failed: number;
}


function ExecuteCommand(command: string): boolean {
    try {
        Cmd(command);
        return true;
    }
    catch (err) {
        Echo("[ABE] PRESET CMD ERROR -> " + command);
        return false;
    }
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

        if (!ExecuteCommand(step.clearCommand)) {
            failed++;
            continue;
        }

        if (!ExecuteCommand(step.selectionCommand)) {
            failed++;
            ExecuteCommand(step.clearCommand);
            continue;
        }

        if (
            step.valueCommand !== undefined &&
            !ExecuteCommand(step.valueCommand)
        ) {
            failed++;
            ExecuteCommand(step.clearCommand);
            continue;
        }

        if (!ExecuteCommand(step.storeCommand)) {
            failed++;
            ExecuteCommand(step.clearCommand);
            continue;
        }

        ExecuteCommand(step.clearCommand);
        executed++;
    }

    return {
        executed,
        failed,
    };
}
