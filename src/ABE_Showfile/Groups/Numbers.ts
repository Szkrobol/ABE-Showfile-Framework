import {
    ABEZone,
} from "../Core/Zones";


/*
 * Group number layout inside one zone's 1000-number block.
 *
 * 000-006 : fixed base groups
 * 010+    : generated pixel masters / logical pixel domains
 * 100+    : reserved for future ring / structural groups
 */

export const GROUP_ROLE_GRID = 0;
export const GROUP_ROLE_LINEAR = 1;
export const GROUP_ROLE_SYM = 2;
export const GROUP_ROLE_ODD = 3;
export const GROUP_ROLE_EVEN = 4;
export const GROUP_ROLE_SPECIAL_1 = 5;
export const GROUP_ROLE_SPECIAL_2 = 6;

export const GROUP_PIXEL_START = 10;
export const GROUP_RING_START = 100;


export function GetZoneGroupNumber(
    zone: ABEZone,
    roleOffset: number,
): number {
    return zone.start + roleOffset;
}


export function GetPixelGroupNumber(
    zone: ABEZone,
    pixelIndex: number,
): number {
    return zone.start + GROUP_PIXEL_START + pixelIndex;
}


export function GetRingGroupNumber(
    zone: ABEZone,
    ringIndex: number,
): number {
    return zone.start + GROUP_RING_START + ringIndex;
}
