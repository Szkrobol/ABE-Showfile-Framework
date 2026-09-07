import {
    ABEZone,
} from "../Core/Zones";

import {
    ABEFixture,
    ABEGroupingFixture,
} from "./Types";

import {
    GetGroupingFixtureNumber,
    GetFixtureNumber,
} from "./Numbers";

import {
    CreateEmptyCapabilities,
} from "./Types";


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

    return {
            number:
                GetFixtureNumber(
                    zone,
                    offset,
                ),

            name:
                cleanName,

            zone,

            parentNumber:
                GetGroupingFixtureNumber(zone),

            subfixtures: [
                {
                    cell: 1,
                    parentNumber:
                        GetGroupingFixtureNumber(zone),
                    address:
                        String(
                            GetFixtureNumber(
                                zone,
                                offset,
                            ),
                        ),
                },
            ],

            subfixtureCount: 1,

            capabilities:
                CreateEmptyCapabilities(),

            channelCount: 0,
        };
    }