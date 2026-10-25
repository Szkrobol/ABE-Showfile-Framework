import { ABEZone } from "../Core/Zones";
import { ABEFixture } from "../Fixtures/Types";
import {
    GROUP_ROLE_ALL,
    GROUP_ROLE_GRID,
    GROUP_ROLE_LINEAR,
    GetDomainGroupNumber,
    GetZoneGroupNumber,
} from "./Numbers";

/*
 * Groups an effect of a zone runs on: the zone's GRID group. A zone with hierarchical pixel fixtures has no zone-wide
 * GRID group (see Groups/Manager.ts BuildGroups); its pixels sit in one GRID group per domain, so those are all returned
 * (an effect then has one recipe line per group). The numbering is the one Manager.ts uses.
 */
export function GetZoneGridGroups(zone: ABEZone, representative: ABEFixture): number[] {
    return GetZoneRoleGroups(zone, representative, GROUP_ROLE_GRID);
}

/*
 * The LINEAR counterparts of GetZoneGridGroups, same order. An operator can switch an effect's recipe line between the
 * two (the old FX Setter did it with `recipe.selection = Groups.<n+1>`), so a line may legitimately hold either.
 */
export function GetZoneLinearGroups(zone: ABEZone, representative: ABEFixture): number[] {
    return GetZoneRoleGroups(zone, representative, GROUP_ROLE_LINEAR);
}

function GetZoneRoleGroups(zone: ABEZone, representative: ABEFixture, role: number): number[] {
    if (!representative.profile.hierarchical) return [GetZoneGroupNumber(zone, role)];

    const groups: number[] = [];
    let domain = 0;
    for (let i = 0; i < representative.profile.domainKeys.length; i++) {
        if (representative.profile.domainKeys[i] === "ROOT") continue;
        groups.push(GetDomainGroupNumber(zone, domain, role - GROUP_ROLE_ALL));
        domain++;
    }
    return groups;
}
