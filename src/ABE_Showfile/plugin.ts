import { DiscoverPatch, DebugSubfixtures, ABEDiscoveredPatch } from "./Fixtures/Discovery";
import { SetupConfigCallbacks } from "./Core/ConfigUI";
import { SetupGroupConfigCallbacks, ShowGroupConfigUI } from "./Groups/ConfigUI";
import { BuildGroups } from "./Groups/Manager";
import { BuildDimmerCapturePlan } from "./Presets/Dimmer";
import { BuildBeamCapturePlan, DebugPrismTrace, DebugPrismWheelMapping } from "./Presets/Beam";
import { BuildFocusCapturePlan, ReportFocusCapturePlan } from "./Presets/Focus";
import { BuildGoboPresetPlan, BuildGoboRotationPresetPlan, ReportGoboPresetPlan, DebugGoboChannelSetPlan, ExecuteGoboPresetBuild } from "./Presets/Gobo";
import { GetPositionDefinitions } from "./Presets/Definitions";
import { BuildReferencePositionCaptureStep } from "./Presets/Position";
import { GetGlobalPositionPresetNumber } from "./Presets/Numbers";
import { ExecutePresetCapturePlan } from "./Presets/Builder";
import { BuildAndCreatePositionMacro } from "./Presets/PositionMacro";
import { BuildRegistryId, DebugRegistry, RegisterObject } from "./Core/Registry";

function ReportDiscovery(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] DISCOVERY REPORT");
    Echo("[ABE] =======================================");
    for (let i = 0; i < discovery.zones.length; i++) {
        const zone = discovery.zones[i].zone;
        let cells = 0;
        for (let f = 0; f < discovery.zones[i].fixtures.length; f++) cells += discovery.zones[i].fixtures[f].subfixtureCount;
        Echo("[ABE] " + zone.key + " " + zone.name + " -> " + String(discovery.zones[i].fixtures.length) + " fixtures / " + String(cells) + " cells");
    }
    Echo("[ABE] TOTAL CELLS -> " + String(discovery.totalSubfixtures));
}

function TestDimmerPresetBuild(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] ================================");
    Echo("[ABE] DIMMER PRESET BUILD TEST");
    Echo("[ABE] ================================");
    for (let z = 0; z < discovery.zones.length; z++) {
        const fixtures = discovery.zones[z].fixtures;
        if (fixtures.length === 0) continue;
        const steps = BuildDimmerCapturePlan(fixtures[0]);
        for (let i = 0; i < steps.length; i++) {
            Echo("[ABE] " + discovery.zones[z].zone.key + " -> " + steps[i].name);
            Echo("[ABE]   STORE: " + steps[i].storeCommand);
        }
    }
}

function TestPrismWheelMapping(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] BMFL PRISM DEBUG");
    Echo("[ABE] =======================================");

    // Z02 is the BMFL test zone. We deliberately debug the first BMFL
    // instead of the first fixture in the patch, so the Wheel E structure
    // can be inspected without unrelated fixture data.
    for (let z = 0; z < discovery.zones.length; z++) {
        const zone = discovery.zones[z];
        if (zone.zone.key !== "Z02") continue;
        if (zone.fixtures.length === 0) {
            Echo("[ABE] Z02 HAS NO FIXTURES");
            return;
        }

        const fixture = zone.fixtures[0];
        Echo("[ABE] TARGET=" + fixture.name + " (" + String(fixture.number) + ")");

        // Full Wheel E / ChannelFunction / DMX mode trace.
        DebugPrismWheelMapping(fixture);
        return;
    }

    Echo("[ABE] Z02 NOT FOUND");
}

function TestBeamPresetBuild(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] BEAM PRESET PLAN / READ-ONLY TEST");
    Echo("[ABE] =======================================");
    Echo("[ABE] VALUES: ZOOM 0/50/100, FROST 0/100, PRISM 0/100");
    Echo("[ABE] ATTRIBUTE NAMES COME FROM DISCOVERY");
    Echo("[ABE] =======================================");

    let planned = 0;
    for (let z = 0; z < discovery.zones.length; z++) {
        const zone = discovery.zones[z];
        if (zone.fixtures.length === 0) continue;
        const fixture = zone.fixtures[0];
        const steps = BuildBeamCapturePlan(fixture);
        Echo("[ABE] " + zone.zone.key + " " + fixture.name + " -> " + String(steps.length) + " beam presets");
        for (let i = 0; i < steps.length; i++) {
            Echo("[ABE]   " + steps[i].name);
            Echo("[ABE]     VALUE: " + String(steps[i].valueCommand));
            Echo("[ABE]     STORE: " + String(steps[i].storeCommand));
        }
        planned += steps.length;
    }

    Echo("[ABE] =======================================");
    Echo("[ABE] BEAM PLAN COMPLETE -> write operations=" + String(planned));
    Echo("[ABE] NOTHING WAS WRITTEN TO THE SHOWFILE");
    Echo("[ABE] =======================================");
}

function TestFocusPresetBuild(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] FOCUS PRESET PLAN / READ-ONLY TEST");
    Echo("[ABE] =======================================");
    Echo("[ABE] ATTRIBUTE NAMES AND CHANNELSETS COME FROM DISCOVERY / MA3");
    Echo("[ABE] =======================================");

    let planned = 0;
    for (let z = 0; z < discovery.zones.length; z++) {
        const zone = discovery.zones[z];
        if (zone.fixtures.length === 0) continue;
        const fixture = zone.fixtures[0];
        ReportFocusCapturePlan(fixture);
        const steps = BuildFocusCapturePlan(fixture);
        planned += steps.length;
    }

    Echo("[ABE] =======================================");
    Echo("[ABE] FOCUS PLAN COMPLETE -> write operations=" + String(planned));
    Echo("[ABE] NOTHING WAS WRITTEN TO THE SHOWFILE");
    Echo("[ABE] =======================================");
}

function TestFocusPresetBuildExecute(discovery: ABEDiscoveredPatch): void {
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

function GetPresetNumberFromStoreCommand(command: string | string[]): string {
    const value = Array.isArray(command) ? (command.length > 0 ? command[0] : "") : command;
    const marker = "Store Preset ";
    const start = value.indexOf(marker);
    if (start < 0) return "";

    const valueStart = start + marker.length;
    const valueEnd = value.indexOf(" \"", valueStart);
    if (valueEnd < 0) return "";

    return value.substring(valueStart, valueEnd).trim();
}

function RegisterBeamPresetPlan(discovery: ABEDiscoveredPatch): void {
    for (let z = 0; z < discovery.zones.length; z++) {
        const zone = discovery.zones[z];
        if (zone.fixtures.length === 0) continue;
        const fixture = zone.fixtures[0];
        const steps = BuildBeamCapturePlan(fixture);

        for (let i = 0; i < steps.length; i++) {
            const step = steps[i];
            const id = BuildRegistryId(zone.zone.key, fixture.name, "MASTER", "PRESET", step.key);
            const attribute = step.key.indexOf("ZOOM") === 0 ? fixture.capabilities.zoomAttribute :
                step.key.indexOf("FROST") === 0 ? fixture.capabilities.frostAttribute :
                fixture.capabilities.prismAttribute;

            RegisterObject({
                id,
                type: "PRESET",
                number: GetPresetNumberFromStoreCommand(step.storeCommand),
                zone: zone.zone.key,
                fixtureType: fixture.name,
                group: "MASTER",
                attribute: attribute !== null ? attribute : "",
                logicalIndex: i,
                name: step.name,
            });
        }
    }
}

function TestBeamPresetBuildExecute(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] BEAM PRESET BUILD EXECUTE");
    Echo("[ABE] =======================================");

    Cmd("ClearAll");
    let totalCreated = 0;
    let totalFailed = 0;
    for (let z = 0; z < discovery.zones.length; z++) {
        const zone = discovery.zones[z];
        const fixtures = zone.fixtures;
        if (fixtures.length === 0) continue;
        const steps = BuildBeamCapturePlan(fixtures[0]);
        const result = ExecutePresetCapturePlan(steps);
        totalCreated += result.executed;
        totalFailed += result.failed;
    }
    RegisterBeamPresetPlan(discovery);
    Cmd("ClearAll");
    Echo("[ABE] BEAM BUILD COMPLETE -> created=" + String(totalCreated) + " failed=" + String(totalFailed));
    Echo("[ABE] REGISTRY UPDATED");
    Echo("[ABE] =======================================");
}

function TestGoboPresetBuild(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] GOBO PRESET BUILD PLAN / READ-ONLY TEST");
    Echo("[ABE] =======================================");
    for (let z = 0; z < discovery.zones.length; z++) {
        const zone = discovery.zones[z];
        if (zone.fixtures.length === 0) continue;
        const fixture = zone.fixtures[0];
        const steps = BuildGoboPresetPlan(fixture);
        ReportGoboPresetPlan(fixture);
    }
    Echo("[ABE] =======================================");
    Echo("[ABE] GOBO PLAN COMPLETE");
    Echo("[ABE] NOTHING WAS WRITTEN TO THE SHOWFILE");
    Echo("[ABE] =======================================");
}

function TestGoboPresetBuildExecute(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] GOBO PRESET BUILD EXECUTE");
    Echo("[ABE] =======================================");
    Cmd("ClearAll");
    let totalCreated = 0;
    let totalFailed = 0;
    for (let z = 0; z < discovery.zones.length; z++) {
        const zone = discovery.zones[z];
        if (zone.fixtures.length === 0) continue;
        const steps = BuildGoboPresetPlan(zone.fixtures[0]);
        const result = ExecuteGoboPresetBuild(steps);
        totalCreated += result.executed;
        totalFailed += result.failed;
    }
    Cmd("ClearAll");
    Echo("[ABE] GOBO BUILD COMPLETE -> created=" + String(totalCreated) + " failed=" + String(totalFailed));
}
