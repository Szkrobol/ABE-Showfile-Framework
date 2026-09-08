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
    ABEGroup,
    ABEGroupRole,
} from "./Types";

import {
    GROUP_ROLE_ALL,
    GROUP_ROLE_GRID,
    GROUP_ROLE_LINEAR,
    GROUP_ROLE_MASTER,
    GetZoneGroupNumber,
    GetDomainGroupNumber,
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


function StoreGroup(
    group: ABEGroup,
    selection: string,
    grid?: string,
): boolean {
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

    if (grid !== undefined && grid.length > 0) {
        Echo("[ABE] Selection Grid -> " + grid);
        Cmd(grid);
    }

    Cmd(selection);
    Cmd(
        "Store Group " + String(group.number) +
        ' "' + EscapeCommandString(group.name) + '" /Overwrite',
    );
    Cmd("ClearAll");

    return true;
}


/*
 * grandMA3 hierarchy syntax:
 *
 *   Fixture 4001.1 Fixture 4002.1 Fixture 4003.1
 *
 * The Fixture keyword must be restarted when moving back to another
 * parent fixture.
 */
function GetMainFixtureSelection(fixtures: ABEFixture[]): string {
    const parts: string[] = [];

    for (let i = 0; i < fixtures.length; i++) {
        parts.push(String(fixtures[i].number));
    }

    if (parts.length === 0) {
        return "";
    }

    return "Fixture " + parts.join(" + ");
}


function GetAddressSelection(addresses: string[]): string {
    const parts: string[] = [];

    for (let i = 0; i < addresses.length; i++) {
        if (addresses[i].length === 0) {
            continue;
        }

        parts.push("Fixture " + addresses[i]);
    }

    return parts.join(" ");
}


/*
 * Any fixture with more than one discovered node is treated as a pixel
 * topology. This intentionally does not depend on root capabilities.
 */
function IsPixelFixture(fixture: ABEFixture): boolean {
    return fixture.subfixtureCount > 1;
}


function GetLeafAddresses(fixture: ABEFixture): string[] {
    const addresses: string[] = [];

    for (let i = 0; i < fixture.subfixtures.length; i++) {
        const sub = fixture.subfixtures[i];

        if (sub.isLeaf) {
            addresses.push(sub.address);
        }
    }

    return addresses;
}


/*
 * Pixel Selection Grid layout:
 *
 *   X -> fixture number
 *   Y -> pixel number
 *
 * Example for three pixels and four fixtures:
 *
 *        X0     X1     X2     X3
 * Y0   4001.1 4002.1 4003.1 4004.1
 * Y1   4001.2 4002.2 4003.2 4004.2
 * Y2   4001.3 4002.3 4003.3 4004.3
 *
 * The important part is that the Selection Grid area is explicitly created
 * before the fixture selection. The selection itself is fixture-major so
 * every fixture occupies one X column and its pixels run along Y.
 */
function GetPixelGridAddresses(
    fixtures: ABEFixture[],
): string[] {
    const addresses: string[] = [];

    for (let fixture = 0; fixture < fixtures.length; fixture++) {
        const leaves = GetLeafAddresses(fixtures[fixture]);

        for (let pixel = 0; pixel < leaves.length; pixel++) {
            addresses.push(leaves[pixel]);
        }
    }

    return addresses;
}


function GetPixelGridCommand(
    fixtures: ABEFixture[],
): string {
    let maxLeaves: number = 0;

    for (let i = 0; i < fixtures.length; i++) {
        const leaves = GetLeafAddresses(fixtures[i]);

        if (leaves.length > maxLeaves) {
            maxLeaves = leaves.length;
        }
    }

    if (fixtures.length === 0 || maxLeaves === 0) {
        return "";
    }

    return "Grid 0/0 Thru " +
        String(fixtures.length - 1) + "/" +
        String(maxLeaves - 1);
}


function GetFixtureDomainKeys(fixture: ABEFixture): string[] {
    const keys: string[] = [];

    for (let i = 0; i < fixture.subfixtures.length; i++) {
        const sub = fixture.subfixtures[i];

        if (!sub.isLeaf) {
            continue;
        }

        const parts = sub.address.split(".");
        const key = parts.length > 2 ? parts[1] : "ROOT";

        let exists = false;
        for (let j = 0; j < keys.length; j++) {
            if (keys[j] === key) {
                exists = true;
                break;
            }
        }

        if (!exists) {
            keys.push(key);
        }
    }

    return keys;
}


function GetDomainMasterAddress(
    fixture: ABEFixture,
    key: string,
): string {
    if (key === "ROOT") {
        return String(fixture.number);
    }

    return String(fixture.number) + "." + key;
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


function BuildMasterGroup(
    discoveredZone: ABEDiscoveredZone,
    groups: ABEGroup[],
): void {
    const zone = discoveredZone.zone;
    const fixtures = discoveredZone.fixtures;

    if (fixtures.length === 0) {
        return;
    }

    const group = CreateGroupModel(
        zone,
        GetZoneGroupNumber(zone, GROUP_ROLE_MASTER),
        zone.name + " MASTER",
        fixtures,
        "MASTER",
    );

    groups.push(group);
    StoreGroup(group, GetMainFixtureSelection(fixtures));
}


function BuildAllGroup(
    discoveredZone: ABEDiscoveredZone,
    groups: ABEGroup[],
): void {
    const zone = discoveredZone.zone;
    const fixtures = discoveredZone.fixtures;

    if (fixtures.length === 0) {
        return;
    }

    const group = CreateGroupModel(
        zone,
        GetZoneGroupNumber(zone, GROUP_ROLE_ALL),
        zone.name + " ALL",
        fixtures,
        "ALL",
    );

    groups.push(group);
    StoreGroup(group, GetMainFixtureSelection(fixtures));
}


function BuildEffectGroup(
    discoveredZone: ABEDiscoveredZone,
    groups: ABEGroup[],
    role: ABEGroupRole,
    offset: number,
    suffix: string,
): void {
    const zone = discoveredZone.zone;
    const fixtures = discoveredZone.fixtures;

    if (fixtures.length === 0) {
        return;
    }

    const addresses: string[] = [];
    let hasPixelFixture: boolean = false;

    for (let i = 0; i < fixtures.length; i++) {
        if (IsPixelFixture(fixtures[i])) {
            hasPixelFixture = true;
            break;
        }
    }

    let grid: string | undefined;

    if (hasPixelFixture) {
        const pixelAddresses = GetPixelGridAddresses(fixtures);

        for (let i = 0; i < pixelAddresses.length; i++) {
            addresses.push(pixelAddresses[i]);
        }

        grid = GetPixelGridCommand(fixtures);

        /* Non-pixel fixtures in a mixed zone still belong to the group. */
        for (let i = 0; i < fixtures.length; i++) {
            if (!IsPixelFixture(fixtures[i])) {
                addresses.push(String(fixtures[i].number));
            }
        }
    }
    else {
        for (let i = 0; i < fixtures.length; i++) {
            addresses.push(String(fixtures[i].number));
        }
    }

    const group = CreateGroupModel(
        zone,
        GetZoneGroupNumber(zone, offset),
        zone.name + " " + suffix,
        fixtures,
        role,
    );

    groups.push(group);
    StoreGroup(group, GetAddressSelection(addresses), grid);
}


function BuildDomainMasterGroups(
    discoveredZone: ABEDiscoveredZone,
    groups: ABEGroup[],
): void {
    const zone = discoveredZone.zone;
    const fixtures = discoveredZone.fixtures;

    const keys: string[] = [];

    for (let i = 0; i < fixtures.length; i++) {
        const fixture = fixtures[i];

        if (!IsPixelFixture(fixture)) {
            continue;
        }

        const fixtureKeys = GetFixtureDomainKeys(fixture);

        for (let k = 0; k < fixtureKeys.length; k++) {
            const key = fixtureKeys[k];

            if (key === "ROOT") {
                continue;
            }

            let exists = false;
            for (let j = 0; j < keys.length; j++) {
                if (keys[j] === key) {
                    exists = true;
                    break;
                }
            }

            if (!exists) {
                keys.push(key);
            }
        }
    }

    for (let d = 0; d < keys.length; d++) {
        const key = keys[d];
        const selections: string[] = [];
        const domainFixtures: ABEFixture[] = [];

        for (let i = 0; i < fixtures.length; i++) {
            const fixture = fixtures[i];

            if (!IsPixelFixture(fixture)) {
                continue;
            }

            const fixtureKeys = GetFixtureDomainKeys(fixture);
            let hasKey = false;

            for (let k = 0; k < fixtureKeys.length; k++) {
                if (fixtureKeys[k] === key) {
                    hasKey = true;
                    break;
                }
            }

            if (hasKey) {
                selections.push(
                    GetDomainMasterAddress(fixture, key),
                );
                domainFixtures.push(fixture);
            }
        }

        const group = CreateGroupModel(
            zone,
            GetDomainGroupNumber(zone, d),
            zone.name + " DOMAIN " + key + " MASTER",
            domainFixtures,
            "DOMAIN_MASTER",
            undefined,
            d + 1,
        );

        groups.push(group);
        StoreGroup(group, GetAddressSelection(selections));
    }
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

        BuildAllGroup(discoveredZone, groups);

        BuildEffectGroup(
            discoveredZone,
            groups,
            "GRID",
            GROUP_ROLE_GRID,
            "GRID",
        );

        BuildEffectGroup(
            discoveredZone,
            groups,
            "LINEAR",
            GROUP_ROLE_LINEAR,
            "LINEAR",
        );

        BuildMasterGroup(discoveredZone, groups);
        BuildDomainMasterGroups(discoveredZone, groups);
    }

    Echo("[ABE] ================================");
    Echo(
        "[ABE] GROUP BUILD COMPLETE (" +
        String(groups.length) + " groups)",
    );
    Echo("[ABE] ================================");

    return groups;
}
