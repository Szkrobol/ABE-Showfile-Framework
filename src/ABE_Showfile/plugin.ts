import {
    ShowConfigUI,
    SetupConfigCallbacks,
} from "./Core";

import {
    DiscoverPatch,
    GetZoneSubfixtureCount,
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
} from "./Groups";

import {
    ABEGroup,
} from "./Groups/Types";


// MA3 przekazuje do modułu:
// 1 = pluginName
// 2 = componentName
// 3 = signalTable
// 4 = myHandle

const pluginArgs = [...$vararg];

const pluginName =
    pluginArgs[0];

const componentName =
    pluginArgs[1];

const signalTable =
    pluginArgs[2];

const pluginComponent =
    pluginArgs[3];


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


function FormatCapabilities(
    caps: ABECapabilities,
): string {
    const parts: string[] = [];

    for (
        let i = 0;
        i < CapabilityLabels.length;
        i++
    ) {
        const entry = CapabilityLabels[i];

        if (
            entry[1](caps)
        ) {
            parts.push(entry[0]);
        }
    }

    if (
        parts.length === 0
    ) {
        return "(-)";
    }

    return parts.join(" ");
}


function ReportDiscovery(
    discovery: ABEDiscoveredPatch,
): void {
    Echo(
        "[ABE] ================================",
    );

    Echo(
        "[ABE] ABE DISCOVERY REPORT",
    );

    Echo(
        "[ABE] ================================",
    );

    for (
        let i = 0;
        i < discovery.zones.length;
        i++
    ) {
        const zone: ABEDiscoveredZone =
            discovery.zones[i];

        Echo(
            "[ABE] " +
            zone.zone.key +
            " " +
            zone.zone.name +
            "  fixtures=" +
            String(zone.fixtures.length) +
            "  cells=" +
            String(
                GetZoneSubfixtureCount(zone),
            ),
        );

        for (
            let j = 0;
            j < zone.fixtures.length;
            j++
        ) {
            const fixture =
                zone.fixtures[j];

            Echo(
                "[ABE]   " +
                String(fixture.number) +
                "  " +
                fixture.name +
                "  cells=" +
                String(fixture.subfixtureCount) +
                "  [" +
                FormatCapabilities(
                    fixture.capabilities,
                ) +
                "]",
            );
        }
    }

    Echo(
        "[ABE] Total cells across patch: " +
        String(discovery.totalSubfixtures),
    );

    Echo(
        "[ABE] ================================",
    );
}


function ReportGroups(
    groups: ABEGroup[],
): void {
    Echo(
        "[ABE] ================================",
    );

    Echo(
        "[ABE] GROUPS (" +
        String(groups.length) +
        ")",
    );

    Echo(
        "[ABE] ================================",
    );

    for (
        let i = 0;
        i < groups.length;
        i++
    ) {
        const group = groups[i];

        Echo(
            "[ABE] " +
            String(group.number) +
            "  " +
            group.name +
            "  [" +
            group.role +
            "]",
        );
    }
}


function Main(
    displayHandle: number,
    args: unknown,
): void {

    Echo(
        "=====================================",
    );

    Echo(
        "ABE SHOWFILE",
    );

    Echo(
        "=====================================",
    );

    SetupConfigCallbacks(
        signalTable,
        pluginComponent,
    );

    /*
     * Read existing MA3 patch
     * and convert it into
     * the ABE fixture model.
     */

    const discovery =
        DiscoverPatch();

    if (
        discovery === null
    ) {
        Echo(
            "[ABE] Patch discovery failed.",
        );

        return;
    }

    ReportDiscovery(
        discovery,
    );

    /*
         * DRY RUN support (plan chapter 30: SAFE BUILD).
         *
         * Set the global variable ABE_DryRun = "1" (SetVar "ABE_DryRun" "1")
         * to run ABE in report-only mode: it discovers the patch, inspects
         * capabilities and validates, but does NOT store any groups. Useful
         * to check a new patch before committing to a build.
         */
        const dryRun: boolean =
            (GetVar(GlobalVars(), "ABE_DryRun") === "1");

        if (
            dryRun
        ) {
            Echo(
                "[ABE] DRY RUN - groups will NOT be built.",
            );

            Echo(
                "[ABE] Unset ABE_DryRun to build.",
            );
        }
        else {
            const groups =
                BuildGroups(
                    discovery,
                );

            ReportGroups(
                groups,
            );
        }

        ShowConfigUI();
    }

export = Main;