import {
    ABEZone,
} from "../Core/Zones";


/*
 * Initial group layout inside one zone's 1000-number block.
 *
 * 000 : ALL
 * 001 : GRID
 * 002 : LINEAR
 * 003 : MASTER
 * 010+ : generated functional domain masters
 */

export const GROUP_ROLE_ALL = 0;
export const GROUP_ROLE_GRID = 1;
export const GROUP_ROLE_LINEAR = 2;
export const GROUP_ROLE_MASTER = 3;

export const GROUP_DOMAIN_START = 10;


export function GetZoneGroupNumber(
    zone: ABEZone,
    roleOffset: number,
): number {
    return zone.start + roleOffset;
}


export function GetDomainGroupNumber(
    zone: ABEZone,
    domainIndex: number,
): number {
    return zone.start + GROUP_DOMAIN_START + domainIndex;
}
