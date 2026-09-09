import {
    ABEZone,
} from "../Core/Zones";

import {
    ABEFixture,
    ABEGroupingFixture,
    ABEFixtureProfile,
} from "./Types";

import {
    GetGroupingFixtureNumber,
    GetFixtureNumber,
} from "./Numbers";

import {
    CreateEmptyCapabilities,
} from "./Types";


function CreateEmptyFixtureProfile(): ABEFixtureProfile {
    return {
        multiInstance: false,
        hierarchical: false,
        leafCount: 1,
        maxDepth: 0,
        domainKeys: [],
        domains: [],
        leafAddresses: [],
    };
}


export function CreateGroupingFixture(
    zone: ABEZone,
): ABEGroupingFixture {

    return {
        number:
            GetGroupingFixtureNumber(zone),

        name:
            zone.name,

        zone,
    };
}


export function CreateFixture(
    zone: ABEZone,
    offset: number,
    name: string,
): ABEFixture {

    const cleanName =
        name.trim();

    if (cleanName.length === 0) {
        throw new Error(
            "[ABE] Fixture name cannot be empty.",
        );
    }

    const fixtureNumber =
        GetFixtureNumber(
            zone,
            offset,
        );

    return {
        number:
            fixtureNumber,

        name:
            cleanName,

        zone,

        parentNumber:
            GetGroupingFixtureNumber(zone),

        subfixtures: [
            {
                cell: 1,
                parentNumber:
                    fixtureNumber,
                address:
                    String(fixtureNumber),
                depth: 0,
                isLeaf: true,
            },
        ],

        subfixtureCount: 1,

        capabilities:
            CreateEmptyCapabilities(),

        channelCount: 0,

        profile:
            CreateEmptyFixtureProfile(),
    };
}
