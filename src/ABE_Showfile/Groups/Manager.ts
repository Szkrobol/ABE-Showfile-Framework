import {
    ABEZone,
} from "../Core/Zones";

import {
    ABEFixture,
} from "../Fixtures/Types";

import {
    ABEDiscoveredPatch,
    ABEDiscoveredZone,
} from "../Fixtures/Discovery";

import {
    GetGroupingFixtureNumber,
} from "../Fixtures/Numbers";

import {
    ABEGroup,
} from "./Types";


function CreateGroupModel(
    zone: ABEZone,
    fixtures: ABEFixture[],
): ABEGroup {

    return {

        number:
            GetGroupingFixtureNumber(
                zone,
            ),

        name:
            zone.name,

        zone,

        fixtures,
    };
}


function EscapeCommandString(
    value: string,
): string {

    let result = "";

    for (
        let i = 0;
        i < value.length;
        i++
    ) {

        const character =
            value.charAt(i);

        if (
            character === "\\"
        ) {

            result += "\\\\";
        }
        else if (
            character === '"'
        ) {

            result += '\\"';
        }
        else {

            result += character;
        }
    }

    return result;
}


function GetFixtureSelection(
    fixtures: ABEFixture[],
): string {

    if (
        fixtures.length === 0
    ) {

        return "";
    }


    const parts:
        string[] = [];


    for (
        let i = 0;
        i < fixtures.length;
        i++
    ) {

        parts.push(
            String(
                fixtures[i].number,
            ),
        );
    }


    return parts.join(
        " + ",
    );
}


function StoreGroup(
    group: ABEGroup,
): boolean {

    if (
        group.fixtures.length === 0
    ) {

        Echo(
            "[ABE] " +
            group.zone.key +
            " group skipped: no fixtures.",
        );

        return false;
    }


    const selection =
        GetFixtureSelection(
            group.fixtures,
        );


    if (
        selection.length === 0
    ) {

        return false;
    }


    const escapedName =
        EscapeCommandString(
            group.name,
        );


    Echo(
        "[ABE] Building Group " +
        String(
            group.number,
        ) +
        " " +
        group.name,
    );


    Echo(
        "[ABE] Selection: " +
        selection,
    );


    Cmd(
        "ClearAll",
    );


    Cmd(
        "Fixture " +
        selection,
    );


    Cmd(
        "Store Group " +
        String(
            group.number,
        ) +
        ' "' +
        escapedName +
        '" /Overwrite',
    );


    Cmd(
        "ClearAll",
    );


    Echo(
        "[ABE] Group " +
        String(
            group.number,
        ) +
        " stored.",
    );


    return true;
}


function BuildZoneGroup(
    discoveredZone: ABEDiscoveredZone,
): ABEGroup {

    return CreateGroupModel(
        discoveredZone.zone,
        discoveredZone.fixtures,
    );
}


export function BuildGroups(
    discovery: ABEDiscoveredPatch,
): ABEGroup[] {

    const groups:
        ABEGroup[] = [];


    Echo(
        "[ABE] ================================",
    );

    Echo(
        "[ABE] GROUP BUILD",
    );

    Echo(
        "[ABE] ================================",
    );


    for (
        let i = 0;
        i < discovery.zones.length;
        i++
    ) {

        const discoveredZone =
            discovery.zones[i];


        const group =
            BuildZoneGroup(
                discoveredZone,
            );


        groups.push(
            group,
        );


        StoreGroup(
            group,
        );
    }


    Echo(
        "[ABE] ================================",
    );

    Echo(
        "[ABE] GROUP BUILD COMPLETE",
    );

    Echo(
        "[ABE] ================================",
    );


    return groups;
}