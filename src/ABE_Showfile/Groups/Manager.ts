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

function IsHierarchicalPixelFixture(fixture: ABEFixture): boolean {
    for (let i = 0; i < fixture.subfixtures.length; i++) {
        const sub = fixture.subfixtures[i];
        if (!sub.isLeaf) {
            continue;
        }
        const parts = sub.address.split(".");
        if (parts.length > 2) {
            return true;
        }
    }
    return false;
}

/*
 * IMPORTANT:
 * A hierarchical fixture cannot be selected by treating the full address
 * as an ordinary flat fixture number. For example:
 *
 *   Fixture 301.1.4 Thru 6
 *
 * is the documented grandMA3 syntax for a third-level child.
 *
 * ColorStrike therefore gets compact hierarchy-aware commands instead of
 * 504 individual "Fixture 6001.1.1 ..." tokens.
 */
function GetHierarchicalPixelSelection(
    fixtures: ABEFixture[],
    role: ABEGroupRole,
): string {
    const parts: string[] = [];

    for (let i = 0; i < fixtures.length; i++) {
        const fixture = fixtures[i];
        const leaves = GetLeafAddresses(fixture);

        if (leaves.length === 0) {
            continue;
        }

        if (role === "LINEAR") {
            let currentDomain = "";
            let rangeStart = 0;
            let rangeEnd = 0;
            let active = false;

            for (let j = 0; j < leaves.length; j++) {
                const addressParts = leaves[j].split(".");
                if (addressParts.length < 3) {
                    continue;
                }

                const domain = addressParts[1];
                const leaf = Number(addressParts[2]);

                if (!active) {
                    currentDomain = domain;
                    rangeStart = leaf;
                    rangeEnd = leaf;
                    active = true;
                }
                else if (domain === currentDomain && leaf === rangeEnd + 1) {
                    rangeEnd = leaf;
                }
                else {
                    parts.push(
                        "Fixture " + String(fixture.number) +
                        "." + currentDomain + "." + String(rangeStart) +
                        (rangeEnd > rangeStart
                            ? " Thru " + String(rangeEnd)
                            : ""),
                    );
                    currentDomain = domain;
                    rangeStart = leaf;
                    rangeEnd = leaf;
                }
            }

            if (active) {
                parts.push(
                    "Fixture " + String(fixture.number) +
                    "." + currentDomain + "." + String(rangeStart) +
                    (rangeEnd > rangeStart
                        ? " Thru " + String(rangeEnd)
                        : ""),
                );
            }

            continue;
        }

        /* GRID: same pixel index across all fixtures, domain by domain. */
        const domains: string[] = [];
        const maxByDomain: number[] = [];

        for (let j = 0; j < leaves.length; j++) {
            const addressParts = leaves[j].split(".");
            if (addressParts.length < 3) {
                continue;
            }

            const domain = addressParts[1];
            const leaf = Number(addressParts[2]);
            let domainIndex = -1;

            for (let d = 0; d < domains.length; d++) {
                if (domains[d] === domain) {
                    domainIndex = d;
                    break;
                }
            }

            if (domainIndex < 0) {
                domains.push(domain);
                maxByDomain.push(leaf);
            }
            else if (leaf > maxByDomain[domainIndex]) {
                maxByDomain[domainIndex] = leaf;
            }
        }

        for (let d = 0; d < domains.length; d++) {
            parts.push(
                "Fixture " + String(fixture.number) +
                "." + domains[d] + ".1 Thru " +
                String(maxByDomain[d]),
            );
        }
    }

    return parts.join(" ");
}

/* GRID order: row-major for simple multi-instance fixtures. */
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

/* LINEAR order: fixture-major for simple multi-instance fixtures. */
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

function GetPixelGridCommand(fixtures: ABEFixture[]): string {
    let maxLeaves = 0;

    for (let i = 0; i < fixtures.length; i++) {
        if (IsHierarchicalPixelFixture(fixtures[i])) {
            return "";
        }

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

    let hasPixelFixture = false;
    let hasHierarchicalFixture = false;

    for (let i = 0; i < fixtures.length; i++) {
        if (IsPixelFixture(fixtures[i])) {
            hasPixelFixture = true;
        }
        if (IsHierarchicalPixelFixture(fixtures[i])) {
            hasHierarchicalFixture = true;
        }
    }

    let selection = "";
    let grid: string | undefined;

    if (hasPixelFixture) {
        if (hasHierarchicalFixture) {
            selection = GetHierarchicalPixelSelection(fixtures, role);
        }
        else {
            const addresses =
                role === "GRID"
                    ? GetPixelGridAddresses(fixtures)
                    : GetPixelLinearAddresses(fixtures);

            selection = GetAddressSelection(addresses);

            if (role === "GRID") {
                const pixelGrid = GetPixelGridCommand(fixtures);
                if (pixelGrid.length > 0) {
                    grid = pixelGrid;
                }
            }
        }

        for (let i = 0; i < fixtures.length; i++) {
            if (!IsPixelFixture(fixtures[i])) {
                if (selection.length > 0) {
                    selection += " ";
                }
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

function BuildDomainMasterGroups(
    discoveredZone: ABEDiscoveredZone,
    groups: ABEGroup[],
): void {
    const zone = discoveredZone.zone;
    const fixtures = discoveredZone.fixtures;
    const keys: string[] = [];

    for (let i = 0; i < fixtures.length; i++) {
        if (!IsPixelFixture(fixtures[i])) {
            continue;
        }

        const fixtureKeys = GetFixtureDomainKeys(fixtures[i]);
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
                selections.push(GetDomainMasterAddress(fixture, key));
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
