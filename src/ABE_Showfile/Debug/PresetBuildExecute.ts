import { ABEDiscoveredPatch } from "../Fixtures/Discovery";
import { BuildBeamCapturePlan } from "../Presets/Beam";
import { BuildFocusCapturePlan } from "../Presets/Focus";
import { BuildGoboPresetPlan, BuildGoboRotationPresetPlan, ExecuteGoboPresetBuild } from "../Presets/Gobo";
import { ExecutePresetCapturePlan } from "../Presets/Builder";
import { ABEPresetCaptureStep } from "../Presets/Types";
import {
    GetPresetNumberFromStoreCommand,
    RegisterBeamPresetPlan,
    RegisterGoboPresetPlan,
    RegisterGoboRotationPresetPlan,
} from "../Presets/Registration";

/* Moved to Presets/Registration.ts (production code must not depend on Debug/); re-exported for old imports. */
export {
    GetPresetNumberFromStoreCommand,
    RegisterBeamPresetPlan,
    RegisterGoboPresetPlan,
    RegisterGoboRotationPresetPlan,
};

export function TestFocusPresetBuildExecute(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] FOCUS PRESET BUILD EXECUTE");
    Echo("[ABE] =======================================");
    Cmd("ClearAll");
    let totalCreated = 0;
    let totalFailed = 0;
    for (let z = 0; z < discovery.zones.length; z++) {
        const zone = discovery.zones[z];
        if (zone.fixtures.length === 0) continue;
        const fixture = zone.fixtures[0];
        const steps = BuildFocusCapturePlan(fixture);
        const result = ExecutePresetCapturePlan(steps);
        totalCreated += result.executed;
        totalFailed += result.failed;
    }
    Cmd("ClearAll");
    Echo("[ABE] =======================================");
    Echo("[ABE] FOCUS BUILD COMPLETE -> created=" + String(totalCreated) + " failed=" + String(totalFailed));
    Echo("[ABE] =======================================");
}

export function TestZoomPresetBuildExecute(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] ZOOM PRESET BUILD EXECUTE");
    Echo("[ABE] =======================================");
    Echo("[ABE] ONLY ZOOM PRESETS ARE WRITTEN; FOCUS PLACEHOLDERS ARE SKIPPED");
    Cmd("ClearAll");
    let totalCreated = 0;
    let totalFailed = 0;
    for (let z = 0; z < discovery.zones.length; z++) {
        const zone = discovery.zones[z];
        if (zone.fixtures.length === 0) continue;
        const fixture = zone.fixtures[0];
        const allSteps = BuildFocusCapturePlan(fixture);
        const zoomSteps: ABEPresetCaptureStep[] = [];
        for (let i = 0; i < allSteps.length; i++) {
            if (allSteps[i].key.indexOf("ZOOM_") === 0) zoomSteps.push(allSteps[i]);
        }
        const result = ExecutePresetCapturePlan(zoomSteps);
        totalCreated += result.executed;
        totalFailed += result.failed;
    }
    Cmd("ClearAll");
    Echo("[ABE] =======================================");
    Echo("[ABE] ZOOM BUILD COMPLETE -> created=" + String(totalCreated) + " failed=" + String(totalFailed));
    Echo("[ABE] =======================================");
}

export function TestFocusPlaceholderBuildExecute(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] FOCUS PLACEHOLDER BUILD EXECUTE");
    Echo("[ABE] =======================================");
    Echo("[ABE] ONLY EMPTY FOCUS PLACEHOLDERS ARE WRITTEN");
    Cmd("ClearAll");
    let totalCreated = 0;
    let totalFailed = 0;
    for (let z = 0; z < discovery.zones.length; z++) {
        const zone = discovery.zones[z];
        if (zone.fixtures.length === 0) continue;
        const fixture = zone.fixtures[0];
        const allSteps = BuildFocusCapturePlan(fixture);
        const focusSteps: ABEPresetCaptureStep[] = [];
        for (let i = 0; i < allSteps.length; i++) {
            if (allSteps[i].key.indexOf("FOCUS_") === 0) focusSteps.push(allSteps[i]);
        }
        const result = ExecutePresetCapturePlan(focusSteps);
        totalCreated += result.executed;
        totalFailed += result.failed;
    }
    Cmd("ClearAll");
    Echo("[ABE] =======================================");
    Echo("[ABE] FOCUS PLACEHOLDER BUILD COMPLETE -> created=" + String(totalCreated) + " failed=" + String(totalFailed));
    Echo("[ABE] =======================================");
}

export function TestBeamPresetBuildExecute(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] BEAM PRESET BUILD EXECUTE - ALL ZONES");
    Echo("[ABE] =======================================");
    Echo("[ABE] REAL STORE BUILD - FIRST FIXTURE OF EACH ZONE");
    Echo("[ABE] ONE PRESET SET PER FIXTURE TYPE / ZONE");
    Cmd("ClearAll");
    let totalCreated = 0;
    let totalFailed = 0;
    let totalPlanned = 0;

    for (let z = 0; z < discovery.zones.length; z++) {
        const zone = discovery.zones[z];
        if (zone.fixtures.length === 0) continue;

        const fixture = zone.fixtures[0];
        const steps = BuildBeamCapturePlan(fixture);
        if (steps.length === 0) continue;

        Echo("[ABE] ---------------------------------------");
        Echo("[ABE] ZONE=" + zone.zone.key + " FIXTURE=" + String(fixture.number) + " " + fixture.name);
        Echo("[ABE] BEAM STEPS=" + String(steps.length));

        const result = ExecutePresetCapturePlan(steps);
        totalPlanned += steps.length;
        totalCreated += result.executed;
        totalFailed += result.failed;

        Echo("[ABE] RESULT -> created=" + String(result.executed) + " failed=" + String(result.failed));
    }

    RegisterBeamPresetPlan(discovery);
    Cmd("ClearAll");
    Echo("[ABE] =======================================");
    Echo("[ABE] BEAM BUILD COMPLETE");
    Echo("[ABE] planned=" + String(totalPlanned) + " created=" + String(totalCreated) + " failed=" + String(totalFailed));
    Echo("[ABE] REGISTRY UPDATED");
    Echo("[ABE] =======================================");
}

export function TestGoboPresetBuildExecute(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] GOBO PRESET BUILD EXECUTE");
    Echo("[ABE] =======================================");
    Cmd("ClearAll");
    let totalCreated = 0;
    let totalFailed = 0;
    for (let z = 0; z < discovery.zones.length; z++) {
        const zone = discovery.zones[z];
        if (zone.fixtures.length === 0) continue;
        const fixture = zone.fixtures[0];
        const steps = BuildGoboPresetPlan(fixture);
        const created = ExecuteGoboPresetBuild(fixture);
        totalCreated += created;
    }
    RegisterGoboPresetPlan(discovery);
    Cmd("ClearAll");
    Echo("[ABE] =======================================");
    Echo("[ABE] GOBO BUILD COMPLETE -> created=" + String(totalCreated) + " failed=" + String(totalFailed));
    Echo("[ABE] REGISTRY UPDATED");
    Echo("[ABE] =======================================");
}

export function TestGoboRotationPlaceholderBuild(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] GOBO ROTATION PLACEHOLDER BUILD");
    Echo("[ABE] =======================================");
    Cmd("ClearAll");
    let totalCreated = 0;
    let totalFailed = 0;
    for (let z = 0; z < discovery.zones.length; z++) {
        const zone = discovery.zones[z];
        if (zone.fixtures.length === 0) continue;
        const fixture = zone.fixtures[0];
        const steps = BuildGoboRotationPresetPlan(fixture);
        for (let i = 0; i < steps.length; i++) {
            const step = steps[i];
            Cmd(step.selectionCommand);
            if (step.valueCommand.length > 0) Cmd(step.valueCommand);
            Cmd(step.storeCommand);
            totalCreated++;
        }
    }
    RegisterGoboRotationPresetPlan(discovery);
    Cmd("ClearAll");
    Echo("[ABE] =======================================");
    Echo("[ABE] GOBO ROTATION PLACEHOLDER BUILD COMPLETE -> created=" + String(totalCreated));
    Echo("[ABE] REGISTRY UPDATED");
    Echo("[ABE] =======================================");
}
