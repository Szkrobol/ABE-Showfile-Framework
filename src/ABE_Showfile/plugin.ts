import { DiscoverPatch, DebugSubfixtures, ABEDiscoveredPatch } from "./Fixtures/Discovery";
import { SetupConfigCallbacks } from "./Core/ConfigUI";
import { SetupGroupConfigCallbacks, ShowGroupConfigUI } from "./Groups/ConfigUI";
import { BuildGroups } from "./Groups/Manager";
import { BuildDimmerCapturePlan } from "./Presets/Dimmer";
import { GetPositionDefinitions } from "./Presets/Definitions";
import { InitializeReferencePresets, DumpReferencePresetData } from "./Presets/PositionCalibrationRuntime";
import { ResolvePositionPreset } from "./Presets/PositionResolver";
import { BuildReferencePositionCaptureStep, BuildNativePositionCaptureStep } from "./Presets/Position";
import { GetZonePresetNumber } from "./Presets/Numbers";
import { ExecutePresetCapturePlan } from "./Presets/Builder";
import { BuildAndCreatePositionMacro } from "./Presets/PositionMacro";

function ReportDiscovery(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] DISCOVERY REPORT");
    Echo("[ABE] =======================================");

    for (let i = 0; i < discovery.zones.length; i++) {
        const zone = discovery.zones[i];
        let cells = 0;
        for (let f = 0; f < zone.fixtures.length; f++) cells += zone.fixtures[f].subfixtureCount;

        Echo(
            "[ABE] " + zone.zone.key + " " + zone.zone.name +
            " -> " + String(zone.fixtures.length) +
            " fixtures / " + String(cells) + " cells",
        );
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

function TestReferencePositionBuild(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] ================================");
    Echo("[ABE] REFERENCE POSITION BUILD TEST");
    Echo("[ABE] ================================");

    for (let z = 0; z < discovery.zones.length; z++) {
        const zone = discovery.zones[z];
        const fixtures = zone.fixtures;
        if (fixtures.length === 0) continue;

        const definitions = GetPositionDefinitions(fixtures[0]);
        for (let d = 0; d < definitions.length; d++) {
            const definition = definitions[d];
            if (!definition.enabled) continue;

            const targets = ResolvePositionPreset(fixtures, definition.key);
            const step = BuildReferencePositionCaptureStep(
                fixtures,
                definition,
                GetZonePresetNumber(zone.zone, definition.offset),
                targets,
            );

            Echo("[ABE] " + zone.zone.key + " -> " + definition.name);
            Echo("[ABE]   VALUE: " + String(step.valueCommand));
            Echo("[ABE]   STORE: " + String(step.storeCommand));
        }
    }

    Cmd("ClearAll");
}

function TestReferencePositionBuildExecute(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] ================================");
    Echo("[ABE] REFERENCE POSITION BUILD EXECUTE");
    Echo("[ABE] DOWN / MID / UP / CENTER");
    Echo("[ABE] CODE VERSION: 2026-09-11-POSMA3-1");
    Echo("[ABE] ================================");

    const buildKeys = ["DOWN", "MID", "UP", "CENTER"];
    let totalExecuted = 0;
    let totalFailed = 0;

    for (let z = 0; z < discovery.zones.length; z++) {
        const zone = discovery.zones[z];
        const fixtures = zone.fixtures;
        if (fixtures.length === 0) continue;

        const definitions = GetPositionDefinitions(fixtures[0]);
        for (let k = 0; k < buildKeys.length; k++) {
            const key = buildKeys[k];
            let definition = undefined;
            for (let d = 0; d < definitions.length; d++) {
                if (definitions[d].key === key) {
                    definition = definitions[d];
                    break;
                }
            }
            if (definition === undefined || !definition.enabled) continue;

            const targets = ResolvePositionPreset(fixtures, key);
            const step = BuildReferencePositionCaptureStep(
                fixtures,
                definition,
                GetZonePresetNumber(zone.zone, definition.offset),
                targets,
            );

            Echo("[ABE] BUILD " + zone.zone.key + " -> " + definition.name);
            Echo("[ABE]   VALUE: " + String(step.valueCommand));
            Echo("[ABE]   VALUE LEN: " + String(step.valueCommand === undefined ? -1 : step.valueCommand.length));
            if (step.valueCommand !== undefined) Echo("[ABE]   VALUE RAW: " + step.valueCommand);
            Echo("[ABE]   STORE: " + String(step.storeCommand));

            const result = ExecutePresetCapturePlan([step]);
            totalExecuted += result.executed;
            totalFailed += result.failed;
            Echo("[ABE]   RESULT -> executed=" + String(result.executed) + " failed=" + String(result.failed));
        }
    }

    Cmd("ClearAll");
    Echo("[ABE] REFERENCE POSITION BUILD COMPLETE -> executed=" + String(totalExecuted) + " failed=" + String(totalFailed));
}

function TestNativeFanPositionBuildExecute(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] ================================");
    Echo("[ABE] NATIVE FAN POSITION BUILD EXECUTE");
    Echo("[ABE] FAN IN / FAN OUT");
    Echo("[ABE] CODE VERSION: 2026-09-11-POSFAN-1");
    Echo("[ABE] ================================");

    const buildKeys = ["FAN_IN", "FAN_OUT"];
    let totalExecuted = 0;
    let totalFailed = 0;

    for (let z = 0; z < discovery.zones.length; z++) {
        const zone = discovery.zones[z];
        const fixtures = zone.fixtures;
        if (fixtures.length === 0) continue;

        const definitions = GetPositionDefinitions(fixtures[0]);
        for (let k = 0; k < buildKeys.length; k++) {
            const key = buildKeys[k];
            let definition = undefined;
            for (let d = 0; d < definitions.length; d++) {
                if (definitions[d].key === key) {
                    definition = definitions[d];
                    break;
                }
            }
            if (definition === undefined || !definition.enabled) continue;

            const step = BuildNativePositionCaptureStep(
                fixtures,
                definition,
                GetZonePresetNumber(zone.zone, definition.offset),
            );

            Echo("[ABE] BUILD " + zone.zone.key + " -> " + definition.name);
            Echo("[ABE]   SELECTION: " + step.selectionCommand);
            Echo("[ABE]   VALUE: " + String(step.valueCommand));
            Echo("[ABE]   STORE: " + String(step.storeCommand));

            const result = ExecutePresetCapturePlan([step]);
            totalExecuted += result.executed;
            totalFailed += result.failed;
            Echo("[ABE]   RESULT -> executed=" + String(result.executed) + " failed=" + String(result.failed));
        }
    }

    Cmd("ClearAll");
    Echo("[ABE] NATIVE FAN BUILD COMPLETE -> executed=" + String(totalExecuted) + " failed=" + String(totalFailed));
}

function TestPositionMacroBuild(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] ================================");
    Echo("[ABE] POSITION MACRO BUILD");
    Echo("[ABE] NATIVE MA3 MACRO ENGINE");
    Echo("[ABE] DOWN / MID / UP / FAN IN / FAN OUT");
    Echo("[ABE] ================================");

    let created = 0;
    let failed = 0;

    for (let z = 0; z < discovery.zones.length; z++) {
        const zone = discovery.zones[z];
        if (zone.fixtures.length === 0) continue;

        if (BuildAndCreatePositionMacro(zone.zone)) {
            created++;
        }
        else {
            failed++;
        }
    }

    Cmd("ClearAll");
    Echo("[ABE] POSITION MACRO BUILD COMPLETE -> created=" + String(created) + " failed=" + String(failed));
}

function TestReferencePresetDataDump(): void {
    Echo("[ABE] ================================");
    Echo("[ABE] REFERENCE PRESET RAW DUMP TEST");
    Echo("[ABE] DEBUG 6 CODE VERSION: 2026-09-11-RAWDUMP-4");
    Echo("[ABE] >>> CURRENT SOURCE MARKER: D6-2026-09-11-4 <<<");
    Echo("[ABE] ================================");
    DumpReferencePresetData(1001, "ABE_REF_DOWN");
    Cmd("ClearAll");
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

    if (dbg === "1") {
        Echo("[ABE] DEBUG subfixture probe ON");
        DebugSubfixtures();
        return;
    }
    if (dbg === "2") {
        TestDimmerPresetBuild(discovery);
        return;
    }
    if (dbg === "3") {
        InitializeReferencePresets();
        return;
    }
    if (dbg === "4") {
        TestReferencePositionBuild(discovery);
        return;
    }
    if (dbg === "5") {
        InitializeReferencePresets();
        return;
    }
    if (dbg === "6") {
        TestReferencePresetDataDump();
        return;
    }
    if (dbg === "7") {
        TestReferencePositionBuildExecute(discovery);
        return;
    }
    if (dbg === "8") {
        TestNativeFanPositionBuildExecute(discovery);
        return;
    }
    if (dbg === "9") {
        TestPositionMacroBuild(discovery);
        return;
    }

    Echo("[ABE] UI component context is not available from direct ComponentLua entrypoint.");
    Echo("[ABE] Group Config UI is temporarily disabled until component context is wired correctly.");

    void SetupConfigCallbacks;
    void SetupGroupConfigCallbacks;
    void ShowGroupConfigUI;
    void BuildGroups;
}

export = Main;
