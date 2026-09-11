import { ABEFixture } from "../Fixtures/Types";
import { ABEPresetBuildResult, ABEPresetDefinition, ABEPresetPlan, ABEDimmerCaptureStep } from "./Types";
import { GetPositionDefinitions } from "./Definitions";
import { GetGlobalPositionPresetNumber, GetZonePresetNumber } from "./Numbers";
import { ABEPositionCaptureStep, BuildPositionCaptureStep, BuildReferencePositionCaptureStep } from "./Position";
import { BuildDimmerCapturePlan } from "./Dimmer";
import { ABEPresetExecutionResult, ExecutePresetCapturePlan } from "./Builder";
import { ResolvePositionPreset } from "./PositionResolver";

export function BuildPresetPlan(fixture: ABEFixture): ABEPresetPlan {
    const definitions: ABEPresetDefinition[] = GetPositionDefinitions(fixture);
    return { fixture, definitions };
}

export function GetPresetNumber(fixture: ABEFixture, definition: ABEPresetDefinition): number {
    if (definition.category === "POSITION") return GetGlobalPositionPresetNumber(definition.offset);
    return GetZonePresetNumber(fixture.zone, definition.offset);
}

export function PreparePresetBuild(fixture: ABEFixture): ABEPresetBuildResult {
    const plan = BuildPresetPlan(fixture);
    const presetNumbers: number[] = [];
    for (let i = 0; i < plan.definitions.length; i++) {
        const definition = plan.definitions[i];
        if (definition.enabled) presetNumbers.push(GetPresetNumber(fixture, definition));
    }
    return { fixtureNumber: fixture.number, presetNumbers, created: 0 };
}

export function BuildPositionCapturePlan(fixture: ABEFixture): ABEPositionCaptureStep[] {
    const plan = BuildPresetPlan(fixture);
    const steps: ABEPositionCaptureStep[] = [];
    for (let i = 0; i < plan.definitions.length; i++) {
        const definition = plan.definitions[i];
        if (definition.enabled) steps.push(BuildPositionCaptureStep(fixture, definition, GetPresetNumber(fixture, definition)));
    }
    return steps;
}

/**
 * Build automatic global position presets from the three showfile-wide
 * reference presets. Each zone contributes its fixture-specific values to the
 * same global preset number.
 */
export function BuildReferencePositionCapturePlan(fixtures: ABEFixture[]): ABEPositionCaptureStep[] {
    const steps: ABEPositionCaptureStep[] = [];
    if (fixtures.length === 0) return steps;

    const definitions = GetPositionDefinitions(fixtures[0]);
    for (let d = 0; d < definitions.length; d++) {
        const definition = definitions[d];
        if (!definition.enabled) continue;

        const targets = ResolvePositionPreset(fixtures, definition.key);
        steps.push(
            BuildReferencePositionCaptureStep(
                fixtures,
                definition,
                GetGlobalPositionPresetNumber(definition.offset),
                targets,
            ),
        );
    }

    return steps;
}

export function ExecuteReferencePositionPresetBuild(fixtures: ABEFixture[]): ABEPresetExecutionResult {
    const steps = BuildReferencePositionCapturePlan(fixtures);
    Echo("[ABE] EXECUTE GLOBAL POSITION PRESETS -> " + String(fixtures.length) + " fixtures / " + String(steps.length) + " steps");
    return ExecutePresetCapturePlan(steps);
}

export function ExecutePositionPresetBuild(fixture: ABEFixture): ABEPresetExecutionResult {
    const steps = BuildPositionCapturePlan(fixture);
    Echo("[ABE] EXECUTE POSITION PRESETS -> " + fixture.name + " / " + String(steps.length) + " steps");
    return ExecutePresetCapturePlan(steps);
}

export function BuildDimmerPresetPlan(fixture: ABEFixture): ABEDimmerCaptureStep[] {
    return BuildDimmerCapturePlan(fixture);
}

export function ExecuteDimmerPresetBuild(fixture: ABEFixture): ABEPresetExecutionResult {
    const steps = BuildDimmerPresetPlan(fixture);
    Echo("[ABE] EXECUTE DIMMER PRESETS -> " + fixture.name + " / " + String(steps.length) + " steps");
    return ExecutePresetCapturePlan(steps);
}

export function ReportPresetPlan(fixture: ABEFixture): void {
    const plan = BuildPresetPlan(fixture);
    Echo("[ABE] PRESET PLAN -> " + fixture.name);
    for (let i = 0; i < plan.definitions.length; i++) {
        const definition = plan.definitions[i];
        Echo("[ABE]   " + definition.category + " / " + definition.name + " -> " + String(GetPresetNumber(fixture, definition)));
    }
}

export function ReportPositionCapturePlan(fixture: ABEFixture): void {
    const steps = BuildPositionCapturePlan(fixture);
    Echo("[ABE] POSITION CAPTURE PLAN -> " + fixture.name);
    for (let i = 0; i < steps.length; i++) Echo("[ABE]   " + steps[i].name + " -> " + steps[i].storeCommand);
}
