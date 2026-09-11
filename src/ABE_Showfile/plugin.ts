import { DiscoverPatch, DebugSubfixtures, ABEDiscoveredPatch } from "./Fixtures/Discovery";
import { SetupConfigCallbacks } from "./Core/ConfigUI";
import { SetupGroupConfigCallbacks, ShowGroupConfigUI } from "./Groups/ConfigUI";
import { BuildGroups } from "./Groups/Manager";
import { BuildDimmerCapturePlan } from "./Presets/Dimmer";
import { GetPositionDefinitions } from "./Presets/Definitions";
import { InitializeReferencePresets, DumpReferencePresetData } from "./Presets/PositionCalibrationRuntime";
import { ResolvePositionPreset } from "./Presets/PositionResolver";
import { BuildReferencePositionCaptureStep } from "./Presets/Position";
import { GetGlobalPositionPresetNumber } from "./Presets/Numbers";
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

function TestReferencePositionBuild(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] ================================");
    Echo("[ABE] GLOBAL POSITION BUILD TEST");
    Echo("[ABE] PRESETS 1..8 / REFERENCES 500..502");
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
                GetGlobalPositionPresetNumber(definition.offset),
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
    Echo("[ABE] GLOBAL POSITION BUILD EXECUTE");
    Echo("[ABE] STRAIGHT LOW / MID / UP / FAN IN / FAN OUT / CENTER / X / 3 FAN");
    Echo("[ABE] CODE VERSION: 2026-09-11-GLOBALPOS-1");
    Echo("[ABE] ================================");

    Cmd("ClearAll");
    Cmd("Delete Preset 2.1 Thru 2.8");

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

            const targets = ResolvePositionPreset(fixtures, definition.key);
            const step = BuildReferencePositionCaptureStep(
                fixtures,
                definition,
                GetGlobalPositionPresetNumber(definition.offset),
                targets,
            );

            Echo("[ABE] BUILD " + zone.zone.key + " -> " + definition.name + " (#" + String(GetGlobalPositionPresetNumber(definition.offset)) + ")");
            Echo("[ABE]   VALUE: " + String(step.valueCommand));
            Echo("[ABE]   STORE: " + String(step.storeCommand));

            const result = ExecutePresetCapturePlan([step]);
            totalExecuted += result.executed;
            totalFailed += result.failed;
        }
    }

    Cmd("ClearAll");
    Echo("[ABE] GLOBAL POSITION BUILD COMPLETE -> executed=" + String(totalExecuted) + " failed=" + String(totalFailed));
}

function TestPositionMacroBuild(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] ================================");
    Echo("[ABE] GLOBAL POSITION MACRO BUILD");
    Echo("[ABE] NATIVE MA3 POSITION WIZARD ENGINE");
    Echo("[ABE] PRESETS 1..8 / REFERENCES 500..502");
    Echo("[ABE] ================================");

    const created = BuildAndCreatePositionMacro(discovery);

    Cmd("ClearAll");
    Echo("[ABE] GLOBAL POSITION MACRO BUILD COMPLETE -> created=" + String(created));
    Echo("[ABE] Run Macro 1 to build the global position presets.");
}

function TestReferencePresetDataDump(): void {
    Echo("[ABE] ================================");
    Echo("[ABE] REFERENCE PRESET RAW DUMP TEST");
    Echo("[ABE] DEBUG 6 CODE VERSION: 2026-09-11-RAWDUMP-5");
    Echo("[ABE] >>> REFERENCES ARE 500 / 501 / 502 <<<");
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
        TestReferencePositionBuildExecute(discovery);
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
