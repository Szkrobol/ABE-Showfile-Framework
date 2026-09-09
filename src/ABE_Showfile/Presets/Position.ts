import {
    ABEFixture,
} from "../Fixtures/Types";
import {
    ABEPresetDefinition,
} from "./Types";


export interface ABEPositionTarget {
    key: string;
    name: string;
    panOffset: number;
    tiltOffset: number;
}


export interface ABEPositionPlan {
    fixture: ABEFixture;
    targets: ABEPositionTarget[];
    definitions: ABEPresetDefinition[];
}


function CreateTarget(
    key: string,
    name: string,
    panOffset: number,
    tiltOffset: number,
): ABEPositionTarget {
    return {
        key,
        name,
        panOffset,
        tiltOffset,
    };
}


/*
 * Position values are deliberately expressed as offsets from the fixture's
 * discovered/default orientation. The engine does not assume a particular
 * fixture model or a fixed DMX value.
 *
 * The actual orientation reference will be supplied by the rig/3D layer.
 */
export function GetPositionTargets(): ABEPositionTarget[] {
    return [
        CreateTarget("DOWN", "DOWN", 0, 0),
        CreateTarget("MID", "MID", 0, 0),
        CreateTarget("UP", "UP", 0, 0),
        CreateTarget("FAN_IN", "FAN IN", -1, 0),
        CreateTarget("FAN_OUT", "FAN OUT", 1, 0),
        CreateTarget("CENTER", "CENTER", 0, 0),
        CreateTarget("X", "X", 0, 0),
        CreateTarget("FAN_3", "3 FAN", 0, 0),
        CreateTarget("SOLO_1", "SOLO 1", 0, 0),
        CreateTarget("SOLO_2", "SOLO 2", 0, 0),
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


export function ReportPositionPlan(
    plan: ABEPositionPlan,
): void {
    Echo("[ABE] POSITION ENGINE -> " + plan.fixture.name);

    for (let i = 0; i < plan.targets.length; i++) {
        const target = plan.targets[i];

        Echo(
            "[ABE]   " + target.name +
            "  panOffset=" + String(target.panOffset) +
            "  tiltOffset=" + String(target.tiltOffset),
        );
    }
}
