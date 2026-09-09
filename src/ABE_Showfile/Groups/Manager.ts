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
    GROUP_ROLE_ODD,
    GROUP_ROLE_EVEN,
    GetZoneGroupNumber,
    GetDomainGroupNumber,
    GetDomainOddEvenGroupNumber,
} from "./Numbers";

import {
    IsGroupEnabled,
    ResolveGroupName,
} from "./Config";

function EscapeCommandString(value: string): string {
    let result = "";
    for (let i = 0; i < value.length; i++) {
        const character = value.charAt(i);
        if (character === "\\") result += "\\\\";
        else if (character === '"') result += '\\"';
        else result += character;
    }
    return result;
}

function StoreGroup(group: ABEGroup, selection: string, grid?: string): boolean {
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
        Echo("[ABE] " + group.zone.key + " group " + group.name + " skipped: empty selection.");
        return false;
    }

    Echo("[ABE] Building Group " + String(group.number) + " " + group.name + " -> selection: " + selection);
    Cmd("ClearAll");

    if (grid !== undefined && grid.length > 0) {
        Echo("[ABE] Selection Grid -> " + grid);
        Cmd(grid);
    }

    Cmd(selection);
    Cmd("Store Group " + String(group.number) + ' "' + EscapeCommandString(group.name) + '" /Overwrite');
    Cmd("ClearAll");
    return true;
}

function GetMainFixtureSelection(fixtures: ABEFixture[]): string {
    const parts: string[] = [];
    for (let i = 0; i < fixtures.length; i++) {
        parts.push(String(fixtures[i].number));
    }
    return parts.length > 0 ? "Fixture " + parts.join(" + ") : "";
}

function GetAddressSelection(addresses: string[]): string {
    const parts: string[] = [];
    for (let i = 0; i < addresses.length; i++) {
        if (addresses[i].length > 0) {
            parts.push("Fixture " + addresses[i]);
        }
    }
    return parts.join(" ");
}

/*
 * Structural decisions come from Discovery.profile.
 * Manager must never identify a fixture by manufacturer/model name.
 */
function IsPixelFixture(fixture: ABEFixture): boolean {
    return fixture.profile.multiInstance;
}

function GetLeafAddresses(fixture: ABEFixture): string[] {
    const addresses: string[] = [];

    for (let i = 0; i < fixture.subfixtures.length; i++) {
        if (fixture.subfixtures[i].isLeaf) {
            addresses.push(fixture.subfixtures[i].address);
        }
    }

    return addresses;
}

function IsHierarchicalPixelFixture(fixture: ABEFixture): boolean {
    return fixture.profile.hierarchical;
}

function GetFixtureDomainKeys(fixture: ABEFixture): string[] {
    return fixture.profile.domainKeys;
}

function GetDomainMasterAddress(fixture: ABEFixture, key: string): string {
    return key === "ROOT"
        ? String(fixture.number)
        : String(fixture.number) + "." + key;
}

function GetDomainLeafCount(fixture: ABEFixture, key: string): number {
    let maxLeaf = 0;
    const leaves = GetLeafAddresses(fixture);

    for (let i = 0; i < leaves.length; i++) {
        const parts = leaves[i].split(".");

        if (parts.length >= 3 && parts[1] === key) {
            const leaf = Number(parts[2]);
            if (leaf > maxLeaf) maxLeaf = leaf;
        }
    }

    return maxLeaf;
}

function GetDomainKeys(fixtures: ABEFixture[]): string[] {
    const keys: string[] = [];

    for (let i = 0; i < fixtures.length; i++) {
        if (!IsPixelFixture(fixtures[i])) continue;

        const fixtureKeys = GetFixtureDomainKeys(fixtures[i]);

        for (let k = 0; k < fixtureKeys.length; k++) {
            const key = fixtureKeys[k];
            if (key === "ROOT") continue;

            let exists = false;
            for (let j = 0; j < keys.length; j++) {
                if (keys[j] === key) exists = true;
            }

            if (!exists) keys.push(key);
        }
    }

    return keys;
}

function GetDomainLinearSelection(fixtures: ABEFixture[], key: string): string {
    const parts: string[] = [];

    for (let i = 0; i < fixtures.length; i++) {
        const fixture = fixtures[i];
        const maxLeaf = GetDomainLeafCount(fixture, key);

        if (maxLeaf <= 0) continue;

        parts.push(
            "Fixture " + String(fixture.number) +
            "." + key + ".1 Thru " + String(maxLeaf),
        );
    }

    return parts.join(" ");
}

function GetDomainGridSelection(fixtures: ABEFixture[], key: string): string {
    const first = fixtures.length > 0 ? fixtures[0].number : 0;
    const last = fixtures.length > 0 ? fixtures[fixtures.length - 1].number : 0;
    let maxLeaf = 0;

    for (let i = 0; i < fixtures.length; i++) {
        const count = GetDomainLeafCount(fixtures[i], key);
        if (count > maxLeaf) maxLeaf = count;
    }

    if (first === 0 || maxLeaf === 0) return "";

    return "Fixture " + String(first) +
        " Thru " + String(last) +
        "." + key + ".1 Thru " + String(maxLeaf);
}

function GetDomainGridCommand(fixtures: ABEFixture[], key: string): string {
    if (fixtures.length === 0) return "";

    let maxLeaf = 0;
    for (let i = 0; i < fixtures.length; i++) {
        const count = GetDomainLeafCount(fixtures[i], key);
        if (count > maxLeaf) maxLeaf = count;
    }

    if (maxLeaf === 0) return "";

    return "Grid 0/0 Thru " +
        String(fixtures.length - 1) +
        "/" + String(maxLeaf - 1);
}

function GetPixelGridAddresses(fixtures: ABEFixture[]): string[] {
    const leaves: string[][] = [];
    let maxLeaves = 0;

    for (let i = 0; i < fixtures.length; i++) {
        const fixtureLeaves = GetLeafAddresses(fixtures[i]);
        leaves.push(fixtureLeaves);

        if (fixtureLeaves.length > maxLeaves) {
            maxLeaves = fixtureLeaves.length;
        }
    }

    const addresses: string[] = [];

    for (let pixel = 0; pixel < maxLeaves; pixel++) {
        for (let fixture = 0; fixture < leaves.length; fixture++) {
            if (pixel < leaves[fixture].length) {
                addresses.push(leaves[fixture][pixel]);
            }
        }
    }

    return addresses;
}

function GetPixelLinearAddresses(fixtures: ABEFixture[]): string[] {
    const addresses: string[] = [];

    for (let i = 0; i < fixtures.length; i++) {
        const fixtureLeaves = GetLeafAddresses(fixtures[i]);

        for (let j = 0; j < fixtureLeaves.length; j++) {
            addresses.push(fixtureLeaves[j]);
        }
    }

    return addresses;
}

function GetOddEvenAddresses(fixtures: ABEFixture[], odd: boolean): string[] {
    const addresses: string[] = [];
    let order = 0;

    for (let i = 0; i < fixtures.length; i++) {
        const fixture = fixtures[i];

        if (IsPixelFixture(fixture)) {
            const leaves = GetLeafAddresses(fixture);

            for (let j = 0; j < leaves.length; j++) {
                if ((order % 2 === 0) === odd) {
                    addresses.push(leaves[j]);
                }
                order++;
            }
        }
        else {
            if ((order % 2 === 0) === odd) {
                addresses.push(String(fixture.number));
            }
            order++;
        }
    }

    return addresses;
}

function GetDomainOddEvenAddresses(
    fixtures: ABEFixture[],
    key: string,
    odd: boolean,
): string[] {
    const addresses: string[] = [];
    let order = 0;

    for (let i = 0; i < fixtures.length; i++) {
        const leaves = GetLeafAddresses(fixtures[i]);

        for (let j = 0; j < leaves.length; j++) {
            const parts = leaves[j].split(".");

            if (parts.length < 3 || parts[1] !== key) continue;

            if ((order % 2 === 0) === odd) {
                addresses.push(leaves[j]);
            }

            order++;
        }
    }

    return addresses;
}

function GetPixelGridCommand(fixtures: ABEFixture[]): string {
    let maxLeaves = 0;

    for (let i = 0; i < fixtures.length; i++) {
        const leaves = GetLeafAddresses(fixtures[i]);
        if (leaves.length > maxLeaves) maxLeaves = leaves.length;
    }

    if (fixtures.length === 0 || maxLeaves === 0) return "";

    return "Grid 0/0 Thru " +
        String(fixtures.length - 1) +
        "/" + String(maxLeaves - 1);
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
    if (fixtures.length === 0) return;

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
    if (fixtures.length === 0) return;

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

function BuildOddEvenGroups(
    discoveredZone: ABEDiscoveredZone,
    groups: ABEGroup[],
): void {
    const zone = discoveredZone.zone;
    const fixtures = discoveredZone.fixtures;
    if (fixtures.length === 0) return;

    const odd = CreateGroupModel(
        zone,
        GetZoneGroupNumber(zone, GROUP_ROLE_ODD),
        zone.name + " ODD",
        fixtures,
        "ODD",
    );

    groups.push(odd);
    StoreGroup(odd, GetAddressSelection(GetOddEvenAddresses(fixtures, true)));

    const even = CreateGroupModel(
        zone,
        GetZoneGroupNumber(zone, GROUP_ROLE_EVEN),
        zone.name + " EVEN",
        fixtures,
        "EVEN",
    );

    groups.push(even);
    StoreGroup(even, GetAddressSelection(GetOddEvenAddresses(fixtures, false)));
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
    if (fixtures.length === 0) return;

    let hasPixelFixture = false;
    let hierarchical = false;

    for (let i = 0; i < fixtures.length; i++) {
        if (IsPixelFixture(fixtures[i])) hasPixelFixture = true;
        if (IsHierarchicalPixelFixture(fixtures[i])) hierarchical = true;
    }

    if (hierarchical) return;

    let selection = "";
    let grid: string | undefined;

    if (hasPixelFixture) {
        const addresses = role === "GRID"
            ? GetPixelGridAddresses(fixtures)
            : GetPixelLinearAddresses(fixtures);

        selection = GetAddressSelection(addresses);

        if (role === "GRID") {
            const pixelGrid = GetPixelGridCommand(fixtures);
            if (pixelGrid.length > 0) grid = pixelGrid;
        }

        for (let i = 0; i < fixtures.length; i++) {
            if (!IsPixelFixture(fixtures[i])) {
                if (selection.length > 0) selection += " ";
                selection += "Fixture " + String(fixtures[i].number);
            }
        }
    }
    else {
        selection = GetMainFixtureSelection(fixtures);
    }

    const group = CreateGroupModel(
        zone,
        GetZoneGroupNumber(zone, offset),
        zone.name + " " + suffix,
        fixtures,
        role,
    );

    groups.push(group);
    StoreGroup(group, selection, grid);
}

function BuildDomainGroups(
    discoveredZone: ABEDiscoveredZone,
    groups: ABEGroup[],
): void {
    const zone = discoveredZone.zone;
    const fixtures = discoveredZone.fixtures;
    const keys = GetDomainKeys(fixtures);

    for (let d = 0; d < keys.length; d++) {
        const key = keys[d];
        const domainFixtures: ABEFixture[] = [];
        const masterAddresses: string[] = [];

        for (let i = 0; i < fixtures.length; i++) {
            const fixture = fixtures[i];

            if (GetDomainLeafCount(fixture, key) > 0) {
                domainFixtures.push(fixture);
                masterAddresses.push(GetDomainMasterAddress(fixture, key));
            }
        }

        if (domainFixtures.length === 0) continue;

        const masterNumber = GetDomainGroupNumber(
            zone,
            d,
            GROUP_ROLE_MASTER - GROUP_ROLE_MASTER,
        );

        const gridNumber = GetDomainGroupNumber(
            zone,
            d,
            GROUP_ROLE_GRID - GROUP_ROLE_ALL,
        );

        const linearNumber = GetDomainGroupNumber(
            zone,
            d,
            GROUP_ROLE_LINEAR - GROUP_ROLE_ALL,
        );

        const master = CreateGroupModel(
            zone,
            masterNumber,
            zone.name + " DOMAIN " + String(d + 1) + " MASTER",
            domainFixtures,
            "DOMAIN_MASTER",
            undefined,
            d + 1,
        );

        groups.push(master);
        StoreGroup(master, GetAddressSelection(masterAddresses));

        const gridSelection = GetDomainGridSelection(domainFixtures, key);
        const gridCommand = GetDomainGridCommand(domainFixtures, key);

        const grid = CreateGroupModel(
            zone,
            gridNumber,
            zone.name + " DOMAIN " + String(d + 1) + " GRID",
            domainFixtures,
            "GRID",
            undefined,
            d + 1,
        );

        groups.push(grid);
        StoreGroup(grid, gridSelection, gridCommand);

        const linearSelection = GetDomainLinearSelection(domainFixtures, key);

        const linear = CreateGroupModel(
            zone,
            linearNumber,
            zone.name + " DOMAIN " + String(d + 1) + " LINEAR",
            domainFixtures,
            "LINEAR",
            undefined,
            d + 1,
        );

        groups.push(linear);
        StoreGroup(linear, linearSelection);

        const oddNumber = GetDomainOddEvenGroupNumber(zone, d, 0);
        const odd = CreateGroupModel(
            zone,
            oddNumber,
            zone.name + " DOMAIN " + String(d + 1) + " ODD",
            domainFixtures,
            "ODD",
            undefined,
            d + 1,
        );

        groups.push(odd);
        StoreGroup(
            odd,
            GetAddressSelection(
                GetDomainOddEvenAddresses(domainFixtures, key, true),
            ),
        );

        const evenNumber = GetDomainOddEvenGroupNumber(zone, d, 1);
        const even = CreateGroupModel(
            zone,
            evenNumber,
            zone.name + " DOMAIN " + String(d + 1) + " EVEN",
            domainFixtures,
            "EVEN",
            undefined,
            d + 1,
        );

        groups.push(even);
        StoreGroup(
            even,
            GetAddressSelection(
                GetDomainOddEvenAddresses(domainFixtures, key, false),
            ),
        );
    }
}

export function BuildGroups(discovery: ABEDiscoveredPatch): ABEGroup[] {
    const groups: ABEGroup[] = [];

    Echo("[ABE] ================================");
    Echo("[ABE] GROUP BUILD");
    Echo("[ABE] ================================");

    for (let i = 0; i < discovery.zones.length; i++) {
        const discoveredZone = discovery.zones[i];
        let hierarchical = false;

        for (let f = 0; f < discoveredZone.fixtures.length; f++) {
            if (IsHierarchicalPixelFixture(discoveredZone.fixtures[f])) {
                hierarchical = true;
            }
        }

        BuildAllGroup(discoveredZone, groups);

        if (hierarchical) {
            BuildDomainGroups(discoveredZone, groups);
        }
        else {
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
        }

        BuildOddEvenGroups(discoveredZone, groups);
        BuildMasterGroup(discoveredZone, groups);
    }

    Echo("[ABE] ================================");
    Echo("[ABE] GROUP BUILD COMPLETE (" + String(groups.length) + " groups)");
    Echo("[ABE] ================================");

    return groups;
}
