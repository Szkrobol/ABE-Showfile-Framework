import {
    ABEFixture,
} from "../Fixtures/Types";
import {
    ABEPresetDefinition,
} from "./Types";


export type ABEPositionMode =
    "ABSOLUTE" |
    "ALIGN" |
    "MAGIC" |
    "MANUAL";


export type ABEPositionAlign =
    "OFF" |
    "LEFT" |
    "RIGHT" |
    "CENTER" |
    "OUTER" |
    "INNER";


export interface ABEPositionTarget {
    key: string;
    name: string;
    mode: ABEPositionMode;
    align: ABEPositionAlign;
    requiresUserRange: boolean;
}


export interface ABEPositionPlan {
    fixture: ABEFixture;
    targets: ABEPositionTarget[];
    definitions: ABEPresetDefinition[];
}


export interface ABEPositionPresetCommand {
    fixtureSelection: string;
    storeCommand: string;
}


export interface ABEPositionCaptureStep {
    key: string;
    name: string;
    selectionCommand: string;
    storeCommand: string;
    clearCommand: string;
}


function CreateTarget(
    key: string,
    name: string,
    mode: ABEPositionMode,
    align: ABEPositionAlign,
    requiresUserRange: boolean,
): ABEPositionTarget {
    return {
        key,
        name,
        mode,
        align,
        requiresUserRange,
    };
}


function EscapeCommandString(value: string): string {
    let result = "";

    for (let i = 0; i < value.length; i++) {
        const character = value.charAt(i);

        if (character === "\\") {
            result += "\\\\";
        }
        else if (character === '"') {
            result += '\\"';
        }
        else {
            result += character;
        }
    }

    return result;
}


/*
 * Position generation is intentionally declarative.
 *
 * ABE must not hard-code PAN/TILT values for fixture models. Different
 * fixtures and different rig orientations need different physical values.
 *
 * The first implementation therefore treats the position presets as
 * semantic targets. A later resolver can calculate actual values from the
 * rig/3D data without changing the preset definitions themselves.
 */
export function GetPositionTargets(): ABEPositionTarget[] {
    return [
        CreateTarget("DOWN", "DOWN", "ABSOLUTE", "OFF", true),
        CreateTarget("MID", "MID", "ABSOLUTE", "OFF", true),
        CreateTarget("UP", "UP", "ABSOLUTE", "OFF", true),
        CreateTarget("FAN_IN", "FAN IN", "ALIGN", "INNER", true),
        CreateTarget("FAN_OUT", "FAN OUT", "ALIGN", "OUTER", true),
        CreateTarget("CENTER", "CENTER", "ALIGN", "CENTER", true),
        CreateTarget("X", "X", "ALIGN", "OUTER", true),
        CreateTarget("FAN_3", "3 FAN", "MAGIC", "CENTER", true),
        CreateTarget("SOLO_1", "SOLO 1", "MANUAL", "OFF", true),
        CreateTarget("SOLO_2", "SOLO 2", "MANUAL", "OFF", true),
    ];
}


export function BuildPositionPlan(
    fixture: ABEFixture,
    definitions: ABEPresetDefinition[],
): ABEPositionPlan {
    return {
        fixture,
        targets: GetPositionTargets(),
        definitions,
    };
}


export function BuildPositionPresetCommand(
    fixture: ABEFixture,
    definition: ABEPresetDefinition,
    presetNumber: number,
): ABEPositionPresetCommand {
    return {
        fixtureSelection: "Fixture " + String(fixture.number),
        storeCommand:
            "Store Preset 2." + String(presetNumber) +
            ' \"' + EscapeCommandString(definition.name) +
            '\" /Overwrite /NoConfirmation',
    };
}


/*
 * Capture workflow:
 *
 * The plugin can select the physical fixture master and store the current
 * programmer position into a semantic preset. This is deliberately separate
 * from automatic position calculation: storing the programmer state is safe
 * for every moving-head model and does not invent PAN/TILT values.
 */
export function BuildPositionCaptureStep(
    fixture: ABEFixture,
    definition: ABEPresetDefinition,
    presetNumber: number,
): ABEPositionCaptureStep {
    return {
        key: definition.key,
        name: definition.name,
        selectionCommand: "ClearAll; Group " + String(fixture.zone.start + 3),
        storeCommand:
            "Store Preset 2." + String(presetNumber) +
            ' \"' + EscapeCommandString(definition.name) +
            '\" /Overwrite /NoConfirmation',
        clearCommand: "ClearAll",
    };
}


export function ReportPositionPlan(
    plan: ABEPositionPlan,
): void {
    Echo("[ABE] POSITION ENGINE -> " + plan.fixture.name);

    for (let i = 0; i < plan.targets.length; i++) {
        const target = plan.targets[i];

        Echo(
            "[ABE]   " + target.name +
            "  mode=" + target.mode +
            "  align=" + target.align +
            "  range=" + String(target.requiresUserRange),
        );
    }
}
