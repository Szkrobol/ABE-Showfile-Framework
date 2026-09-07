import {
    ABEZone,
    LoadZones,
} from "../Core/Zones";

import {
    ABEFixture,
    ABEGroupingFixture,
    ABESubFixture,
} from "./Types";

import {
    DetectCapabilities,
} from "./Capabilities";

import {
    GetGroupingFixtureNumber,
} from "./Numbers";

import {
    GetPatchContext,
    FindGroupingFixture,
    GetPatchedFixtureNumber,
    GetPatchedFixtureName,
    GetObjectChildren,
} from "./Patch";

import {
    ValidateDiscovery,
    DebugValidation,
} from "./Validation";


export interface ABEDiscoveredZone {

    zone: ABEZone;

    grouping:
        ABEGroupingFixture | null;

    fixtures:
        ABEFixture[];
}


export interface ABEDiscoveredPatch {

    zones:
        ABEDiscoveredZone[];

    /* Total number of subfixtures (cells) discovered across the patch. */
    totalSubfixtures: number;
}


function CreateGroupingModel(
    zone: ABEZone,
): ABEGroupingFixture {

    return {
        number:
            GetGroupingFixtureNumber(
                zone,
            ),

        name:
            zone.name,

        zone,
    };
}


/*
 * DEBUG probe: enumerate the raw subfixture data from grandMA3 and
 * report it so we can see exactly how the console exposes instances.
 * Triggered by SetVar $ABE_Debug "1".
 */
export function DebugSubfixtures(): void {
    let total: number = 0;

    try {
        total = GetSubfixtureCount();
    }
    catch (err) {
        total = 0;
    }

    Echo(
        "[ABE] DEBUG GetSubfixtureCount() = " +
        String(total),
    );

    const limit: number = total > 30 ? 30 : total;

        for (
            let i = 0;
            i < limit;
            i++
        ) {
            let sf: any = null;
            let ok: boolean = true;

            try {
                sf = GetSubfixture(i);
            }
            catch (err) {
                ok = false;
            }

            if (
                !ok ||
                sf == null
            ) {
                continue;
            }

            let noMsg: string = "-";
            let nameMsg: string = "-";
            let fidMsg: string = "-";
            let parentNoMsg: string = "-";
            let hasFixture: string = "no";

            /* Try to read sf.fixture.fixture (parent reference) and parent.no */
            try {
                const fixtureRef: any = (sf as any).fixture;

                if (
                    fixtureRef != null
                ) {
                    hasFixture = "yes";
                    const pno: unknown = (fixtureRef as any).no;
                    if (typeof pno === "number") {
                        parentNoMsg = String(pno);
                    }
                    else if (typeof pno === "string") {
                        parentNoMsg = pno;
                    }
                }
            }
            catch (err) {}

            try {
                const n: unknown = (sf as any).no;
                if (typeof n === "number") noMsg = String(n);
                else if (typeof n === "string") noMsg = n;
            }
            catch (err) {}

            try {
                const n: unknown = (sf as any).name;
                if (typeof n === "string") nameMsg = n;
            }
            catch (err) {}

            try {
                const f: unknown = (sf as any).fid;
                if (typeof f === "number") fidMsg = String(f);
                else if (typeof f === "string") fidMsg = f;
            }
            catch (err) {}

            Echo(
                "[ABE] SFixture " +
                String(i) +
                "  no=" +
                noMsg +
                "  name=" +
                nameMsg +
                "  fid=" +
                fidMsg +
                "  fixtureRef=" +
                hasFixture +
                "  parentNo=" +
                parentNoMsg,
            );
        }
    }

    /*
     * Build the list of subfixture addresses for a discovered fixture.
     *
     * In grandMA3, multi-instance fixtures expose their cells through the
     * global functions GetSubfixtureCount() / GetSubfixture(i). We scan the
     * whole patch once and count how many subfixtures share this fixture's
     * number; those are its cells.
     *
     * We keep the matching tolerant: a subfixture belongs to this fixture if
     * its `no` equals our number. (The raw fields may vary across MA3
     * versions; if you see "cells=1" for a multi-instance fixture, run the
     * ABE_Debug probe to inspect what fields the console exposes.)
     */
    function BuildSubfixtures(
        fixtureHandle: any,
        number: number,
    ): ABESubFixture[] {
        const subfixtures: ABESubFixture[] = [];

        let total: number = 0;

        try {
            total = GetSubfixtureCount();
        }
        catch (err) {
            total = 0;
        }

        if (total <= 0) {
            subfixtures.push({
                cell: 1,
                parentNumber: number,
                address: String(number),
            });

            return subfixtures;
        }

        let matched: number = 0;

            for (
                let i = 0;
                i < total;
                i++
            ) {
                let sf: any = null;

                try {
                    sf = GetSubfixture(i);
                }
                catch (err) {
                    sf = null;
                }

                if (sf == null) {
                    continue;
                }

                /*
                 * Determine which fixture this subfixture belongs to. MA3
                 * subfixtures carry a reference to their parent fixture (field
                 * `fixture`) and/or a `no`. We accept several tolerant forms:
                 *   - sf.fixture.no  == number  (parent via nested field)
                 *   - sf.no          == number  (direct number)
                 *   - sf.fixture     resolves to an object whose no == number
                 */
                let belongs: boolean = false;

                try {
                    const parent: any = (sf as any).fixture;

                    if (
                        parent != null
                    ) {
                        const parentNo: unknown =
                            (parent as any).no;

                        if (
                            typeof parentNo === "number" &&
                            parentNo === number
                        ) {
                            belongs = true;
                        }
                    }
                }
                catch (err) {
                    // ignore
                }

                if (!belongs) {
                    let sfNumber: unknown = null;

                    try {
                        sfNumber = (sf as any).no;
                    }
                    catch (err) {
                        sfNumber = null;
                    }

                    if (
                        typeof sfNumber === "number" &&
                        sfNumber === number
                    ) {
                        belongs = true;
                    }
                }

                if (belongs) {
                    matched++;
                }
            }

        if (
            matched <= 1
        ) {
            subfixtures.push({
                cell: 1,
                parentNumber: number,
                address: String(number),
            });

            return subfixtures;
        }

        for (
            let cell = 1;
            cell <= matched;
            cell++
        ) {
            subfixtures.push({
                cell,
                parentNumber: number,
                address:
                    String(number) +
                    "." +
                    String(cell),
            });
        }

        return subfixtures;
    }


function DiscoverFixture(
    zone: ABEZone,
    fixtureHandle: any,
): ABEFixture | null {
    const number: number | null =
        GetPatchedFixtureNumber(
            fixtureHandle,
        );

    if (number === null) {
        Echo(
            "[ABE] Fixture without valid number",
        );

        return null;
    }

    /*
     * Offset 0 of the zone range is reserved for the grouping fixture.
     */
    if (
        number <= zone.start ||
        number > zone.end
    ) {
        return null;
    }

    const name: string | null =
        GetPatchedFixtureName(
            fixtureHandle,
        );

    if (name === null) {
        Echo(
            "[ABE] Fixture " +
            String(number) +
            " has no valid name",
        );

        return null;
    }

    /*
     * Enumerate cells / subfixtures so a multi-instance fixture is
     * fully represented (main group + per-cell pixel groups).
     */
    const subfixtures: ABESubFixture[] =
        BuildSubfixtures(
            fixtureHandle,
            number,
        );

    /*
     * Capabilities are detected from the fixture as a whole; individual
     * cells inherit the same hardware capabilities.
     */
    const capability = DetectCapabilities(
        fixtureHandle,
    );

    return {
        number,

        name,

        zone,

        parentNumber:
            GetGroupingFixtureNumber(
                zone,
            ),

        subfixtures,

        subfixtureCount:
            subfixtures.length,

        capabilities:
            capability.caps,

        channelCount:
            capability.channels,
    };
}


function DiscoverZone(
    fixturesHandle: any,
    zone: ABEZone,
): ABEDiscoveredZone {

    /*
     * ABE grouping number is always
     * the beginning of the zone range.
     *
     * Example:
     *
     * Z01 -> 1000
     * Z02 -> 2000
     * Z03 -> 3000
     * Z04 -> 4000
     */

    const groupingNumber =
        GetGroupingFixtureNumber(
            zone,
        );

    const groupingHandle =
        FindGroupingFixture(
            fixturesHandle,
            groupingNumber,
        );

    if (groupingHandle === null) {
        Echo(
            "[ABE] Grouping not found: " +
            zone.key +
            " " +
            zone.name +
            " [" +
            String(groupingNumber) +
            "]",
        );

        return {
            zone,

            grouping: null,

            fixtures: [],
        };
    }

    const grouping =
        CreateGroupingModel(
            zone,
        );

    Echo(
        "[ABE] " +
        zone.key +
        " grouping: " +
        tostring(groupingHandle),
    );

    const children =
        GetObjectChildren(
            groupingHandle,
        );

    const discoveredFixtures:
        ABEFixture[] = [];

    let zoneSubfixtures: number = 0;

    for (
        let i = 0;
        i < children.length;
        i++
    ) {
        const fixture =
            DiscoverFixture(
                zone,
                children[i],
            );

        if (fixture === null) {
            continue;
        }

        discoveredFixtures.push(
            fixture,
        );

        zoneSubfixtures = zoneSubfixtures
            + fixture.subfixtureCount;

        Echo(
            "[ABE] " +
            zone.key +
            " fixture: " +
            String(fixture.number) +
            " " +
            fixture.name +
            " (" +
            String(fixture.subfixtureCount) +
            " cells)",
        );
    }

    return {
        zone,

        grouping,

        fixtures:
            discoveredFixtures,
    };
}


export function DiscoverPatch():
    ABEDiscoveredPatch | null {

    Echo(
        "[ABE] ================================",
    );

    Echo(
        "[ABE] PATCH DISCOVERY",
    );

    Echo(
        "[ABE] ================================",
    );

    const context =
        GetPatchContext();

    if (context === null) {
        Echo(
            "[ABE] Patch discovery failed.",
        );

        return null;
    }

    Echo(
        "[ABE] Patch: " +
        tostring(
            context.patch,
        ),
    );

    Echo(
        "[ABE] Stage 1: " +
        tostring(
            context.stage,
        ),
    );

    Echo(
        "[ABE] Stage 1.Fixtures OK",
    );

    const zones =
        LoadZones();

    const discoveredZones:
        ABEDiscoveredZone[] = [];

    let totalSubfixtures: number = 0;

    for (
        let i = 0;
        i < zones.length;
        i++
    ) {
        const discovered =
            DiscoverZone(
                context.fixtures,
                zones[i],
            );

        discoveredZones.push(
            discovered,
        );

        for (
            let j = 0;
            j < discovered.fixtures.length;
            j++
        ) {
            totalSubfixtures =
                totalSubfixtures +
                discovered.fixtures[j].subfixtureCount;
        }
    }

    Echo(
        "[ABE] ================================",
    );

    Echo(
        "[ABE] DISCOVERY COMPLETE",
    );

    Echo(
        "[ABE] ================================",
    );

    for (
        let i = 0;
        i < discoveredZones.length;
        i++
    ) {
        const discovered =
            discoveredZones[i];

        Echo(
            "[ABE] " +
            discovered.zone.key +
            " " +
            discovered.zone.name +
            " -> " +
            String(
                discovered.fixtures.length,
            ) +
            " fixtures / " +
            String(
                GetZoneSubfixtureCount(
                    discovered,
                ),
            ) +
            " cells",
        );
    }

    const validation =
            ValidateDiscovery({
                zones:
                    discoveredZones,

                totalSubfixtures,
            });

    DebugValidation(
        validation,
    );

    return {
        zones:
            discoveredZones,

        totalSubfixtures,
    };
}


/*
 * Sum of all cells (subfixtures) of every fixture in a discovered zone.
 */
export function GetZoneSubfixtureCount(
    discoveredZone: ABEDiscoveredZone,
): number {
    let total: number = 0;

    for (
        let i = 0;
        i < discoveredZone.fixtures.length;
        i++
    ) {
        total = total +
            discoveredZone.fixtures[i].subfixtureCount;
    }

    return total;
}


export function GetZone(
    discovery: ABEDiscoveredPatch,
    zoneId: number,
): ABEDiscoveredZone | null {

    for (
        let i = 0;
        i < discovery.zones.length;
        i++
    ) {
        if (
            discovery.zones[i].zone.id ===
            zoneId
        ) {
            return discovery.zones[i];
        }
    }

    return null;
}


export function GetZoneFixtures(
    discovery: ABEDiscoveredPatch,
    zoneId: number,
): ABEFixture[] {

    const zone =
        GetZone(
            discovery,
            zoneId,
        );

    if (zone === null) {
        return [];
    }

    return zone.fixtures;
}


export function GetFixture(
    discovery: ABEDiscoveredPatch,
    number: number,
): ABEFixture | null {

    for (
        let i = 0;
        i < discovery.zones.length;
        i++
    ) {
        const fixtures =
            discovery.zones[i].fixtures;

        for (
            let j = 0;
            j < fixtures.length;
            j++
        ) {
            if (
                fixtures[j].number ===
                number
            ) {
                return fixtures[j];
            }
        }
    }

    return null;
}