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
 * Position generation is intentionally declarative at this stage.
 *
 * ABE must not hard-code PAN/TILT values for fixture models. Different
 * fixtures and different rig orientations need different physical values.
 * The next layer will resolve these targets using the rig/3D position data
 * and then write the resulting programmer values before storing the preset.
 *
 * The important part here is that the semantic preset set is now fixed and
 * can be consumed by the same engine for any discovered moving-head type.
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
            ' \" /Overwrite /NoConfirmation',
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
