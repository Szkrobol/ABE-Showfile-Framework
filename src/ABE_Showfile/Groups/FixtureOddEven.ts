import {
    ABEZone,
} from "../Core/Zones";

import {
    ABEFixture,
} from "../Fixtures/Types";

import {
    ABEDiscoveredPatch,
} from "../Fixtures/Discovery";

import {
    ABEGroup,
} from "./Types";

import {
    GROUP_ROLE_FIX_ODD,
    GROUP_ROLE_FIX_EVEN,
    GetZoneGroupNumber,
} from "./Numbers";

import {
    IsGroupEnabled,
    ResolveGroupName,
} from "./Config";


function EscapeCommandString(value: string): string {
    let result = "";

    for (let i = 0; i < value.length; i++) {
        const character = value.charAt(i);

        if (character === "\\") {
            result += "\\\\";
        }
        else if (character === '"') {
            result += '\\"';
        }
        else {
            result += character;
        }
    }

    return result;
}


function StoreFixtureGroup(
    group: ABEGroup,
    selection: string,
): boolean {
    if (!IsGroupEnabled(group.zone.id, group.role, group.domain)) {
        Echo("[ABE] Group disabled -> " + group.name);
        return false;
    }

    group.name = ResolveGroupName(
        group.zone.id,
        group.role,
        group.name,
        group.domain,
    );

    if (selection.length === 0) {
        Echo(
            "[ABE] " + group.zone.key +
            " group " + group.name +
            " skipped: empty selection.",
        );

        return false;
    }

    Echo(
        "[ABE] Building Group " +
        String(group.number) + " " +
        group.name + " -> selection: " +
        selection,
    );

    Cmd("ClearAll");
    Cmd(selection);
    Cmd(
        "Store Group " +
        String(group.number) +
        ' "' + EscapeCommandString(group.name) +
        '" /Overwrite',
    );
    Cmd("ClearAll");

    return true;
}


function GetFixtureSelection(
    fixtures: ABEFixture[],
    odd: boolean,
): string {
    const numbers: string[] = [];

    for (let i = 0; i < fixtures.length; i++) {
        if ((i % 2 === 0) === odd) {
            numbers.push(String(fixtures[i].number));
        }
    }

    if (numbers.length === 0) {
        return "";
    }

    return "Fixture " + numbers.join(" + ");
}


function CreateGroupModel(
    zone: ABEZone,
    number: number,
    name: string,
    fixtures: ABEFixture[],
    role: "FIX_ODD" | "FIX_EVEN",
): ABEGroup {
    return {
        number,
        name,
        zone,
        fixtures,
        role,
    };
}


export function BuildFixtureOddEvenGroups(
    discovery: ABEDiscoveredPatch,
): ABEGroup[] {
    const groups: ABEGroup[] = [];

    for (let i = 0; i < discovery.zones.length; i++) {
        const discoveredZone = discovery.zones[i];
        const zone = discoveredZone.zone;
        const fixtures = discoveredZone.fixtures;

        if (fixtures.length === 0) {
            continue;
        }

        const odd = CreateGroupModel(
            zone,
            GetZoneGroupNumber(zone, GROUP_ROLE_FIX_ODD),
            zone.name + " FIX ODD",
            fixtures,
            "FIX_ODD",
        );

        groups.push(odd);
        StoreFixtureGroup(
            odd,
            GetFixtureSelection(fixtures, true),
        );

        const even = CreateGroupModel(
            zone,
            GetZoneGroupNumber(zone, GROUP_ROLE_FIX_EVEN),
            zone.name + " FIX EVEN",
            fixtures,
            "FIX_EVEN",
        );

        groups.push(even);
        StoreFixtureGroup(
            even,
            GetFixtureSelection(fixtures, false),
        );
    }

    return groups;
}
