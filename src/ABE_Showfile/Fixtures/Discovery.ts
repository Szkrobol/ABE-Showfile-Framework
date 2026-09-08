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

    Echo("[ABE] =======================================");
    Echo("[ABE] >>> CHILDREN TREE TEST <<<");
    Echo("[ABE] =======================================");

    const testIndices: number[] = [
        511, // 6001
        512, // 6001.1 Plate
        513, // 6001.1.1
        527, // 6001.2 Beam
        528, // 6001.2.1
    ];

    for (
        let t = 0;
        t < testIndices.length;
        t++
    ) {

        const index = testIndices[t];

        let sf: any = null;

        try {
            sf = GetSubfixture(index);
        }
        catch (err) {
            sf = null;
        }

        if (
            sf === null ||
            sf === undefined
        ) {

            Echo(
                "[ABE] INDEX " +
                String(index) +
                " -> NIL",
            );

        }
        else {

            Echo(
                "[ABE] =======================================",
            );

            Echo(
                "[ABE] OBJECT index=" +
                String(index) +
                " no=" +
                String(sf.no) +
                " name=" +
                String(sf.name),
            );

            let children: any = null;
            let childrenError = false;

            try {
                children =
                    GetObjectChildren(sf);
            }
            catch (err) {

                childrenError = true;

                Echo(
                    "[ABE] GetObjectChildren ERROR",
                );
            }

            if (!childrenError) {

                if (
                    children === null ||
                    children === undefined
                ) {

                    Echo(
                        "[ABE] children = NIL",
                    );

                }
                else {

                    let count = 0;

                    for (
                        const key in children
                    ) {

                        count++;

                        let child: any = null;

                        try {
                            child = children[key];
                        }
                        catch (err) {
                            child = null;
                        }

                        if (
                            child === null ||
                            child === undefined
                        ) {

                            Echo(
                                "[ABE] child key=" +
                                String(key) +
                                " = NIL",
                            );

                        }
                        else {

                            let childNo = "-";
                            let childName = "-";
                            let childFid = "-";
                            let childIndex = "-";

                            try {
                                childNo =
                                    String(child.no);
                            }
                            catch (err) {
                            }

                            try {
                                childName =
                                    String(child.name);
                            }
                            catch (err) {
                            }

                            try {
                                childFid =
                                    String(child.fid);
                            }
                            catch (err) {
                            }

                            try {
                                childIndex =
                                    String(child.index);
                            }
                            catch (err) {
                            }

                            Echo(
                                "[ABE] child key=" +
                                String(key) +
                                " no=" +
                                childNo +
                                " name=" +
                                childName +
                                " fid=" +
                                childFid +
                                " index=" +
                                childIndex,
                            );
                        }
                    }

                    Echo(
                        "[ABE] CHILDREN COUNT=" +
                        String(count),
                    );
                }
            }
        }
    }

    Echo("[ABE] =======================================");
    Echo("[ABE] >>> CHILDREN TREE TEST END <<<");
    Echo("[ABE] =======================================");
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

    /*
     * Every descendant of the fixture is a subfixture.
     *
     * Example:
     *
     * 6001
     * ├── 1 [Plate]
     * │   ├── 1 [Plate_Pixel_Group_1]
     * │   └── 2 [Plate_Pixel_Group_2]
     * └── 2 [Beam]
     *     ├── 1 [Beam_Pixel_Group_1]
     *     └── 2 [Beam_Pixel_Group_2]
     *
     * becomes:
     *
     * 6001.1
     * 6001.1.1
     * 6001.1.2
     * 6001.2
     * 6001.2.1
     * 6001.2.2
     *
     * The address is constructed from the complete parent chain.
     * We therefore never rely on sf.no being a globally unique number.
     */

    let cell: number = 0;

    function WalkChildren(
        parent: any,
        parentAddress: string,
    ): void {

        const children: any[] =
            GetObjectChildren(parent);

        for (
            let i = 0;
            i < children.length;
            i++
        ) {

            const child: any =
                children[i];

            if (
                child === null ||
                child === undefined
            ) {
                continue;
            }

            let childNo: number | null = null;

            try {
                const rawNo: any =
                    child.no;

                if (
                    typeof rawNo === "number" &&
                    Number.isInteger(rawNo)
                ) {
                    childNo = rawNo;
                }
            }
            catch (err) {
                childNo = null;
            }

            if (childNo === null) {
                continue;
            }

            const address =
                parentAddress +
                "." +
                String(childNo);

            cell++;

            subfixtures.push({
                cell,
                parentNumber: number,
                address,
            });

            /*
             * The child itself may have children.
             * This is what makes the discovery work for arbitrary
             * nesting depth, not only X.1 / X.2 style fixtures.
             */
            WalkChildren(
                child,
                address,
            );
        }
    }

    /*
     * Start below the actual fixture.
     *
     * The fixture itself is NOT added to subfixtures here.
     * It remains the pixel-master / parent fixture.
     */
    WalkChildren(
        fixtureHandle,
        String(number),
    );

    /*
     * Normal single-instance fixture:
     *
     * no children -> the fixture itself is the only selectable cell.
     */
    if (
        subfixtures.length === 0
    ) {

        subfixtures.push({
            cell: 1,
            parentNumber: number,
            address: String(number),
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