import {
    ShowConfigUI,
    SetupConfigCallbacks,
} from "./Core";

import {
    DiscoverPatch,
    GetZoneSubfixtureCount,
    DebugSubfixtures,
} from "./Fixtures/Discovery";

import {
    ABEDiscoveredPatch,
    ABEDiscoveredZone,
} from "./Fixtures/Discovery";

import {
    ABECapabilities,
} from "./Fixtures/Types";

import {
    BuildGroups,
    BuildFixtureOddEvenGroups,
    SetupGroupConfigCallbacks,
    ShowGroupConfigUI,
} from "./Groups";

import {
    ABEGroup,
} from "./Groups/Types";

import {
    ABEGroupBuildConfig,
} from "./Groups/Config";

import {
    ResolvePositionPreset,
    ReportResolvedPosition,
    ReportDimmerCapturePlan,
    BuildDimmerCapturePlan,
    ExecutePresetCapturePlan,
    CapturePositionReference,
    ReportPositionReferenceCalibration,
} from "./Presets";


const pluginArgs = [...$vararg];

const pluginName = pluginArgs[0];
const componentName = pluginArgs[1];
const signalTable = pluginArgs[2];
const pluginComponent = pluginArgs[3];


const CapabilityLabels: Array<[string, (c: ABECapabilities) => boolean]> = [
    ["DIM", (c) => c.dimmer],
    ["PAN", (c) => c.pan],
    ["TILT", (c) => c.tilt],
    ["COL", (c) => c.color],
    ["ZOO", (c) => c.zoom],
    ["FOC", (c) => c.focus],
    ["G1", (c) => c.gobo1],
    ["G2", (c) => c.gobo2],
    ["PRI", (c) => c.prism],
    ["FRO", (c) => c.frost],
    ["STR", (c) => c.strobe],
];


function FormatCapabilities(caps: ABECapabilities): string {
    const parts: string[] = [];

    for (let i = 0; i < CapabilityLabels.length; i++) {
        const entry = CapabilityLabels[i];
        if (entry[1](caps)) parts.push(entry[0]);
    }

    if (parts.length === 0) return "(-)";
    return parts.join(" ");
}


function ReportDiscovery(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] ================================");
    Echo("[ABE] ABE DISCOVERY REPORT");
    Echo("[ABE] ================================");

    for (let i = 0; i < discovery.zones.length; i++) {
        const zone: ABEDiscoveredZone = discovery.zones[i];

        Echo(
            "[ABE] " + zone.zone.key + " " + zone.zone.name +
            "  fixtures=" + String(zone.fixtures.length) +
            "  cells=" + String(GetZoneSubfixtureCount(zone)),
        );

        for (let j = 0; j < zone.fixtures.length; j++) {
            const fixture = zone.fixtures[j];

            Echo(
                "[ABE]   " + String(fixture.number) + "  " +
                fixture.name + "  cells=" + String(fixture.subfixtureCount) +
                "  [" + FormatCapabilities(fixture.capabilities) + "]",
            );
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
        Echo(
            "[ABE] " + String(group.number) + "  " +
            group.name + "  [" + group.role + "]",
        );
    }
}


function ReportPositionEngine(
    discovery: ABEDiscoveredPatch,
): void {
    const keys = [
        "DOWN",
        "MID",
        "UP",
        "CENTER",
        "FAN_IN",
        "FAN_OUT",
        "X",
    ];

    Echo("[ABE] ================================");
    Echo("[ABE] POSITION ENGINE DEBUG");
    Echo("[ABE] ================================");

    for (let i = 0; i < discovery.zones.length; i++) {
        const zone = discovery.zones[i];

        Echo(
            "[ABE] " + zone.zone.key + " " + zone.zone.name,
        );

        for (let j = 0; j < keys.length; j++) {
            const key = keys[j];
            const results = ResolvePositionPreset(
                zone.fixtures,
                key,
            );

            Echo(
                "[ABE]   " + key +
                " -> " + String(results.length) + " targets",
            );

            if (results.length > 0 && key === "MID") {
                ReportResolvedPosition(results);
            }
        }

        for (let j = 0; j < zone.fixtures.length; j++) {
            ReportDimmerCapturePlan(zone.fixtures[j]);
        }
    }
}


function GetZoneDiscovery(
    discovery: ABEDiscoveredPatch,
    zoneId: number,
): ABEDiscoveredPatch | null {
    for (let i = 0; i < discovery.zones.length; i++) {
        if (discovery.zones[i].zone.id === zoneId) {
            return {
                zones: [discovery.zones[i]],
                totalSubfixtures: GetZoneSubfixtureCount(discovery.zones[i]),
            };
        }
    }

    return null;
}


function BuildConfiguredGroups(
    discovery: ABEDiscoveredPatch,
    config: ABEGroupBuildConfig,
    zoneId: number,
): void {
    Echo("[ABE] GROUP CONFIG CONFIRMED");
    Echo("[ABE] Building selected zone -> Z" + String(zoneId).padStart(2, "0"));

    const zoneDiscovery = GetZoneDiscovery(discovery, zoneId);
    if (zoneDiscovery === null) {
        Echo("[ABE] Selected zone not found -> aborting group build.");
        return;
    }

    const groups = BuildGroups(zoneDiscovery);

    const fixtureOddEvenGroups = BuildFixtureOddEvenGroups(zoneDiscovery);

    for (let i = 0; i < fixtureOddEvenGroups.length; i++) {
        groups.push(fixtureOddEvenGroups[i]);
    }

    ReportGroups(groups);

    Echo(
        "[ABE] GROUP CONFIG COMPLETE -> Z" +
        String(zoneId).padStart(2, "0") +
        " / " + String(config.entries.length) + " configured entries",
    );
}


function TestDimmerPresetBuild(
    discovery: ABEDiscoveredPatch,
): void {
    const zoneDiscovery = GetZoneDiscovery(discovery, 4);

    if (zoneDiscovery === null) {
        Echo("[ABE] DIMMER TEST -> Z04 not found");
        return;
    }

    Echo("[ABE] ================================");
    Echo("[ABE] DIMMER PRESET TEST -> Z04");
    Echo("[ABE] ================================");

    for (let i = 0; i < zoneDiscovery.zones.length; i++) {
        const zone = zoneDiscovery.zones[i];

        for (let j = 0; j < zone.fixtures.length; j++) {
            const fixture = zone.fixtures[j];
            const steps = BuildDimmerCapturePlan(fixture);

            if (steps.length === 0) {
                Echo(
                    "[ABE]   " + fixture.name +
                    " -> no dimmer capability, skipped",
                );
                continue;
            }

            Echo(
                "[ABE]   BUILD " + fixture.name +
                " -> " + String(steps.length) + " presets",
            );

            const result = ExecutePresetCapturePlan(steps);

            Echo(
                "[ABE]   RESULT " + fixture.name +
                " -> executed=" + String(result.executed) +
                " failed=" + String(result.failed),
            );
        }
    }
}


function TestPositionCalibration(): void {
    const fixtureValue = GetVar(GlobalVars(), "ABE_CalFixture");
    const keyValue = GetVar(GlobalVars(), "ABE_CalKey");

    if (fixtureValue === null || keyValue === null) {
        Echo("[ABE] CALIBRATION TEST -> set ABE_CalFixture and ABE_CalKey");
        Echo("[ABE] ABE_CalKey = DOWN / MID / UP");
        return;
    }

    const fixtureNumber = Number(fixtureValue);
    const key = String(keyValue);

    if (fixtureNumber !== fixtureNumber) {
        Echo("[ABE] CALIBRATION TEST -> invalid fixture number");
        return;
    }

    if (key !== "DOWN" && key !== "MID" && key !== "UP") {
        Echo("[ABE] CALIBRATION TEST -> invalid key: " + key);
        return;
    }

    CapturePositionReference(
        fixtureNumber,
        key,
    );

    ReportPositionReferenceCalibration(fixtureNumber);
}


function Main(
    displayHandle: number,
    args: unknown,
): void {
    Echo("=====================================");
    Echo("ABE SHOWFILE");
    Echo("=====================================");

    SetupConfigCallbacks(signalTable, pluginComponent);
    SetupGroupConfigCallbacks(signalTable, pluginComponent);

    const dbg: string | undefined =
        GetVar(GlobalVars(), "ABE_Debug");

    if (dbg === "1") {
        Echo("[ABE] DEBUG subfixture probe ON");
        DebugSubfixtures();
    }

    if (dbg === "3") {
        TestPositionCalibration();
        return;
    }

    const discovery = DiscoverPatch();

    if (discovery === null) {
        Echo("[ABE] Patch discovery failed.");
        return;
    }

    ReportDiscovery(discovery);

    if (dbg === "1") {
        ReportPositionEngine(discovery);
    }

    if (dbg === "2") {
        TestDimmerPresetBuild(discovery);
        return;
    }

    /*
     * Group creation is intentionally deferred until the operator
     * confirms the group configuration in the GUI.
     */
    ShowGroupConfigUI(
        discovery,
        (config, zoneId) => {
            BuildConfiguredGroups(discovery, config, zoneId);
        },
    );
}

export = Main;
