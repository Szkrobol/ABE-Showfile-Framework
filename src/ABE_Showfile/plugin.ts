import {
    ShowConfigUI,
    SetupConfigCallbacks,
} from "./Core";
import {
    DiscoverPatch,
    GetZoneSubfixtureCount,
    DebugSubfixtures,
    ABEDiscoveredPatch,
    ABEDiscoveredZone,
} from "./Fixtures/Discovery";
import { ABECapabilities } from "./Fixtures/Types";
import {
    BuildGroups,
    BuildFixtureOddEvenGroups,
    BuildPositionGroups,
    SetupGroupConfigCallbacks,
    ShowGroupConfigUI,
} from "./Groups";
import { ABEGroup } from "./Groups/Types";
import { ABEGroupBuildConfig } from "./Groups/Config";
import {
    ResolvePositionPreset,
    ReportResolvedPosition,
    ReportDimmerCapturePlan,
    BuildDimmerCapturePlan,
    ExecutePresetCapturePlan,
    InitializeReferencePresets,
    ReadPositionReferenceCalibrationFromPresets,
    BuildReferencePositionCaptureStep,
    GetPositionDefinitions,
    GetZonePresetNumber,
    DumpReferencePresetData,
} from "./Presets";

const pluginArgs = [...$vararg];
const pluginName = pluginArgs[0];
const componentName = pluginArgs[1];
const signalTable = pluginArgs[2];
const pluginComponent = pluginArgs[3];

const CapabilityLabels: Array<[string, (c: ABECapabilities) => boolean]> = [
    ["DIM", (c) => c.dimmer], ["PAN", (c) => c.pan], ["TILT", (c) => c.tilt],
    ["COL", (c) => c.color], ["ZOO", (c) => c.zoom], ["FOC", (c) => c.focus],
    ["G1", (c) => c.gobo1], ["G2", (c) => c.gobo2], ["PRI", (c) => c.prism],
    ["FRO", (c) => c.frost], ["STR", (c) => c.strobe],
];

function FormatCapabilities(caps: ABECapabilities): string {
    const parts: string[] = [];
    for (let i = 0; i < CapabilityLabels.length; i++) {
        const entry = CapabilityLabels[i];
        if (entry[1](caps)) parts.push(entry[0]);
    }
    return parts.length === 0 ? "(-)" : parts.join(" ");
}

function ReportDiscovery(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] ================================");
    Echo("[ABE] ABE DISCOVERY REPORT");
    Echo("[ABE] ================================");
    for (let i = 0; i < discovery.zones.length; i++) {
        const zone: ABEDiscoveredZone = discovery.zones[i];
        Echo("[ABE] " + zone.zone.key + " " + zone.zone.name + "  fixtures=" + String(zone.fixtures.length) + "  cells=" + String(GetZoneSubfixtureCount(zone)));
        for (let j = 0; j < zone.fixtures.length; j++) {
            const fixture = zone.fixtures[j];
            Echo("[ABE]   " + String(fixture.number) + "  " + fixture.name + "  cells=" + String(fixture.subfixtureCount) + "  [" + FormatCapabilities(fixture.capabilities) + "]");
        }
    }
    Echo("[ABE] Total cells across patch: " + String(discovery.totalSubfixtures));
    Echo("[ABE] ================================");
}

function ReportGroups(groups: ABEGroup[]): void {
    Echo("[ABE] ================================");
    Echo("[ABE] GROUPS (" + String(groups.length) + ")");
    Echo("[ABE] ================================");
    for (let i = 0; i < groups.length; i++) {
        const group = groups[i];
        Echo("[ABE] " + String(group.number) + "  " + group.name + "  [" + group.role + "]");
    }
}

function ReportPositionEngine(discovery: ABEDiscoveredPatch): void {
    const keys = ["DOWN", "MID", "UP", "CENTER", "FAN_IN", "FAN_OUT", "X"];
    Echo("[ABE] ================================");
    Echo("[ABE] POSITION ENGINE DEBUG");
    Echo("[ABE] ================================");
    for (let i = 0; i < discovery.zones.length; i++) {
        const zone = discovery.zones[i];
        Echo("[ABE] " + zone.zone.key + " " + zone.zone.name);
        for (let j = 0; j < keys.length; j++) {
            const key = keys[j];
            const results = ResolvePositionPreset(zone.fixtures, key);
            Echo("[ABE]   " + key + " -> " + String(results.length) + " targets");
            if (results.length > 0 && key === "MID") ReportResolvedPosition(results);
        }
        for (let j = 0; j < zone.fixtures.length; j++) ReportDimmerCapturePlan(zone.fixtures[j]);
    }
}

function GetZoneDiscovery(discovery: ABEDiscoveredPatch, zoneId: number): ABEDiscoveredPatch | null {
    for (let i = 0; i < discovery.zones.length; i++) {
        if (discovery.zones[i].zone.id === zoneId) {
            return { zones: [discovery.zones[i]], totalSubfixtures: GetZoneSubfixtureCount(discovery.zones[i]) };
        }
    }
    return null;
}

function BuildConfiguredGroups(discovery: ABEDiscoveredPatch, config: ABEGroupBuildConfig, zoneId: number): void {
    Echo("[ABE] GROUP CONFIG CONFIRMED");
    Echo("[ABE] Building selected zone -> Z" + String(zoneId).padStart(2, "0"));
    const zoneDiscovery = GetZoneDiscovery(discovery, zoneId);
    if (zoneDiscovery === null) { Echo("[ABE] Selected zone not found -> aborting group build."); return; }

    const groups = BuildGroups(zoneDiscovery);
    const fixtureOddEvenGroups = BuildFixtureOddEvenGroups(zoneDiscovery);
    for (let i = 0; i < fixtureOddEvenGroups.length; i++) groups.push(fixtureOddEvenGroups[i]);

    const positionGroups = BuildPositionGroups(zoneDiscovery, config.positionGroups);
    for (let i = 0; i < positionGroups.length; i++) groups.push(positionGroups[i]);

    ReportGroups(groups);
    Echo("[ABE] GROUP CONFIG COMPLETE -> Z" + String(zoneId).padStart(2, "0") + " / " + String(config.entries.length) + " configured entries");
}

function TestDimmerPresetBuild(discovery: ABEDiscoveredPatch): void {
    const zoneDiscovery = GetZoneDiscovery(discovery, 4);
    if (zoneDiscovery === null) { Echo("[ABE] DIMMER TEST -> Z04 not found"); return; }
    Echo("[ABE] ================================");
    Echo("[ABE] DIMMER PRESET TEST -> Z04");
    Echo("[ABE] ================================");
    for (let i = 0; i < zoneDiscovery.zones.length; i++) {
        const zone = zoneDiscovery.zones[i];
        for (let j = 0; j < zone.fixtures.length; j++) {
            const fixture = zone.fixtures[j];
            const steps = BuildDimmerCapturePlan(fixture);
            if (steps.length === 0) { Echo("[ABE]   " + fixture.name + " -> no dimmer capability, skipped"); continue; }
            Echo("[ABE]   BUILD " + fixture.name + " -> " + String(steps.length) + " presets");
            const result = ExecutePresetCapturePlan(steps);
            Echo("[ABE]   RESULT " + fixture.name + " -> executed=" + String(result.executed) + " failed=" + String(result.failed));
        }
    }
}

function TestReferencePresetInitialization(): void {
    Echo("[ABE] ================================");
    Echo("[ABE] REFERENCE PRESET INITIALIZATION TEST");
    Echo("[ABE] ================================");
    InitializeReferencePresets();
}

function TestReferencePresets(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] ================================");
    Echo("[ABE] REFERENCE PRESET TEST");
    Echo("[ABE] ABE_REF_DOWN / ABE_REF_MID / ABE_REF_UP");
    Echo("[ABE] ================================");
    let complete = 0;
    let incomplete = 0;
    for (let z = 0; z < discovery.zones.length; z++) {
        const zone = discovery.zones[z];
        Echo("[ABE] ZONE " + zone.zone.key + " " + zone.zone.name);
        for (let i = 0; i < zone.fixtures.length; i++) {
            const fixture = zone.fixtures[i];
            const calibration = ReadPositionReferenceCalibrationFromPresets(fixture.number);
            if (calibration === null) {
                incomplete++;
                Echo("[ABE]   " + String(fixture.number) + " " + fixture.name + " -> INCOMPLETE");
                continue;
            }
            complete++;
            Echo("[ABE]   " + String(fixture.number) + " " + fixture.name + " -> DOWN=" + String(calibration.down.pan) + "/" + String(calibration.down.tilt) + " MID=" + String(calibration.mid.pan) + "/" + String(calibration.mid.tilt) + " UP=" + String(calibration.up.pan) + "/" + String(calibration.up.tilt));
        }
    }
    Cmd("ClearAll");
    Echo("[ABE] REFERENCE TEST -> complete=" + String(complete) + " incomplete=" + String(incomplete));
}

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
            const step = BuildReferencePositionCaptureStep(
                fixtures,
                definition,
                GetZonePresetNumber(zone.zone, definition.offset),
                targets,
                references,
            );
            Echo("[ABE] " + zone.zone.key + " -> " + definition.name);
            Echo("[ABE]   VALUE: " + String(step.valueCommand));
            Echo("[ABE]   STORE: " + step.storeCommand);
        }
    }
    Cmd("ClearAll");
}

/**
 * Executes only the position presets that can be derived safely from the
 * three straight DOWN/MID/UP references. CENTER is the first real interpolation
 * test: its Z is between the three references, so PAN/TILT are interpolated.
 *
 * FAN_IN/FAN_OUT/X are deliberately excluded here. Their XY geometry cannot be
 * calibrated from straight vertical references alone and must not be synthesized
 * as fake PAN values.
 */
function TestReferencePositionBuildExecute(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] ================================");
    Echo("[ABE] REFERENCE POSITION BUILD EXECUTE");
    Echo("[ABE] DOWN / MID / UP / CENTER");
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

function Main(displayHandle: number, args: unknown): void {
    Echo("=====================================");
    Echo("ABE SHOWFILE");
    Echo("=====================================");
    SetupConfigCallbacks(signalTable, pluginComponent);
    SetupGroupConfigCallbacks(signalTable, pluginComponent);
    const dbg: string | undefined = GetVar(GlobalVars(), "ABE_Debug");
    if (dbg === "1") { Echo("[ABE] DEBUG subfixture probe ON"); DebugSubfixtures(); }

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

    ShowGroupConfigUI(discovery, (config, zoneId) => { BuildConfiguredGroups(discovery, config, zoneId); });
}

export = Main;
