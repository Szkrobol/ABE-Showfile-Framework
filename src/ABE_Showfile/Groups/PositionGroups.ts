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
    GetPositionGroupNumber,
} from "./Numbers";


export interface ABEPositionGroupConfigEntry {
    key: string;
    zoneId: number;
    index: number;
    enabled: boolean;
    name: string;
    fixtureNumbers: number[];
}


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


function GetMasterGroupForZone(
    groups: ABEGroup[],
    zoneId: number,
): ABEGroup | null {
    for (let i = 0; i < groups.length; i++) {
        if (groups[i].zone.id === zoneId && groups[i].role === "MASTER") {
            return groups[i];
        }
    }
    return null;
}


function GetMasterFixtures(
    master: ABEGroup,
    requested: number[],
): ABEFixture[] {
    const result: ABEFixture[] = [];

    for (let i = 0; i < requested.length; i++) {
        for (let f = 0; f < master.fixtures.length; f++) {
            if (master.fixtures[f].number === requested[i]) {
                result.push(master.fixtures[f]);
                break;
            }
        }
    }

    return result;
}


function BuildSelection(fixtures: ABEFixture[]): string {
    const parts: string[] = [];
    for (let i = 0; i < fixtures.length; i++) {
        parts.push(String(fixtures[i].number));
    }
    if (parts.length === 0) return "";
    return "Fixture " + parts.join(" + ");
}


function StorePositionGroup(
    zone: ABEZone,
    entry: ABEPositionGroupConfigEntry,
    fixtures: ABEFixture[],
): ABEGroup | null {
    if (!entry.enabled || fixtures.length === 0) return null;

    const number = GetPositionGroupNumber(zone, entry.index);
    const group: ABEGroup = {
        number,
        name: entry.name,
        zone,
        fixtures,
        role: "POSITION",
        positionGroupIndex: entry.index,
    };

    const selection = BuildSelection(fixtures);
    if (selection.length === 0) return null;

    Echo(
        "[ABE] Building position group " + String(number) +
        " " + group.name + " -> " + selection,
    );

    Cmd("ClearAll");
    Cmd(selection);
    Cmd(
        "Store Group " + String(number) +
        ' "' + EscapeCommandString(group.name) + '" /Overwrite',
    );
    Cmd("ClearAll");

    return group;
}


export function BuildPositionGroups(
    discovery: ABEDiscoveredPatch,
    entries: ABEPositionGroupConfigEntry[],
    groups: ABEGroup[],
): ABEGroup[] {
    const result: ABEGroup[] = [];

    for (let z = 0; z < discovery.zones.length; z++) {
        const discoveredZone = discovery.zones[z];
        const master = GetMasterGroupForZone(groups, discoveredZone.zone.id);

        if (master === null) {
            Echo(
                "[ABE] POSITION GROUPS -> missing MASTER for " +
                discoveredZone.zone.key,
            );
            continue;
        }

        for (let i = 0; i < entries.length; i++) {
            const entry = entries[i];
            if (entry.zoneId !== discoveredZone.zone.id) continue;

            const fixtures = GetMasterFixtures(master, entry.fixtureNumbers);
            const group = StorePositionGroup(
                discoveredZone.zone,
                entry,
                fixtures,
            );
            if (group !== null) result.push(group);
        }
    }

    return result;
}


export function GetPositionGroupsForZone(
    entries: ABEPositionGroupConfigEntry[],
    zoneId: number,
): ABEPositionGroupConfigEntry[] {
    const result: ABEPositionGroupConfigEntry[] = [];
    for (let i = 0; i < entries.length; i++) {
        if (entries[i].zoneId === zoneId) result.push(entries[i]);
    }
    return result;
}
