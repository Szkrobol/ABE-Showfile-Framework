import { ABEDiscoveredPatch } from "../Fixtures/Discovery";
import { GetPositionDefinitions } from "../Presets/Definitions";
import { BuildReferencePositionCaptureStep } from "../Presets/Position";
import { GetGlobalPositionPresetNumber } from "../Presets/Numbers";
import { ExecutePresetCapturePlan } from "../Presets/Builder";
import { BuildAndCreatePositionMacro } from "../Presets/PositionMacro";

export function TestGlobalPositionBuildPlan(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] GLOBAL POSITION BUILD PLAN");
    Echo("[ABE] SELECTION: ZONE MASTER GROUP");
    Echo("[ABE] CALIBRATION: 1 STRAIGHT LOW / 2 STRAIGHT MID / 3 STRAIGHT HIGH / 11 CENTER MID");
    Echo("[ABE] =======================================");
    for (let z = 0; z < discovery.zones.length; z++) {
        const zone = discovery.zones[z];
        const fixtures = zone.fixtures;
        if (fixtures.length === 0) continue;
        const definitions = GetPositionDefinitions(fixtures[0]);
        for (let d = 0; d < definitions.length; d++) {
            const definition = definitions[d];
            if (!definition.enabled) continue;
            const presetNumber = GetGlobalPositionPresetNumber(definition.offset);
            if (presetNumber === 1 || presetNumber === 2 || presetNumber === 3 || presetNumber === 11) {
                Echo("[ABE] " + zone.zone.key + " -> " + definition.name + " = USER CALIBRATION / PRESERVE");
                continue;
            }
            const step = BuildReferencePositionCaptureStep(fixtures, definition, presetNumber);
            Echo("[ABE] " + zone.zone.key + " -> " + definition.name);
            Echo("[ABE]   SELECT: " + step.selectionCommand);
            Echo("[ABE]   VALUE: " + String(step.valueCommand));
            Echo("[ABE]   STORE: " + String(step.storeCommand));
        }
    }
    Cmd("ClearAll");
}

export function TestDerivedGlobalPositionBuildExecute(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] DERIVED GLOBAL POSITION BUILD EXECUTE");
    Echo("[ABE] SELECTION: ZONE MASTER GROUP");
    Echo("[ABE] KEEPING CALIBRATION PRESETS 1 / 2 / 3 / 11");
    Echo("[ABE] =======================================");
    Cmd("ClearAll");
    let totalExecuted = 0;
    let totalFailed = 0;
    for (let z = 0; z < discovery.zones.length; z++) {
        const zone = discovery.zones[z];
        const fixtures = zone.fixtures;
        if (fixtures.length === 0) continue;
        const definitions = GetPositionDefinitions(fixtures[0]);
        for (let d = 0; d < definitions.length; d++) {
            const definition = definitions[d];
            if (!definition.enabled) continue;
            const presetNumber = GetGlobalPositionPresetNumber(definition.offset);
            if (presetNumber === 1 || presetNumber === 2 || presetNumber === 3 || presetNumber === 11) continue;
            const step = BuildReferencePositionCaptureStep(fixtures, definition, presetNumber);
            const result = ExecutePresetCapturePlan([step]);
            totalExecuted += result.executed;
            totalFailed += result.failed;
        }
    }
    Cmd("ClearAll");
    Echo("[ABE] POSITION BUILD COMPLETE -> executed=" + String(totalExecuted) + " failed=" + String(totalFailed));
}

export function TestPositionMacroBuild(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] POSITION MACRO BUILD");
    BuildAndCreatePositionMacro(discovery);
}
