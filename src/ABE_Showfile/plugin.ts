import { ABEFixture } from "./Fixtures/Types";
import { ReportColorPlan, ExecuteColorPresetBuild, GetStoredColorAppearanceReference } from "./Presets/Color";
import { DiscoverPatch, DebugSubfixtures, ABEDiscoveredPatch } from "./Fixtures/Discovery";
import { DebugShutterChannels, DebugShutterHierarchy, DebugNativeStrobeDiscovery, DebugFullChannelHierarchy, DebugAdvancedChannelHierarchy, DebugFixtureSubfixtureHierarchy, DebugFixtureCapabilityHierarchy, DebugSemanticCapabilityModel, ResolveSemanticCapabilityModel } from "./Fixtures/Capabilities";
import { GetPatchContext, FindGroupingFixture, GetObjectChildren, GetPatchedFixtureNumber } from "./Fixtures/Patch";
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
import { ABEPresetCaptureStep } from "./Presets/Types";
import { BuildAndCreatePositionMacro } from "./Presets/PositionMacro";
import { BuildStrobePlan, ReportStrobePlan } from "./Presets/Strobe";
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

function TestColorAppearanceReferenceDebug(discovery: ABEDiscoveredPatch): void {
    const reference = GetStoredColorAppearanceReference();

    Echo("[ABE] =======================================");
    Echo("[ABE] COLOR APPEARANCE REFERENCE DEBUG");
    Echo("[ABE] MODE=" + reference.mode);
    Echo("[ABE] FIXTURE=" + (reference.fixtureNo !== null ? String(reference.fixtureNo) : "<NONE>"));
    Echo("[ABE] COLOR-CAPABLE FIXTURES:");

    for (let z = 0; z < discovery.zones.length; z++) {
        const fixtures = discovery.zones[z].fixtures;
        for (let f = 0; f < fixtures.length; f++) {
            const fixture = fixtures[f];
            if (!fixture.capabilities.color) continue;
            Echo("[ABE]   " + String(fixture.number) + " " + fixture.name + " " + fixture.zone.key);
        }
    }

    Echo("[ABE] =======================================");
}

function TestNativeStrobeDiscoveryDebug(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] NATIVE STROBE DISCOVERY DEBUG");
    Echo("[ABE] TARGET=Z05 FIRST FIXTURE");
    Echo("[ABE] =======================================");
    for (let z = 0; z < discovery.zones.length; z++) {
        const zone = discovery.zones[z];
        if (zone.zone.key !== "Z05") continue;
        if (zone.fixtures.length === 0) { Echo("[ABE] Z05 HAS NO FIXTURES"); return; }
        const fixture = zone.fixtures[0];
        let fixtureHandle: any = null;
        try {
            const context = GetPatchContext();
            if (context !== null) {
                const grouping = FindGroupingFixture(context.fixtures, 5000);
                if (grouping !== null) {
                    const children = GetObjectChildren(grouping);
                    for (let i = 0; i < children.length; i++) {
                        if (GetPatchedFixtureNumber(children[i]) === fixture.number) { fixtureHandle = children[i]; break; }
                    }
                }
            }
        } catch (err) { fixtureHandle = null; }
        DebugNativeStrobeDiscovery(fixtureHandle, fixture.number);
        return;
    }
    Echo("[ABE] Z05 NOT FOUND");
}

function TestStrobeHierarchyDebug(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] GENERIC STROBE/SHUTTER HIERARCHY DEBUG");
    Echo("[ABE] TARGET=Z06 + Z07 FIRST FIXTURE");
    Echo("[ABE] =======================================");

    const targets = ["Z06", "Z07"];
    for (let t = 0; t < targets.length; t++) {
        const target = targets[t];
        for (let z = 0; z < discovery.zones.length; z++) {
            const zone = discovery.zones[z];
            if (zone.zone.key !== target) continue;
            if (zone.fixtures.length === 0) {
                Echo("[ABE] " + target + " HAS NO FIXTURES");
                continue;
            }

            const fixture = zone.fixtures[0];
            Echo("[ABE] TARGET=" + fixture.name + " (" + String(fixture.number) + ")");

            let fixtureHandle: any = null;
            try {
                const context = GetPatchContext();
                if (context !== null) {
                    const grouping = FindGroupingFixture(
                        context.fixtures,
                        target === "Z06" ? 6000 : 7000
                    );
                    if (grouping !== null) {
                        const children = GetObjectChildren(grouping);
                        for (let i = 0; i < children.length; i++) {
                            if (GetPatchedFixtureNumber(children[i]) === fixture.number) {
                                fixtureHandle = children[i];
                                break;
                            }
                        }
                    }
                }
            } catch (err) {
                fixtureHandle = null;
            }

            if (fixtureHandle === null || fixtureHandle === undefined) {
                Echo("[ABE] FAILED TO RESOLVE PATCH FIXTURE HANDLE");
                continue;
            }

            DebugShutterHierarchy(fixtureHandle, fixture.number);
        }
    }

    Echo("[ABE] =======================================");
    Echo("[ABE] GENERIC STROBE/SHUTTER DEBUG COMPLETE");
    Echo("[ABE] =======================================");
}

function TestShutterDiscoveryDebug(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] SHUTTER DISCOVERY DEBUG");
    Echo("[ABE] TARGET=Z04 FIRST FIXTURE");
    Echo("[ABE] =======================================");

    for (let z = 0; z < discovery.zones.length; z++) {
        const zone = discovery.zones[z];
        if (zone.zone.key !== "Z04") continue;
        if (zone.fixtures.length === 0) {
            Echo("[ABE] Z04 HAS NO FIXTURES");
            return;
        }

        const fixture = zone.fixtures[0];
        Echo("[ABE] FIXTURE=" + String(fixture.number) + " " + fixture.name);

        let fixtureHandle: any = null;
        try {
            const context = GetPatchContext();
            if (context !== null) {
                const grouping = FindGroupingFixture(context.fixtures, 4000);
                if (grouping !== null) {
                    const children = GetObjectChildren(grouping);
                    for (let i = 0; i < children.length; i++) {
                        if (GetPatchedFixtureNumber(children[i]) === fixture.number) {
                            fixtureHandle = children[i];
                            break;
                        }
                    }
                }
            }
        } catch (err) {
            fixtureHandle = null;
        }

        DebugShutterChannels(fixtureHandle, fixture.number);
        return;
    }

    Echo("[ABE] Z04 NOT FOUND");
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
    Echo("[ABE] PRISM DEBUG - VIPER + POINTE");
    Echo("[ABE] =======================================");

    const targets = ["Z01", "Z03"];

    for (let t = 0; t < targets.length; t++) {
        const target = targets[t];

        for (let z = 0; z < discovery.zones.length; z++) {
            const zone = discovery.zones[z];
            if (zone.zone.key !== target) continue;

            if (zone.fixtures.length === 0) {
                Echo("[ABE] " + target + " HAS NO FIXTURES");
                continue;
            }

            const fixture = zone.fixtures[0];
            Echo("[ABE] TARGET=" + target + " " + fixture.name + " (" + String(fixture.number) + ")");
            DebugPrismWheelMapping(fixture);
        }
    }

    Echo("[ABE] =======================================");
    Echo("[ABE] PRISM DEBUG COMPLETE");
    Echo("[ABE] =======================================");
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

function TestZoomPresetBuildExecute(discovery: ABEDiscoveredPatch): void {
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


function TestFocusPlaceholderBuildExecute(discovery: ABEDiscoveredPatch): void {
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

    Cmd("ClearAll");
    Echo("[ABE] =======================================");
    Echo("[ABE] BEAM BUILD COMPLETE");
    Echo("[ABE] planned=" + String(totalPlanned) + " created=" + String(totalCreated) + " failed=" + String(totalFailed));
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

function RegisterGoboPresetPlan(discovery: ABEDiscoveredPatch): void {
    for (let z = 0; z < discovery.zones.length; z++) {
        const zone = discovery.zones[z];
        if (zone.fixtures.length === 0) continue;
        const fixture = zone.fixtures[0];
        const steps = BuildGoboPresetPlan(fixture);
        for (let i = 0; i < steps.length; i++) {
            const step = steps[i];
            const key = "GOBO_" + step.attribute + "_" + String(step.index);
            RegisterObject({
                id: BuildRegistryId(zone.zone.key, fixture.name, "MASTER", "PRESET", key),
                type: "PRESET",
                number: GetPresetNumberFromStoreCommand(step.storeCommand),
                zone: zone.zone.key,
                fixtureType: fixture.name,
                group: "MASTER",
                attribute: step.attribute,
                logicalIndex: i,
                name: step.name,
            });
        }
    }
}

function RegisterGoboRotationPresetPlan(discovery: ABEDiscoveredPatch): void {
    for (let z = 0; z < discovery.zones.length; z++) {
        const zone = discovery.zones[z].zone;
        if (discovery.zones[z].fixtures.length === 0) continue;
        const fixture = discovery.zones[z].fixtures[0];
        const steps = BuildGoboRotationPresetPlan(fixture);
        for (let i = 0; i < steps.length; i++) {
            const step = steps[i];
            const key = "GOBO_ROT_" + step.attribute + "_" + String(step.index);
            RegisterObject({
                id: BuildRegistryId(zone.key, fixture.name, "MASTER", "PRESET", key),
                type: "PRESET",
                number: GetPresetNumberFromStoreCommand(step.storeCommand),
                zone: zone.key,
                fixtureType: fixture.name,
                group: "MASTER",
                attribute: step.attribute,
                logicalIndex: i,
                name: step.name,
            });
        }
    }
}

function TestGoboRotationPlaceholderBuild(discovery: ABEDiscoveredPatch): void {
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

function TestPositionMacroBuild(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] POSITION MACRO BUILD");
    BuildAndCreatePositionMacro(discovery);
}

function TestViperCapabilityHierarchyDebug(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] VIPER CAPABILITY / FEATURE GROUP DEBUG");
    Echo("[ABE] TARGET=Z01 FIRST FIXTURE");
    Echo("[ABE] =======================================");

    for (let z = 0; z < discovery.zones.length; z++) {
        const zone = discovery.zones[z];
        if (zone.zone.key !== "Z01" || zone.fixtures.length === 0) continue;

        const fixture = zone.fixtures[0];
        Echo("[ABE] TARGET=" + fixture.name + " (" + String(fixture.number) + ")");

        let fixtureHandle: any = null;
        try {
            const context = GetPatchContext();
            if (context !== null) {
                const grouping = FindGroupingFixture(context.fixtures, 1000);
                if (grouping !== null) {
                    const children = GetObjectChildren(grouping);
                    for (let i = 0; i < children.length; i++) {
                        if (GetPatchedFixtureNumber(children[i]) === fixture.number) {
                            fixtureHandle = children[i];
                            break;
                        }
                    }
                }
            }
        } catch (err) {
            fixtureHandle = null;
        }

        if (fixtureHandle === null || fixtureHandle === undefined) {
            Echo("[ABE] FAILED TO RESOLVE PATCH FIXTURE HANDLE");
            return;
        }

        DebugFixtureCapabilityHierarchy(fixtureHandle, fixture.number);
        return;
    }

    Echo("[ABE] Z01 NOT FOUND");
}

function TestSemanticCapabilityDebug(discovery: ABEDiscoveredPatch): void {
    const targets: number[] = [6001, 7001];
    for (let t = 0; t < targets.length; t++) {
        for (let z = 0; z < discovery.zones.length; z++) {
            const zone = discovery.zones[z];
            for (let f = 0; f < zone.fixtures.length; f++) {
                const fixture = zone.fixtures[f];
                if (fixture.number !== targets[t]) continue;
                let handle: any = null;
                try {
                    const context = GetPatchContext();
                    if (context !== null) {
                        const grouping = FindGroupingFixture(context.fixtures, fixture.parentNumber);
                        if (grouping !== null) {
                            const children = GetObjectChildren(grouping);
                            for (let i = 0; i < children.length; i++) {
                                if (GetPatchedFixtureNumber(children[i]) === fixture.number) {
                                    handle = children[i];
                                    break;
                                }
                            }
                        }
                    }
                } catch (err) { handle = null; }
                if (handle !== null) DebugSemanticCapabilityModel(handle, fixture.number);
            }
        }
    }
}

function TestSemanticRolesDebug(discovery: ABEDiscoveredPatch): void {
    const targets: number[] = [6001, 7001];
    for (let t = 0; t < targets.length; t++) {
        for (let z = 0; z < discovery.zones.length; z++) {
            const zone = discovery.zones[z];
            for (let f = 0; f < zone.fixtures.length; f++) {
                const fixture = zone.fixtures[f];
                if (fixture.number !== targets[t]) continue;
                let handle: any = null;
                try {
                    const context = GetPatchContext();
                    if (context !== null) {
                        const grouping = FindGroupingFixture(context.fixtures, fixture.parentNumber);
                        if (grouping !== null) {
                            const children = GetObjectChildren(grouping);
                            for (let i = 0; i < children.length; i++) if (GetPatchedFixtureNumber(children[i]) === fixture.number) { handle = children[i]; break; }
                        }
                    }
                } catch (err) { handle = null; }
                if (handle === null) continue;
                const model = ResolveSemanticCapabilityModel(handle);
                Echo("[ABE] =======================================");
                Echo("[ABE] SEMANTIC ROLES");
                Echo("[ABE] FIXTURE=" + String(fixture.number));
                for (let s = 0; s < model.sources.length; s++) {
                    const source = model.sources[s];
                    Echo("[ABE] " + source.kind + " | " + source.name);
                    for (let r = 0; r < source.roles.length; r++) {
                        const role = source.roles[r];
                        Echo("[ABE]   " + role);
                        for (let a = 0; a < source.attributes.length; a++) {
                            const roles = source.attributes[a].semanticRoles || [];
                            for (let ar = 0; ar < roles.length; ar++) if (roles[ar] === role) { Echo("[ABE]     " + source.attributes[a].name); break; }
                        }
                    }
                }
                Echo("[ABE] =======================================");
            }
        }
    }
}

function TestCapabilityHierarchyDebug(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] GENERIC CAPABILITY HIERARCHY DEBUG");
    Echo("[ABE] TARGET=Z06 + Z07 FIRST FIXTURE");
    Echo("[ABE] =======================================");

    const targets = ["Z06", "Z07"];
    for (let t = 0; t < targets.length; t++) {
        const target = targets[t];
        for (let z = 0; z < discovery.zones.length; z++) {
            const zone = discovery.zones[z];
            if (zone.zone.key !== target || zone.fixtures.length === 0) continue;

            const fixture = zone.fixtures[0];
            Echo("[ABE] TARGET=" + fixture.name + " (" + String(fixture.number) + ")");

            let fixtureHandle: any = null;
            try {
                const context = GetPatchContext();
                if (context !== null) {
                    const grouping = FindGroupingFixture(
                        context.fixtures,
                        target === "Z06" ? 6000 : 7000
                    );
                    if (grouping !== null) {
                        const children = GetObjectChildren(grouping);
                        for (let i = 0; i < children.length; i++) {
                            if (GetPatchedFixtureNumber(children[i]) === fixture.number) {
                                fixtureHandle = children[i];
                                break;
                            }
                        }
                    }
                }
            } catch (err) {
                fixtureHandle = null;
            }

            if (fixtureHandle === null || fixtureHandle === undefined) {
                Echo("[ABE] FAILED TO RESOLVE PATCH FIXTURE HANDLE");
                continue;
            }

            DebugFixtureCapabilityHierarchy(fixtureHandle, fixture.number);
        }
    }

    Echo("[ABE] =======================================");
    Echo("[ABE] GENERIC CAPABILITY HIERARCHY DEBUG COMPLETE");
    Echo("[ABE] =======================================");
}

function TestFixtureSubfixtureHierarchyDebug(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] FIXTURE / SUBFIXTURE HIERARCHY DEBUG");
    Echo("[ABE] TARGET=Z06 + Z07 FIRST FIXTURE");
    Echo("[ABE] =======================================");

    const targets = ["Z06", "Z07"];
    for (let t = 0; t < targets.length; t++) {
        const target = targets[t];

        for (let z = 0; z < discovery.zones.length; z++) {
            const zone = discovery.zones[z];
            if (zone.zone.key !== target || zone.fixtures.length === 0) continue;

            const fixture = zone.fixtures[0];
            Echo("[ABE] TARGET=" + fixture.name + " (" + String(fixture.number) + ")");

            let fixtureHandle: any = null;
            try {
                const context = GetPatchContext();
                if (context !== null) {
                    const grouping = FindGroupingFixture(
                        context.fixtures,
                        target === "Z06" ? 6000 : 7000
                    );

                    if (grouping !== null) {
                        const children = GetObjectChildren(grouping);
                        for (let i = 0; i < children.length; i++) {
                            if (GetPatchedFixtureNumber(children[i]) === fixture.number) {
                                fixtureHandle = children[i];
                                break;
                            }
                        }
                    }
                }
            } catch (err) {
                fixtureHandle = null;
            }

            if (fixtureHandle === null || fixtureHandle === undefined) {
                Echo("[ABE] FAILED TO RESOLVE PATCH FIXTURE HANDLE");
                continue;
            }

            DebugFixtureSubfixtureHierarchy(fixtureHandle, fixture.number);
        }
    }

    Echo("[ABE] =======================================");
    Echo("[ABE] FIXTURE / SUBFIXTURE HIERARCHY DEBUG COMPLETE");
    Echo("[ABE] =======================================");
}

function TestAdvancedChannelHierarchyDebug(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] ADVANCED CHANNEL DEBUG");
    Echo("[ABE] TARGET=Z06 + Z07 FIRST FIXTURE");
    Echo("[ABE] =======================================");

    const targets = ["Z06", "Z07"];
    for (let t = 0; t < targets.length; t++) {
        const target = targets[t];
        for (let z = 0; z < discovery.zones.length; z++) {
            const zone = discovery.zones[z];
            if (zone.zone.key !== target || zone.fixtures.length === 0) continue;

            const fixture = zone.fixtures[0];
            Echo("[ABE] TARGET=" + fixture.name + " (" + String(fixture.number) + ")");

            let fixtureHandle: any = null;
            try {
                const context = GetPatchContext();
                if (context !== null) {
                    const grouping = FindGroupingFixture(context.fixtures, target === "Z06" ? 6000 : 7000);
                    if (grouping !== null) {
                        const children = GetObjectChildren(grouping);
                        for (let i = 0; i < children.length; i++) {
                            if (GetPatchedFixtureNumber(children[i]) === fixture.number) {
                                fixtureHandle = children[i];
                                break;
                            }
                        }
                    }
                }
            } catch (err) {
                fixtureHandle = null;
            }

            if (fixtureHandle === null || fixtureHandle === undefined) {
                Echo("[ABE] FAILED TO RESOLVE PATCH FIXTURE HANDLE");
                continue;
            }
            DebugAdvancedChannelHierarchy(fixtureHandle, fixture.number);
        }
    }

    Echo("[ABE] =======================================");
    Echo("[ABE] ADVANCED CHANNEL DEBUG COMPLETE");
    Echo("[ABE] =======================================");
}

function TestFullChannelHierarchyDebug(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] FULL GENERIC CHANNEL DEBUG");
    Echo("[ABE] TARGET=Z06 + Z07 FIRST FIXTURE");
    Echo("[ABE] =======================================");

    const targets = ["Z06", "Z07"];
    for (let t = 0; t < targets.length; t++) {
        const target = targets[t];
        for (let z = 0; z < discovery.zones.length; z++) {
            const zone = discovery.zones[z];
            if (zone.zone.key !== target) continue;
            if (zone.fixtures.length === 0) {
                Echo("[ABE] " + target + " HAS NO FIXTURES");
                continue;
            }

            const fixture = zone.fixtures[0];
            Echo("[ABE] TARGET=" + fixture.name + " (" + String(fixture.number) + ")");

            let fixtureHandle: any = null;
            try {
                const context = GetPatchContext();
                if (context !== null) {
                    const grouping = FindGroupingFixture(
                        context.fixtures,
                        target === "Z06" ? 6000 : 7000
                    );
                    if (grouping !== null) {
                        const children = GetObjectChildren(grouping);
                        for (let i = 0; i < children.length; i++) {
                            if (GetPatchedFixtureNumber(children[i]) === fixture.number) {
                                fixtureHandle = children[i];
                                break;
                            }
                        }
                    }
                }
            } catch (err) {
                fixtureHandle = null;
            }

            if (fixtureHandle === null || fixtureHandle === undefined) {
                Echo("[ABE] FAILED TO RESOLVE PATCH FIXTURE HANDLE");
                continue;
            }

            DebugFullChannelHierarchy(fixtureHandle, fixture.number);
        }
    }

    Echo("[ABE] =======================================");
    Echo("[ABE] FULL GENERIC CHANNEL DEBUG COMPLETE");
    Echo("[ABE] =======================================");
}

function TestStrobePlan(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] STROBE PLAN / READ-ONLY TEST");
    Echo("[ABE] =======================================");
    let planned = 0;
    for (let z = 0; z < discovery.zones.length; z++) {
        const zone = discovery.zones[z];
        if (zone.fixtures.length === 0) continue;
        const fixture = zone.fixtures[0];
        ReportStrobePlan(fixture);
        planned += BuildStrobePlan(fixture).length;
    }
    Echo("[ABE] =======================================");
    Echo("[ABE] STROBE PLAN COMPLETE -> steps=" + String(planned));
    Echo("[ABE] NOTHING WAS WRITTEN TO THE SHOWFILE");
    Echo("[ABE] =======================================");
}

function TestStrobeCommand(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] STROBE CHANNEL-FUNCTION TEST");
    Echo("[ABE] TARGET=Z05 FIRST FIXTURE / B-EYE");
    Echo("[ABE] TESTS DIRECT CHANNEL-FUNCTION ATTRIBUTES");
    Echo("[ABE] NOTHING IS STORED");
    Echo("[ABE] =======================================");

    for (let z = 0; z < discovery.zones.length; z++) {
        const zone = discovery.zones[z];
        if (zone.zone.key !== "Z05") continue;
        if (zone.fixtures.length === 0) {
            Echo("[ABE] Z05 HAS NO FIXTURES");
            return;
        }

        const fixture = zone.fixtures[0];

        Echo("[ABE] TEST 1 -> NORMAL STROBE CHANNEL FUNCTION");
        Echo("[ABE]   SELECT: Fixture " + String(fixture.number));
        Echo("[ABE]   VALUE: Attribute \"Shutter1Strobe\" At ChannelSet \"max Strobe\"");
        Cmd("ClearAll");
        Cmd("Fixture " + String(fixture.number));
        Cmd('Attribute "Shutter1Strobe" At ChannelSet "max Strobe"');

        Echo("[ABE] TEST 2 -> RANDOM STROBE CHANNEL FUNCTION");
        Echo("[ABE]   SELECT: Fixture " + String(fixture.number));
        Echo("[ABE]   VALUE: Attribute \"Shutter1StrobeRandom\" At ChannelSet \"max Rnd\"");
        Cmd("ClearAll");
        Cmd("Fixture " + String(fixture.number));
        Cmd('Attribute "Shutter1StrobeRandom" At ChannelSet "max Rnd"');

        Echo("[ABE] TEST 3 -> SHUTTER OPEN CHANNEL FUNCTION");
        Echo("[ABE]   SELECT: Fixture " + String(fixture.number));
        Echo("[ABE]   VALUE: Attribute \"Shutter1\" At ChannelSet \"open\"");
        Cmd("ClearAll");
        Cmd("Fixture " + String(fixture.number));
        Cmd('Attribute "Shutter1" At ChannelSet "open"');

        Cmd("ClearAll");

        Echo("[ABE] =======================================");
        Echo("[ABE] CHANNEL-FUNCTION TEST COMPLETE");
        Echo("[ABE] NOTHING WAS STORED");
        Echo("[ABE] =======================================");
        return;
    }

    Echo("[ABE] Z05 NOT FOUND");
}

function GetAllDiscoveredFixtures(discovery: ABEDiscoveredPatch): ABEFixture[] {
    const result: ABEFixture[] = [];
    for (let z = 0; z < discovery.zones.length; z++) {
        const fixtures = discovery.zones[z].fixtures;
        for (let f = 0; f < fixtures.length; f++) result.push(fixtures[f]);
    }
    return result;
}

function Main(...context: any[]): void {
    Echo(": =======================================");
    Echo(": ABE SHOWFILE");
    Echo(": =======================================");
    const signalTable: any = context.length >= 3 ? context[2] : {};
    const pluginComponent: any = context.length >= 4 ? context[3] : null;
    SetupConfigCallbacks(signalTable, pluginComponent);
    SetupGroupConfigCallbacks(signalTable, pluginComponent);
    const discovery = DiscoverPatch();
    if (discovery === null) return;
    const dbg: string | undefined = GetVar(GlobalVars(), "ABE_Debug");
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
    if (dbg === "14") { TestPrismWheelMapping(discovery); return; }
    if (dbg === "15") { TestFocusPresetBuild(discovery); return; }
    if (dbg === "16") { TestPrismWheelMapping(discovery); return; }
    if (dbg === "17") { TestZoomPresetBuildExecute(discovery); return; }
    if (dbg === "18") { TestFocusPlaceholderBuildExecute(discovery); return; }
    if (dbg === "19") { TestShutterDiscoveryDebug(discovery); return; }
    if (dbg === "20") { TestShutterHierarchyDebug(discovery); return; }
    if (dbg === "24") { TestStrobeHierarchyDebug(discovery); return; }
    if (dbg === "25") { TestFullChannelHierarchyDebug(discovery); return; }
    if (dbg === "26") { TestAdvancedChannelHierarchyDebug(discovery); return; }
    if (dbg === "27") { TestFixtureSubfixtureHierarchyDebug(discovery); return; }
    if (dbg === "28") { TestCapabilityHierarchyDebug(discovery); return; }
    if (dbg === "29") { TestSemanticCapabilityDebug(discovery); return; }
    if (dbg === "30") { TestSemanticRolesDebug(discovery); return; }
    if (dbg === "31") { TestViperCapabilityHierarchyDebug(discovery); return; }
    if (dbg === "32") { ReportColorPlan(GetAllDiscoveredFixtures(discovery)); return; }
    if (dbg === "33") { ExecuteColorPresetBuild(GetAllDiscoveredFixtures(discovery), true); return; }
    if (dbg === "34") { TestColorAppearanceReferenceDebug(discovery); return; }
    if (dbg === "21") { TestNativeStrobeDiscoveryDebug(discovery); return; }
    if (dbg === "22") { TestStrobePlan(discovery); return; }
    if (dbg === "23") { TestStrobeCommand(discovery); return; }
    ShowGroupConfigUI(discovery, (_config, _zoneId) => {
        BuildGroups(discovery);
    });
}
export = [Main];
function TestShutterHierarchyDebug(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] SHUTTER HIERARCHY DEBUG");
    Echo("[ABE] TARGET=Z04 FIRST FIXTURE");
    Echo("[ABE] =======================================");
    for (let z = 0; z < discovery.zones.length; z++) {
        const zone = discovery.zones[z];
        if (zone.zone.key !== "Z04") continue;
        if (zone.fixtures.length === 0) { Echo("[ABE] Z04 HAS NO FIXTURES"); return; }
        const fixture = zone.fixtures[0];
        let fixtureHandle: any = null;
        try {
            const context = GetPatchContext();
            if (context !== null) {
                const grouping = FindGroupingFixture(context.fixtures, 4000);
                if (grouping !== null) {
                    const children = GetObjectChildren(grouping);
                    for (let i = 0; i < children.length; i++) {
                        if (GetPatchedFixtureNumber(children[i]) === fixture.number) { fixtureHandle = children[i]; break; }
                    }
                }
            }
        } catch (err) { fixtureHandle = null; }
        DebugShutterHierarchy(fixtureHandle, fixture.number);
        return;
    }
    Echo("[ABE] Z04 NOT FOUND");
}
