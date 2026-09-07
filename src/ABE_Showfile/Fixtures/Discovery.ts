import {
    ABEZone,
    LoadZones,
} from "../Core/Zones";

import {
    ABEFixture,
    ABEGroupingFixture,
} from "./Types";

import {
    GetGroupingFixtureNumber,
} from "./Numbers";

import {
    GetPatchContext,
    FindGroupingFixture,
    GetFixtureChildren,
    GetPatchedFixtureNumber,
    GetPatchedFixtureName,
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


function DiscoverFixture(
    zone: ABEZone,
    fixtureHandle: any,
): ABEFixture | null {

    const number =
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
     * Offset 0 is reserved for
     * the grouping fixture.
     */

    if (
        number <= zone.start ||
        number > zone.end
    ) {

        return null;
    }


    const name =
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


    return {

        number,

        name,

        zone,

        parentNumber:
            GetGroupingFixtureNumber(
                zone,
            ),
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
        GetFixtureChildren(
            groupingHandle,
        );


    const discoveredFixtures:
        ABEFixture[] = [];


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


        Echo(
            "[ABE] " +
            zone.key +
            " fixture: " +
            String(
                fixture.number,
            ) +
            " " +
            fixture.name,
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


    for (
        let i = 0;
        i < zones.length;
        i++
    ) {

        discoveredZones.push(
            DiscoverZone(
                context.fixtures,
                zones[i],
            ),
        );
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
            " fixtures",
        );
    }

    const validation =
        ValidateDiscovery({
            zones:
                discoveredZones,
        });


    DebugValidation(
        validation,
    );

    return {

        zones:
            discoveredZones,
    };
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