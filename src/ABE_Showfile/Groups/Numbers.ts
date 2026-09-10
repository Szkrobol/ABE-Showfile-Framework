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
 * 004 : ODD        (pixel / selection order)
 * 005 : EVEN       (pixel / selection order)
 * 006 : FIX ODD    (whole physical fixtures)
 * 007 : FIX EVEN   (whole physical fixtures)
 *
 * Hierarchical pixel domains use 3 consecutive slots:
 * 010 : DOMAIN 1 MASTER
 * 011 : DOMAIN 1 GRID
 * 012 : DOMAIN 1 LINEAR
 * 013 : DOMAIN 2 MASTER
 * 014 : DOMAIN 2 GRID
 * 015 : DOMAIN 2 LINEAR
 * ...
 *
 * Domain ODD/EVEN groups use a separate range so existing
 * domain MASTER/GRID/LINEAR numbers remain stable:
 * 020 : DOMAIN 1 ODD
 * 021 : DOMAIN 1 EVEN
 * 022 : DOMAIN 2 ODD
 * 023 : DOMAIN 2 EVEN
 * ...
 *
 * User-defined position groups use 100..199.
 * The slot is local to the zone, so every zone keeps its own
 * 1000-number block and existing group numbers remain stable.
 */

export const GROUP_ROLE_ALL = 0;
export const GROUP_ROLE_GRID = 1;
export const GROUP_ROLE_LINEAR = 2;
export const GROUP_ROLE_MASTER = 3;
export const GROUP_ROLE_ODD = 4;
export const GROUP_ROLE_EVEN = 5;
export const GROUP_ROLE_FIX_ODD = 6;
export const GROUP_ROLE_FIX_EVEN = 7;

export const GROUP_DOMAIN_START = 10;
export const GROUP_DOMAIN_STRIDE = 3;

export const GROUP_DOMAIN_ODDEVEN_START = 20;
export const GROUP_DOMAIN_ODDEVEN_STRIDE = 2;

export const GROUP_POSITION_START = 100;


export function GetZoneGroupNumber(
    zone: ABEZone,
    roleOffset: number,
): number {
    return zone.start + roleOffset;
}


export function GetDomainGroupNumber(
    zone: ABEZone,
    domainIndex: number,
    roleOffset: number = 0,
): number {
    return zone.start + GROUP_DOMAIN_START +
        (domainIndex * GROUP_DOMAIN_STRIDE) + roleOffset;
}


export function GetDomainOddEvenGroupNumber(
    zone: ABEZone,
    domainIndex: number,
    roleOffset: number = 0,
): number {
    return zone.start + GROUP_DOMAIN_ODDEVEN_START +
        (domainIndex * GROUP_DOMAIN_ODDEVEN_STRIDE) + roleOffset;
}


export function GetPositionGroupNumber(
    zone: ABEZone,
    positionGroupIndex: number,
): number {
    return zone.start + GROUP_POSITION_START + positionGroupIndex;
}
