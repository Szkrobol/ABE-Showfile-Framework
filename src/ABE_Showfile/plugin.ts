import { DiscoverPatch, ReportDiscovery } from "./Fixtures/Discovery";
import { ABEDiscoveredPatch } from "./Fixtures/Types";
import { GetVar, GlobalVars, Cmd, Echo } from "grandma3-types";
import { SetupConfigCallbacks, ShowGroupConfigUI } from "./Core/ConfigUI";
import { SetupGroupConfigCallbacks } from "./Groups/ConfigUI";
import { BuildConfiguredGroups } from "./Groups/Builder";
import { TestDimmerPresetBuild } from "./Presets/Dimmer";
import { GetPositionDefinitions } from "./Presets/Definitions";
import { TestReferencePresetInitialization, DumpReferencePresetData, ReadPositionReferenceCalibrationFromPresets } from "./Presets/PositionCalibrationRuntime";
import { ResolvePositionPreset } from "./Presets/PositionResolver";
import { BuildReferencePositionCaptureStep } from "./Presets/Position";
import { GetZonePresetNumber } from "./Presets/Numbers";
import { ExecutePresetCapturePlan } from "./Presets/Builder";

function TestReferencePresetDataDump(): void {
    Echo("[ABE] ================================");
    Echo("[ABE] REFERENCE PRESET RAW DUMP TEST");
    Echo("[ABE] ================================");
    DumpReferencePresetData(1001, "ABE_REF_DOWN");
    Cmd("ClearAll");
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
            const step = BuildReferencePositionCaptureStep(fixtures, definition, GetZonePresetNumber(zone.zone, definition.offset), targets, references);
            Echo("[ABE] " + zone.zone.key + " -> " + definition.name);
            Echo("[ABE]   VALUE: " + String(step.valueCommand));
            Echo("[ABE]   STORE: " + step.storeCommand);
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
                if (definitions[d].key === key) { definition = definitions[d]; break; }
            }
            if (definition === undefined || !definition.enabled) continue;

            const targets = ResolvePositionPreset(fixtures, key);
            const step = BuildReferencePositionCaptureStep(fixtures, definition, GetZonePresetNumber(zone.zone, definition.offset), targets, references);
            Echo("[ABE] BUILD " + zone.zone.key + " -> " + definition.name);
            Echo("[ABE]   VALUE: " + String(step.valueCommand));
            Echo("[ABE]   VALUE LEN: " + String(step.valueCommand === undefined ? -1 : step.valueCommand.length));
            if (step.valueCommand !== undefined) Echo("[ABE]   VALUE RAW: " + step.valueCommand);
            Echo("[ABE]   STORE: " + step.storeCommand);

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

function Main(displayHandle: number, args: unknown): void {
    Echo("=====================================");
    Echo("ABE SHOWFILE");
    Echo("=====================================");
    SetupConfigCallbacks(signalTable, pluginComponent);
    SetupGroupConfigCallbacks(signalTable, pluginComponent);
    const dbg: string | undefined = GetVar(GlobalVars(), "ABE_Debug");
    if (dbg === "1") Echo("[ABE] DEBUG subfixture probe ON");
    const discovery = DiscoverPatch();
    if (discovery === null) { Echo("[ABE] Patch discovery failed."); return; }
    ReportDiscovery(discovery);
    if (dbg === "1") ReportPositionEngine(discovery);
    if (dbg === "2") { TestDimmerPresetBuild(discovery); return; }
    if (dbg === "3") { TestReferencePresets(discovery); return; }
    if (dbg === "4") { TestReferencePositionBuild(discovery); return; }
    if (dbg === "5") { TestReferencePresetInitialization(); return; }
    if (dbg === "6") { TestReferencePresetDataDump(); return; }
    if (dbg === "7") { TestReferencePositionBuildExecute(discovery); return; }
    if (dbg === "8") { TestReferencePositionDirectCmd(); return; }
    ShowGroupConfigUI(discovery, (config, zoneId) => { BuildConfiguredGroups(discovery, config, zoneId); });
}

export = Main;