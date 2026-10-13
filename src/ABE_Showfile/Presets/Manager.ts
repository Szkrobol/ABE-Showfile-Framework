import { ABEFixture } from "../Fixtures/Types";
import { ABEPresetBuildResult, ABEPresetDefinition, ABEPresetPlan, ABEDimmerCaptureStep, ABEPresetCaptureStep } from "./Types";
import { GetPositionDefinitions } from "./Definitions";
import {
    GetGlobalPositionPresetNumber,
    GetZonePresetNumber,
    PRESET_POSITION_STRAIGHT_LOW,
    PRESET_POSITION_STRAIGHT_MID,
    PRESET_POSITION_STRAIGHT_UP,
    PRESET_POSITION_CENTER_MID,
} from "./Numbers";
import { ABEPositionCaptureStep, BuildPositionCaptureStep, BuildReferencePositionCaptureStep } from "./Position";
import { BuildDimmerCapturePlan, BuildGlobalDimmerCapturePlan } from "./Dimmer";
import { BuildBeamCapturePlan } from "./Beam";
import { ABEPresetExecutionResult, ExecutePresetCapturePlan } from "./Builder";
import { ResolvePositionPreset } from "./PositionResolver";

function IsPositionCalibrationPreset(number: number): boolean {
    return number === PRESET_POSITION_STRAIGHT_LOW ||
        number === PRESET_POSITION_STRAIGHT_MID ||
        number === PRESET_POSITION_STRAIGHT_UP ||
        number === PRESET_POSITION_CENTER_MID;
}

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
        if (!definition.enabled) continue;
        const presetNumber = GetPresetNumber(fixture, definition);
        if (IsPositionCalibrationPreset(presetNumber)) continue;
        steps.push(BuildPositionCaptureStep(fixture, definition, presetNumber));
    }
    return steps;
}

/**
 * Build derived GLOBAL position presets from the four direct calibration
 * presets: STRAIGHT LOW/MID/HIGH and CENTER MID.
 *
 * The calibration presets themselves are user-maintained per Zone Master Group
 * with /Merge and are never recreated here.
 */
export function BuildReferencePositionCapturePlan(fixtures: ABEFixture[]): ABEPositionCaptureStep[] {
    const steps: ABEPositionCaptureStep[] = [];
    if (fixtures.length === 0) return steps;

    const definitions = GetPositionDefinitions(fixtures[0]);
    for (let d = 0; d < definitions.length; d++) {
        const definition = definitions[d];
        if (!definition.enabled) continue;

        const presetNumber = GetGlobalPositionPresetNumber(definition.offset);
        if (IsPositionCalibrationPreset(presetNumber)) continue;

        const targets = ResolvePositionPreset(fixtures, definition.key);
        steps.push(
            BuildReferencePositionCaptureStep(
                fixtures,
                definition,
                presetNumber,
                targets,
            ),
        );
    }

    return steps;
}

export function ExecuteReferencePositionPresetBuild(fixtures: ABEFixture[]): ABEPresetExecutionResult {
    const steps = BuildReferencePositionCapturePlan(fixtures);
    Echo("[ABE] EXECUTE DERIVED GLOBAL POSITION PRESETS -> " + String(fixtures.length) + " fixtures / " + String(steps.length) + " steps");
    return ExecutePresetCapturePlan(steps);
}

export function ExecutePositionPresetBuild(fixture: ABEFixture): ABEPresetExecutionResult {
    const steps = BuildPositionCapturePlan(fixture);
    Echo("[ABE] EXECUTE POSITION PRESETS -> " + fixture.name + " / " + String(steps.length) + " derived steps");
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

/* Global, universal Dimmer presets 1.1 (OFF) .. 1.11 (FULL), merged from every zone. */
export function BuildGlobalDimmerPresetPlan(fixtures: ABEFixture[]): ABEDimmerCaptureStep[] {
    return BuildGlobalDimmerCapturePlan(fixtures);
}

export function ExecuteGlobalDimmerPresetBuild(fixtures: ABEFixture[]): ABEPresetExecutionResult {
    const steps = BuildGlobalDimmerPresetPlan(fixtures);
    Echo("[ABE] EXECUTE GLOBAL DIMMER PRESETS -> " + String(steps.length) + " steps");
    return ExecutePresetCapturePlan(steps);
}

export function BuildBeamPresetPlan(fixture: ABEFixture): ABEPresetCaptureStep[] {
    return BuildBeamCapturePlan(fixture);
}

export function ExecuteBeamPresetBuild(fixture: ABEFixture): ABEPresetExecutionResult {
    const steps = BuildBeamPresetPlan(fixture);
    Echo("[ABE] EXECUTE BEAM PRESETS -> " + fixture.name + " / " + String(steps.length) + " steps");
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
