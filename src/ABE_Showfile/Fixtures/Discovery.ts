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
    GetPatchFixtures,
} from "./Patch";

import {
    ValidateDiscovery,
    DebugValidation,
} from "./Validation";


export interface ABEDiscoveredZone {
    zone: ABEZone;
    grouping: ABEGroupingFixture | null;
    fixtures: ABEFixture[];
}


export interface ABEDiscoveredPatch {
    zones: ABEDiscoveredZone[];
    totalSubfixtures: number;
}


function CreateGroupingModel(
    zone: ABEZone,
): ABEGroupingFixture {
    return {
        number: GetGroupingFixtureNumber(zone),
        name: zone.name,
        zone,
    };
}


/*
 * Build the complete subfixture hierarchy for one patched fixture.
 *
 * Every descendant is retained in the model. Structural nodes and leaf
 * nodes are intentionally both kept; later systems decide what they need.
 */
function BuildSubfixtures(
    fixtureHandle: any,
    number: number,
): ABESubFixture[] {
    const subfixtures: ABESubFixture[] = [];
    let cell: number = 0;

    function WalkChildren(
        parent: any,
        parentAddress: string,
        depth: number,
    ): void {
        const children: any[] = GetObjectChildren(parent);

        for (let i = 0; i < children.length; i++) {
            const child: any = children[i];

            if (child === null || child === undefined) {
                continue;
            }

            let childNo: number | null = null;

            try {
                const rawNo: any = child.no;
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
                parentAddress + "." + String(childNo);

            const childChildren: any[] =
                GetObjectChildren(child);

            const isLeaf: boolean =
                childChildren.length === 0;

            cell++;

            subfixtures.push({
                cell,
                parentNumber: number,
                address,
                depth,
                isLeaf,
            });

            WalkChildren(
                child,
                address,
                depth + 1,
            );
        }
    }

    WalkChildren(
        fixtureHandle,
        String(number),
        1,
    );

    /* Single-instance fixture: the fixture itself is the only cell. */
    if (subfixtures.length === 0) {
        subfixtures.push({
            cell: 1,
            parentNumber: number,
            address: String(number),
            depth: 0,
            isLeaf: true,
        });
    }

    return subfixtures;
}


function DiscoverFixture(
    zone: ABEZone,
    fixtureHandle: any,
): ABEFixture | null {
    const number: number | null =
        GetPatchedFixtureNumber(fixtureHandle);

    if (number === null) {
        Echo("[ABE] Fixture without valid number");
        return null;
    }

    if (number <= zone.start || number > zone.end) {
        return null;
    }

    const name: string | null =
        GetPatchedFixtureName(fixtureHandle);

    if (name === null) {
        Echo(
            "[ABE] Fixture " + String(number) +
            " has no valid name",
        );
        return null;
    }

    const subfixtures: ABESubFixture[] =
        BuildSubfixtures(fixtureHandle, number);

    const capability = DetectCapabilities(fixtureHandle);

    return {
        number,
        name,
        zone,
        parentNumber: GetGroupingFixtureNumber(zone),
        subfixtures,
        subfixtureCount: subfixtures.length,
        capabilities: capability.caps,
        channelCount: capability.channels,
    };
}


function DiscoverZone(
    fixturesHandle: any,
    zone: ABEZone,
): ABEDiscoveredZone {
    const groupingNumber =
        GetGroupingFixtureNumber(zone);

    const groupingHandle =
        FindGroupingFixture(fixturesHandle, groupingNumber);

    if (groupingHandle === null) {
        Echo(
            "[ABE] Grouping not found: " + zone.key +
            " " + zone.name +
            " [" + String(groupingNumber) + "]",
        );

        return {
            zone,
            grouping: null,
            fixtures: [],
        };
    }

    const grouping = CreateGroupingModel(zone);

    Echo(
        "[ABE] " + zone.key +
        " grouping: " + tostring(groupingHandle),
    );

    const children = GetObjectChildren(groupingHandle);
    const discoveredFixtures: ABEFixture[] = [];

    for (let i = 0; i < children.length; i++) {
        const fixture = DiscoverFixture(zone, children[i]);

        if (fixture === null) {
            continue;
        }

        discoveredFixtures.push(fixture);

        Echo(
            "[ABE] " + zone.key +
            " fixture: " + String(fixture.number) +
            " " + fixture.name +
            " (" + String(fixture.subfixtureCount) + " cells)",
        );
    }

    return {
        zone,
        grouping,
        fixtures: discoveredFixtures,
    };
}


export function GetZoneSubfixtureCount(
    zone: ABEDiscoveredZone,
): number {
    let count: number = 0;

    for (let i = 0; i < zone.fixtures.length; i++) {
        count += zone.fixtures[i].subfixtureCount;
    }

    return count;
}


/*
 * Debug the actual MA3 object hierarchy without making any assumptions
 * about the fixture type. This is deliberately separate from the ABE model.
 */
export function DebugSubfixtures(): void {
    const context = GetPatchContext();

    if (context === null) {
        Echo("[ABE] DEBUG subfixture probe failed: patch unavailable");
        return;
    }

    Echo("[ABE] =======================================");
    Echo("[ABE] RAW SUBFIXTURE HIERARCHY");
    Echo("[ABE] =======================================");

    const fixtures = GetPatchFixtures(context.fixtures);
    let inspected: number = 0;

    function PrintChildren(
        parent: any,
        parentAddress: string,
        depth: number,
    ): void {
        const children = GetObjectChildren(parent);

        for (let i = 0; i < children.length; i++) {
            const child = children[i];
            const childNo = GetPatchedFixtureNumber(child);

            if (childNo === null) {
                continue;
            }

            const address =
                parentAddress + "." + String(childNo);
            const prefix =
                depth <= 1 ? "" : "";
            const childName =
                GetPatchedFixtureName(child);
            const grandchildren =
                GetObjectChildren(child);

            Echo(
                "[ABE] " + prefix +
                address +
                (childName !== null ? " " + childName : "") +
                " " +
                (grandchildren.length === 0 ? "[LEAF]" : "[NODE]") +
                " depth=" + String(depth),
            );

            PrintChildren(
                child,
                address,
                depth + 1,
            );
        }
    }

    for (let i = 0; i < fixtures.length; i++) {
        const fixture = fixtures[i];
        const number = GetPatchedFixtureNumber(fixture);

        if (number === null) {
            continue;
        }

        const children = GetObjectChildren(fixture);

        if (children.length === 0) {
            continue;
        }

        const name = GetPatchedFixtureName(fixture);

        Echo(
            "[ABE] FIXTURE " + String(number) +
            (name !== null ? " " + name : "") +
            " children=" + String(children.length),
        );

        PrintChildren(
            fixture,
            String(number),
            1,
        );

        inspected++;
    }

    Echo(
        "[ABE] RAW HIERARCHY COMPLETE: " +
        String(inspected) + " multi-instance fixtures",
    );
    Echo("[ABE] =======================================");
}


export function DiscoverPatch():
    ABEDiscoveredPatch | null {
    Echo("[ABE] =======================================");
    Echo("[ABE] DISCOVERY");
    Echo("[ABE] =======================================");

    const context = GetPatchContext();

    if (context === null) {
        Echo("[ABE] DISCOVERY FAILED: patch context unavailable");
        return null;
    }

    const zones: ABEZone[] = LoadZones();
    const discoveredZones: ABEDiscoveredZone[] = [];
    let totalSubfixtures: number = 0;

    for (let i = 0; i < zones.length; i++) {
        const discoveredZone =
            DiscoverZone(context.fixtures, zones[i]);

        discoveredZones.push(discoveredZone);

        for (let f = 0; f < discoveredZone.fixtures.length; f++) {
            totalSubfixtures =
                totalSubfixtures +
                discoveredZone.fixtures[f].subfixtureCount;
        }
    }

    const result: ABEDiscoveredPatch = {
        zones: discoveredZones,
        totalSubfixtures,
    };

    const validation = ValidateDiscovery(result);
    DebugValidation(validation);

    if (!validation.ok) {
        Echo("[ABE] PATCH VALIDATION: FAILED");
        return null;
    }

    Echo("[ABE] PATCH VALIDATION: OK");
    Echo("[ABE] DISCOVERY COMPLETE");

    for (let i = 0; i < discoveredZones.length; i++) {
        const zone = discoveredZones[i];
        const cellCount = GetZoneSubfixtureCount(zone);

        Echo(
            "[ABE] " + zone.zone.key +
            " " + zone.zone.name +
            " -> " + String(zone.fixtures.length) +
            " fixtures / " + String(cellCount) + " cells",
        );
    }

    return result;
}