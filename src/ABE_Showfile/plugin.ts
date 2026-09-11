import { DiscoverPatch, DebugSubfixtures, ABEDiscoveredPatch } from "./Fixtures/Discovery";
import { SetupConfigCallbacks } from "./Core/ConfigUI";
import { SetupGroupConfigCallbacks, ShowGroupConfigUI } from "./Groups/ConfigUI";
import { BuildGroups } from "./Groups/Manager";
import { BuildDimmerCapturePlan } from "./Presets/Dimmer";
import { GetPositionDefinitions } from "./Presets/Definitions";
import { InitializeReferencePresets, DumpReferencePresetData, ReadPositionReferenceCalibrationFromPresets } from "./Presets/PositionCalibrationRuntime";
import { ResolvePositionPreset } from "./Presets/PositionResolver";
import { BuildReferencePositionCaptureStep } from "./Presets/Position";
import { GetZonePresetNumber } from "./Presets/Numbers";
import { ExecutePresetCapturePlan } from "./Presets/Builder";

function ReportDiscovery(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] DISCOVERY REPORT");
    Echo("[ABE] =======================================");

    for (let i = 0; i < discovery.zones.length; i++) {
        const zone = discovery.zones[i];
        let cells = 0;
        for (let f = 0; f < zone.fixtures.length; f++) {
            cells += zone.fixtures[f].subfixtureCount;
        }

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

        const references: { fixtureNumber: number; calibration: NonNullable<ReturnType<typeof ReadPositionReferenceCalibrationFromPresets>> }[] = [];
        for (let i = 0; i < fixtures.length; i++) {
            const calibration = ReadPositionReferenceCalibrationFromPresets(fixtures[i].number);
            if (calibration !== null) references.push({ fixtureNumber: fixtures[i].number, calibration });
        }
        if (references.length === 0) continue;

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
                references,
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
    Echo("[ABE] CODE VERSION: 2026-09-10-POSFIX-1");
    Echo("[ABE] ================================");

    const buildKeys = ["DOWN", "MID", "UP", "CENTER"];
    let totalExecuted = 0;
    let totalFailed = 0;

    for (let z = 0; z < discovery.zones.length; z++) {
        const zone = discovery.zones[z];
        const fixtures = zone.fixtures;
        if (fixtures.length === 0) continue;

        const references: { fixtureNumber: number; calibration: NonNullable<ReturnType<typeof ReadPositionReferenceCalibrationFromPresets>> }[] = [];
        for (let i = 0; i < fixtures.length; i++) {
            const calibration = ReadPositionReferenceCalibrationFromPresets(fixtures[i].number);
            if (calibration !== null) references.push({ fixtureNumber: fixtures[i].number, calibration });
        }

        if (references.length !== fixtures.length) {
            Echo("[ABE] " + zone.zone.key + " -> skipped: not every fixture has DOWN/MID/UP calibration");
            continue;
        }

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
                references,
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

function TestReferencePositionDirectCmd(): void {
    Echo("[ABE] ================================");
    Echo("[ABE] DIRECT CMD TEST");
    Echo("[ABE] CODE VERSION: 2026-09-10-POSFIX-1");
    Echo("[ABE] ================================");
    Cmd("ClearAll");
    Cmd("Fixture 1001");
    Cmd('Attribute "Pan" At 50');
    Cmd('Attribute "Tilt" At 40');
    Cmd('Store Preset 2.1099 "ABE_DIRECT_TEST" /Overwrite /NoConfirmation');
    Cmd("ClearAll");
    Echo("[ABE] DIRECT CMD TEST COMPLETE");
}

function TestReferencePresetDataDump(): void {
    Echo("[ABE] ================================");
    Echo("[ABE] REFERENCE PRESET RAW DUMP TEST");
    Echo("[ABE] ================================");
    DumpReferencePresetData(1001, "ABE_REF_DOWN");
    Cmd("ClearAll");
}

function Main(...pluginArgs: any[]): void {
    const pluginName = pluginArgs[0];
    const componentName = pluginArgs[1];
    const signalTable = pluginArgs[2];
    const pluginComponent = pluginArgs[3];

    void pluginName;
    void componentName;

    Echo("=====================================");
    Echo("ABE SHOWFILE");
    Echo("=====================================");

    if (signalTable === undefined || pluginComponent === undefined) {
        Echo("[ABE] ERROR: plugin runtime arguments missing");
        Echo("[ABE] pluginName=" + String(pluginName));
        Echo("[ABE] componentName=" + String(componentName));
        Echo("[ABE] signalTable=" + String(signalTable));
        Echo("[ABE] pluginComponent=" + String(pluginComponent));
        return;
    }

    SetupConfigCallbacks(signalTable, pluginComponent);
    SetupGroupConfigCallbacks(signalTable, pluginComponent);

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
        TestReferencePositionDirectCmd();
        return;
    }

    ShowGroupConfigUI(discovery, (config, zoneId) => {
        void config;
        BuildGroups(discovery);
        Echo("[ABE] GROUP BUILD REQUESTED FOR ZONE " + String(zoneId));
    });
}

export = Main;
