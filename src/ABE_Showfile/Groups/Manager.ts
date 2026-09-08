import {
    ABEZone,
} from "../Core/Zones";

import {
    ABEFixture,
    ABESubFixture,
} from "../Fixtures/Types";

import {
    ABEDiscoveredPatch,
    ABEDiscoveredZone,
} from "../Fixtures/Discovery";

import {
    ABEGroup,
    ABEGroupRole,
} from "./Types";

import {
    GROUP_ROLE_GRID,
    GROUP_ROLE_LINEAR,
    GROUP_ROLE_SYM,
    GROUP_ROLE_ODD,
    GROUP_ROLE_EVEN,
    GROUP_ROLE_SPECIAL_1,
    GROUP_ROLE_SPECIAL_2,
    GetZoneGroupNumber,
    GetPixelGroupNumber,
} from "./Numbers";


function EscapeCommandString(value: string): string {
    let result: string = "";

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


function GetFixtureSelection(fixtures: ABEFixture[]): string {
    if (fixtures.length === 0) {
        return "";
    }

    const parts: string[] = [];

    for (let i = 0; i < fixtures.length; i++) {
        parts.push(String(fixtures[i].number));
    }

    return parts.join(" + ");
}


function StoreGroup(group: ABEGroup, selection: string): boolean {
    if (selection.length === 0) {
        Echo(
            "[ABE] " + group.zone.key +
            " group " + group.name +
            " skipped: empty selection.",
        );
        return false;
    }

    Echo(
        "[ABE] Building Group " + String(group.number) +
        " " + group.name + " -> selection: " + selection,
    );

    Cmd("ClearAll");
    Cmd("Fixture " + selection);
    Cmd(
        "Store Group " + String(group.number) +
        ' "' + EscapeCommandString(group.name) + '" /Overwrite',
    );
    Cmd("ClearAll");

    return true;
}


function StoreGroupFromGroups(
    group: ABEGroup,
    masterNumbers: number[],
): boolean {
    if (masterNumbers.length === 0) {
        return StoreGroup(group, GetFixtureSelection(group.fixtures));
    }

    const parts: string[] = [];

    for (let i = 0; i < masterNumbers.length; i++) {
        parts.push(String(masterNumbers[i]));
    }

    Echo(
        "[ABE] Building Group " + String(group.number) +
        " " + group.name +
        " -> pixel masters: " + parts.join(" + "),
    );

    Cmd("ClearAll");
    Cmd("Group " + parts.join(" + "));
    Cmd(
        "Store Group " + String(group.number) +
        ' "' + EscapeCommandString(group.name) + '" /Overwrite',
    );
    Cmd("ClearAll");

    return true;
}


function StoreEmptyGroup(group: ABEGroup): boolean {
    Cmd("ClearAll");
    Cmd(
        "Store Group " + String(group.number) +
        ' "' + EscapeCommandString(group.name) + '" /Overwrite',
    );
    Cmd("ClearAll");
    return true;
}


function CreateGroupModel(
    zone: ABEZone,
    number: number,
    name: string,
    fixtures: ABEFixture[],
    role: ABEGroupRole,
    fixtureNumber?: number,
    domain?: number,
): ABEGroup {
    return {
        number,
        name,
        zone,
        fixtures,
        role,
        fixtureNumber,
        domain,
    };
}


/*
 * Multi-instance color fixtures are effect-oriented pixel fixtures.
 * Single-instance fixtures remain fixture-oriented.
 */
function IsPixelFixture(fixture: ABEFixture): boolean {
    return (
        fixture.subfixtureCount > 1 &&
        fixture.capabilities.color
    );
}


/*
 * Homogeneous fixtures get one logical pixel domain. A hierarchical fixture
 * is split by its first hierarchy node. Example:
 *
 * 6001.1.1 ... 6001.1.14 -> domain 1
 * 6001.2.1 ... 6001.2.28 -> domain 2
 *
 * Structural nodes themselves are never stored as pixel masters.
 */
function GetPixelDomains(fixture: ABEFixture): ABESubFixture[][] {
    const domains: ABESubFixture[][] = [];
    const domainKeys: string[] = [];

    for (let i = 0; i < fixture.subfixtures.length; i++) {
        const sub = fixture.subfixtures[i];

        if (!sub.isLeaf) {
            continue;
        }

        let key = "ROOT";

        if (sub.depth > 1) {
            const addressParts = sub.address.split(".");
            if (addressParts.length >= 2) {
                key = addressParts[1];
            }
        }

        let domainIndex = -1;

        for (let j = 0; j < domainKeys.length; j++) {
            if (domainKeys[j] === key) {
                domainIndex = j;
                break;
            }
        }

        if (domainIndex < 0) {
            domainKeys.push(key);
            domains.push([]);
            domainIndex = domains.length - 1;
        }

        domains[domainIndex].push(sub);
    }

    return domains;
}


function GetDomainName(domain: ABESubFixture[]): string {
    if (domain.length === 0 || domain[0].depth <= 1) {
        return "PIX";
    }

    const parts = domain[0].address.split(".");

    if (parts.length < 2) {
        return "PIX";
    }

    return "PIX " + parts[1];
}


function GetDomainSelection(domain: ABESubFixture[]): string {
    const parts: string[] = [];

    for (let i = 0; i < domain.length; i++) {
        parts.push(domain[i].address);
    }

    return parts.join(" + ");
}


interface ABEPixelMasterRef {
    number: number;
}


function BuildPixelMasters(
    discoveredZone: ABEDiscoveredZone,
    groups: ABEGroup[],
): ABEPixelMasterRef[] {
    const zone = discoveredZone.zone;
    const fixtures = discoveredZone.fixtures;
    const masters: ABEPixelMasterRef[] = [];
    let pixelIndex = 0;

    for (let i = 0; i < fixtures.length; i++) {
        const fixture = fixtures[i];

        if (!IsPixelFixture(fixture)) {
            continue;
        }

        const domains = GetPixelDomains(fixture);

        for (let d = 0; d < domains.length; d++) {
            const domain = domains[d];
            const number = GetPixelGroupNumber(zone, pixelIndex);
            const name =
                fixture.name + " " +
                GetDomainName(domain) + " MASTER";

            const group = CreateGroupModel(
                zone,
                number,
                name,
                [fixture],
                "PIXEL_MASTER",
                fixture.number,
                d + 1,
            );

            groups.push(group);
            StoreGroup(group, GetDomainSelection(domain));
            masters.push({ number });
            pixelIndex++;
        }
    }

    return masters;
}


function BuildEffectBaseGroup(
    discoveredZone: ABEDiscoveredZone,
    groups: ABEGroup[],
    masters: ABEPixelMasterRef[],
    role: ABEGroupRole,
    offset: number,
    suffix: string,
): void {
    const zone = discoveredZone.zone;
    const fixtures = discoveredZone.fixtures;

    if (fixtures.length === 0) {
        return;
    }

    const group = CreateGroupModel(
        zone,
        GetZoneGroupNumber(zone, offset),
        zone.name + " " + suffix,
        fixtures,
        role,
    );

    groups.push(group);
    StoreGroupFromGroups(
        group,
        masters.map((master) => master.number),
    );
}


function BuildZoneBaseGroups(
    discoveredZone: ABEDiscoveredZone,
    groups: ABEGroup[],
    masters: ABEPixelMasterRef[],
): void {
    const zone = discoveredZone.zone;
    const fixtures = discoveredZone.fixtures;

    if (fixtures.length === 0) {
        return;
    }

    BuildEffectBaseGroup(
        discoveredZone, groups, masters,
        "GRID", GROUP_ROLE_GRID, "GRID",
    );

    BuildEffectBaseGroup(
        discoveredZone, groups, masters,
        "LINEAR", GROUP_ROLE_LINEAR, "LINEAR",
    );

    BuildEffectBaseGroup(
        discoveredZone, groups, masters,
        "SYM", GROUP_ROLE_SYM, "SYM",
    );

    const odd: ABEFixture[] = [];
    const even: ABEFixture[] = [];

    for (let i = 0; i < fixtures.length; i++) {
        if ((i % 2) === 0) {
            odd.push(fixtures[i]);
        }
        else {
            even.push(fixtures[i]);
        }
    }

    const oddGroup = CreateGroupModel(
        zone,
        GetZoneGroupNumber(zone, GROUP_ROLE_ODD),
        zone.name + " ODD",
        odd,
        "ODD",
    );

    groups.push(oddGroup);
    StoreGroup(oddGroup, GetFixtureSelection(odd));

    const evenGroup = CreateGroupModel(
        zone,
        GetZoneGroupNumber(zone, GROUP_ROLE_EVEN),
        zone.name + " EVEN",
        even,
        "EVEN",
    );

    groups.push(evenGroup);
    StoreGroup(evenGroup, GetFixtureSelection(even));

    const special1 = CreateGroupModel(
        zone,
        GetZoneGroupNumber(zone, GROUP_ROLE_SPECIAL_1),
        zone.name + " SPECJALNE 1",
        [],
        "SPECIAL_1",
    );

    groups.push(special1);
    StoreEmptyGroup(special1);

    const special2 = CreateGroupModel(
        zone,
        GetZoneGroupNumber(zone, GROUP_ROLE_SPECIAL_2),
        zone.name + " SPECJALNE 2",
        [],
        "SPECIAL_2",
    );

    groups.push(special2);
    StoreEmptyGroup(special2);
}


export function BuildGroups(
    discovery: ABEDiscoveredPatch,
): ABEGroup[] {
    const groups: ABEGroup[] = [];

    Echo("[ABE] ================================");
    Echo("[ABE] GROUP BUILD");
    Echo("[ABE] ================================");

    for (let i = 0; i < discovery.zones.length; i++) {
        const discoveredZone = discovery.zones[i];

        const masters = BuildPixelMasters(
            discoveredZone,
            groups,
        );

        BuildZoneBaseGroups(
            discoveredZone,
            groups,
            masters,
        );
    }

    Echo("[ABE] ================================");
    Echo(
        "[ABE] GROUP BUILD COMPLETE (" +
        String(groups.length) + " groups)",
    );
    Echo("[ABE] ================================");

    return groups;
}
