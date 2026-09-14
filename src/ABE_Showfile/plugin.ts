import { DiscoverPatch, DebugSubfixtures, ABEDiscoveredPatch } from "./Fixtures/Discovery";
import { SetupConfigCallbacks } from "./Core/ConfigUI";
import { SetupGroupConfigCallbacks, ShowGroupConfigUI } from "./Groups/ConfigUI";
import { BuildGroups } from "./Groups/Manager";
import { BuildDimmerCapturePlan } from "./Presets/Dimmer";
import { BuildBeamCapturePlan } from "./Presets/Beam";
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
        const zone = discovery.zones[i];
        let cells = 0;
        for (let f = 0; f < zone.fixtures.length; f++) cells += zone.fixtures[f].subfixtureCount;
        Echo("[ABE] " + zone.zone.key + " " + zone.zone.name + " -> " + String(zone.fixtures.length) + " fixtures / " + String(cells) + " cells");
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

function TestBeamPresetBuild(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] BEAM PRESET PLAN / READ-ONLY TEST");
    Echo("[ABE] =======================================");
    Echo("[ABE] VALUES: ZOOM 0/50/100, FROST 0/100, PRISM 0/100");
    Echo("[ABE] ONLY ATTRIBUTES PRESENT IN FIXTURE CAPABILITIES ARE PLANNED");
    Echo("[ABE] =======================================");

    let planned = 0;
    for (let z = 0; z < discovery.zones.length; z++) {
        const zone = discovery.zones[z];
        if (zone.fixtures.length === 0) continue;

        const fixture = zone.fixtures[0];
        const steps = BuildBeamCapturePlan(fixture);
        Echo("[ABE] " + zone.zone.key + " " + fixture.name + " -> " + String(steps.length) + " beam presets");

        for (let i = 0; i < steps.length; i++) {
            const step = steps[i];
            Echo("[ABE]   " + step.name);
            Echo("[ABE]     SELECT: " + String(step.selectionCommand));
            Echo("[ABE]     VALUE: " + String(step.valueCommand));
            Echo("[ABE]     STORE: " + String(step.storeCommand));
        }

        planned += steps.length;
    }

    Echo("[ABE] =======================================");
    Echo("[ABE] BEAM PLAN COMPLETE -> write operations=" + String(planned));
    Echo("[ABE] NOTHING WAS WRITTEN TO THE SHOWFILE");
    Echo("[ABE] =======================================");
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

            RegisterObject({
                id,
                type: "PRESET",
                number: String(step.storeCommand).substring(14, String(step.storeCommand).indexOf(" \"")),
                zone: zone.zone.key,
                fixtureType: fixture.name,
                group: "MASTER",
                attribute: step.key.indexOf("ZOOM") === 0 ? "Zoom" : step.key.indexOf("FROST") === 0 ? "Frost" : "Prism",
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
        if (zone.fixtures.length === 0) continue;

        const fixture = zone.fixtures[0];
        const steps = BuildBeamCapturePlan(fixture);
        if (steps.length === 0) {
            Echo("[ABE] " + zone.zone.key + " -> no Beam-capable attributes detected");
            continue;
        }

        Echo("[ABE] BUILD " + zone.zone.key + " -> " + String(steps.length) + " beam presets");
        const result = ExecutePresetCapturePlan(steps);
        totalCreated += result.executed;
        totalFailed += result.failed;
    }

    RegisterBeamPresetPlan(discovery);

    Cmd("ClearAll");
    Echo("[ABE] =======================================");
    Echo("[ABE] BEAM PRESET BUILD COMPLETE -> executed=" + String(totalCreated) + " failed=" + String(totalFailed));
    Echo("[ABE] REGISTRY UPDATED");
    Echo("[ABE] =======================================");
}

function TestGoboPresetBuild(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] GOBO PRESET PLAN / READ-ONLY TEST");
    Echo("[ABE] =======================================");
    Echo("[ABE] IMPORTANT: NO GOBO OBJECTS ARE CREATED");
    Echo("[ABE] =======================================");

    let planned = 0;
    for (let z = 0; z < discovery.zones.length; z++) {
        const zone = discovery.zones[z];
        if (zone.fixtures.length === 0) continue;
        const fixture = zone.fixtures[0];
        const plan = BuildGoboPresetPlan(fixture);
        ReportGoboPresetPlan(fixture);
        planned += plan.length;
    }

    Echo("[ABE] =======================================");
    Echo("[ABE] GOBO PLAN COMPLETE -> write operations=" + String(planned));
    Echo("[ABE] NOTHING WAS WRITTEN TO THE SHOWFILE");
    Echo("[ABE] =======================================");
}

function RegisterGoboPresetPlan(discovery: ABEDiscoveredPatch): void {
    for (let z = 0; z < discovery.zones.length; z++) {
        const zone = discovery.zones[z];
        if (zone.fixtures.length === 0) continue;
        const fixture = zone.fixtures[0];
        const steps = BuildGoboPresetPlan(fixture);

        for (let i = 0; i < steps.length; i++) {
            const step = steps[i];
            const logicalName = step.attribute + "_" + String(step.index);
            const id = BuildRegistryId(zone.zone.key, fixture.name, "MASTER", "PRESET", logicalName);

            RegisterObject({
                id,
                type: "PRESET",
                number: "3." + String(step.presetNumber),
                zone: zone.zone.key,
                fixtureType: fixture.name,
                group: "MASTER",
                attribute: step.attribute,
                logicalIndex: step.index,
                name: step.name,
            });
        }
    }
}

function RegisterGoboRotationPresetPlan(discovery: ABEDiscoveredPatch): void {
    for (let z = 0; z < discovery.zones.length; z++) {
        const zone = discovery.zones[z];
        if (zone.fixtures.length === 0) continue;
        const fixture = zone.fixtures[0];
        const steps = BuildGoboRotationPresetPlan(fixture);

        for (let i = 0; i < steps.length; i++) {
            const step = steps[i];
            const logicalName = step.name;
            const id = BuildRegistryId(zone.zone.key, fixture.name, "MASTER", "PRESET", logicalName);

            RegisterObject({
                id,
                type: "PRESET",
                number: "3." + String(step.presetNumber),
                zone: zone.zone.key,
                fixtureType: fixture.name,
                group: "MASTER",
                attribute: step.attribute,
                logicalIndex: step.index,
                name: step.name,
            });
        }
    }
}

function TestGoboPresetBuildExecute(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] GOBO PRESET BUILD EXECUTE");
    Echo("[ABE] =======================================");
    Echo("[ABE] WRITES LOGICAL GOBO PRESETS ONLY");
    Echo("[ABE] ROTATION IS NOT WRITTEN YET");
    Echo("[ABE] =======================================");

    Cmd("ClearAll");
    let totalCreated = 0;

    for (let z = 0; z < discovery.zones.length; z++) {
        const zone = discovery.zones[z];
        if (zone.fixtures.length === 0) continue;

        const fixture = zone.fixtures[0];
        const plan = BuildGoboPresetPlan(fixture);
        if (plan.length === 0) continue;

        Echo(
            "[ABE] BUILD " + zone.zone.key +
            " -> " + String(plan.length) + " gobo presets starting at 3." +
            String(plan[0].presetNumber),
        );

        totalCreated += ExecuteGoboPresetBuild(fixture);
    }

    RegisterGoboPresetPlan(discovery);

    Cmd("ClearAll");
    Echo("[ABE] =======================================");
    Echo("[ABE] GOBO PRESET BUILD COMPLETE -> created=" + String(totalCreated));
    Echo("[ABE] REGISTRY UPDATED");
    Echo("[ABE] =======================================");
}

function TestGoboRotationPlaceholderBuild(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] GOBO ROTATION PLACEHOLDER BUILD");
    Echo("[ABE] =======================================");
    Echo("[ABE] SLOTS: STOP / SLOW / MID / FAST / SYMMETRICAL");
    Echo("[ABE] VALUES: EMPTY - NO ROTATION VALUE IS GUESSED");
    Echo("[ABE] ONE SET OF FIVE PER DETECTED GOBOXPOS WHEEL");
    Echo("[ABE] =======================================");

    Cmd("ClearAll");
    let totalCreated = 0;

    for (let z = 0; z < discovery.zones.length; z++) {
        const zone = discovery.zones[z];
        if (zone.fixtures.length === 0) continue;

        const fixture = zone.fixtures[0];
        const steps = BuildGoboRotationPresetPlan(fixture);
        if (steps.length === 0) {
            Echo("[ABE] " + zone.zone.key + " -> no GoboXPos rotation channels detected");
            continue;
        }

        Echo("[ABE] BUILD " + zone.zone.key + " -> " + String(steps.length) + " rotation placeholders");

        for (let i = 0; i < steps.length; i++) {
            const step = steps[i];
            Echo("[ABE]   CREATE 3." + String(step.presetNumber) + " -> " + step.name);
            Echo("[ABE]     VALUE: EMPTY");
            Echo("[ABE]     STORE: " + step.storeCommand);

            Cmd("ClearAll");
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

function TestGlobalPositionBuildPlan(discovery: ABEDiscoveredPatch): void {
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

function TestDerivedGlobalPositionBuildExecute(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] DERIVED GLOBAL POSITION BUILD EXECUTE");
    Echo("[ABE] SELECTION: ZONE MASTER GROUP");
    Echo("[ABE] KEEPING CALIBRATION PRESETS 1 / 2 / 3 / 11");
    Echo("[ABE] =======================================");

    Cmd("ClearAll");
    let totalExecuted = 0;
    let totalFailed = 0;

    for (let z = 0; z < discovery.zones.length; z++) {
        const fixtures = discovery.zones[z].fixtures;
        if (fixtures.length === 0) continue;

        const definitions = GetPositionDefinitions(fixtures[0]);
        for (let d = 0; d < definitions.length; d++) {
            const definition = definitions[d];
            if (!definition.enabled) continue;

            const presetNumber = GetGlobalPositionPresetNumber(definition.offset);
            if (presetNumber === 1 || presetNumber === 2 || presetNumber === 3 || presetNumber === 11) continue;

            const step = BuildReferencePositionCaptureStep(fixtures, definition, presetNumber);
            Echo("[ABE] BUILD " + discovery.zones[z].zone.key + " -> " + definition.name + " (#" + String(presetNumber) + ")");
            Echo("[ABE]   SELECT: " + step.selectionCommand);
            Echo("[ABE]   VALUE: " + String(step.valueCommand));
            const result = ExecutePresetCapturePlan([step]);
            totalExecuted += result.executed;
            totalFailed += result.failed;
        }
    }

    Cmd("ClearAll");
    Echo("[ABE] DERIVED POSITION BUILD COMPLETE -> executed=" + String(totalExecuted) + " failed=" + String(totalFailed));
}

function TestPositionMacroBuild(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] GLOBAL POSITION MACRO BUILD");
    Echo("[ABE] SELECTION: ZONE MASTER GROUP");
    Echo("[ABE] CALIBRATION: 1 / 2 / 3 / 11");
    Echo("[ABE] =======================================");

    const created = BuildAndCreatePositionMacro(discovery);
    Cmd("ClearAll");
    Echo("[ABE] GLOBAL POSITION MACRO BUILD COMPLETE -> created=" + String(created));
    Echo("[ABE] Run Macro 1000 to build the derived global position presets.");
    Echo("[ABE] STRAIGHT LOW/MID/HIGH and CENTER MID are preserved for manual calibration.");
    Echo("[ABE] After manual Pan/Tilt correction, use Store Offset to save fixture-specific mounting offsets in the patch.");
}

function Main(displayHandle: any, args: any): void {
    void displayHandle;
    void args;
    Echo("=====================================");
    Echo("ABE SHOWFILE");
    Echo("=====================================");

    const dbg: string | undefined = GetVar(GlobalVars(), "ABE_Debug");
    const discovery = DiscoverPatch();
    if (discovery === null) {
        Echo("[ABE] Patch discovery failed.");
        return;
    }
    ReportDiscovery(discovery);

    if (dbg === "1") { Echo("[ABE] DEBUG subfixture probe ON"); DebugSubfixtures(); return; }
    if (dbg === "2") { TestDimmerPresetBuild(discovery); return; }
    if (dbg === "3") { TestGlobalPositionBuildPlan(discovery); return; }
    if (dbg === "4") { TestDerivedGlobalPositionBuildExecute(discovery); return; }
    if (dbg === "5") { TestPositionMacroBuild(discovery); return; }
    if (dbg === "6") { TestPositionMacroBuild(discovery); return; }
    if (dbg === "7") { TestGoboPresetBuild(discovery); return; }
    if (dbg === "8") { DebugGoboChannelSetPlan(); return; }
    if (dbg === "9") { TestGoboPresetBuildExecute(discovery); return; }
    if (dbg === "10") { TestGoboRotationPlaceholderBuild(discovery); return; }
    if (dbg === "11") { DebugRegistry(); return; }
    if (dbg === "12") { TestBeamPresetBuild(discovery); return; }
    if (dbg === "13") { TestBeamPresetBuildExecute(discovery); return; }

    Echo("[ABE] UI component context is not available from direct ComponentLua entrypoint.");
    Echo("[ABE] Group Config UI is temporarily disabled until component context is wired correctly.");
    void SetupConfigCallbacks;
    void SetupGroupConfigCallbacks;
    void ShowGroupConfigUI;
    void BuildGroups;
}

export = Main;
