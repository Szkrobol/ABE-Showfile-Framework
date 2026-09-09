import {
    ABEFixture,
} from "../Fixtures/Types";
import {
    ABEPresetBuildResult,
    ABEPresetDefinition,
    ABEPresetPlan,
} from "./Types";
import {
    GetPositionDefinitions,
} from "./Definitions";
import {
    GetZonePresetNumber,
} from "./Numbers";
import {
    ABEPositionCaptureStep,
    BuildPositionCaptureStep,
} from "./Position";
import {
    ABEDimmerCaptureStep,
} from "./Types";
import {
    BuildDimmerCapturePlan,
} from "./Dimmer";
import {
    ABEPresetExecutionResult,
    ExecutePresetCapturePlan,
} from "./Builder";


export function BuildPresetPlan(
    fixture: ABEFixture,
): ABEPresetPlan {

    const definitions: ABEPresetDefinition[] =
        GetPositionDefinitions(fixture);

    return {
        fixture,
        definitions,
    };
}


export function GetPresetNumber(
    fixture: ABEFixture,
    definition: ABEPresetDefinition,
): number {
    return GetZonePresetNumber(
        fixture.zone,
        definition.offset,
    );
}


export function PreparePresetBuild(
    fixture: ABEFixture,
): ABEPresetBuildResult {

    const plan =
        BuildPresetPlan(fixture);

    const presetNumbers: number[] = [];

    for (let i = 0; i < plan.definitions.length; i++) {
        const definition = plan.definitions[i];

        if (!definition.enabled) {
            continue;
        }

        presetNumbers.push(
            GetPresetNumber(fixture, definition),
        );
    }

    return {
        fixtureNumber: fixture.number,
        presetNumbers,
        created: 0,
    };
}


export function BuildPositionCapturePlan(
    fixture: ABEFixture,
): ABEPositionCaptureStep[] {

    const plan =
        BuildPresetPlan(fixture);

    const steps: ABEPositionCaptureStep[] = [];

    for (let i = 0; i < plan.definitions.length; i++) {
        const definition = plan.definitions[i];

        if (!definition.enabled) {
            continue;
        }

        steps.push(
            BuildPositionCaptureStep(
                fixture,
                definition,
                GetPresetNumber(fixture, definition),
            ),
        );
    }

    return steps;
}


export function BuildDimmerPresetPlan(
    fixture: ABEFixture,
): ABEDimmerCaptureStep[] {
    return BuildDimmerCapturePlan(fixture);
}


export function ExecuteDimmerPresetBuild(
    fixture: ABEFixture,
): ABEPresetExecutionResult {
    const steps = BuildDimmerPresetPlan(fixture);

    Echo(
        "[ABE] EXECUTE DIMMER PRESETS -> " +
        fixture.name +
        " / " + String(steps.length) + " steps",
    );

    return ExecutePresetCapturePlan(steps);
}


export function ReportPresetPlan(
    fixture: ABEFixture,
): void {

    const plan =
        BuildPresetPlan(fixture);

    Echo("[ABE] PRESET PLAN -> " + fixture.name);

    for (let i = 0; i < plan.definitions.length; i++) {
        const definition = plan.definitions[i];

        Echo(
            "[ABE]   " +
            definition.category +
            " / " +
            definition.name +
            " -> " +
            String(GetPresetNumber(fixture, definition)),
        );
    }
}


export function ReportPositionCapturePlan(
    fixture: ABEFixture,
): void {

    const steps =
        BuildPositionCapturePlan(fixture);

    Echo("[ABE] POSITION CAPTURE PLAN -> " + fixture.name);

    for (let i = 0; i < steps.length; i++) {
        const step = steps[i];

        Echo(
            "[ABE]   " + step.name +
            " -> " + step.storeCommand,
        );
    }
}
