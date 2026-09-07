import {
    ABEZone,
} from "../Core/Zones";


/*
 * Group number layout inside one zone's 1000-number block.
 *
 * The zone base (zone.start) holds the ALL group. Structural groups
 * follow immediately, then pixel / cell groups start at +10.
 *
 * Example for Z03 (base 3000):
 *
 *   3000  ALL
 *   3001  OUTER
 *   3002  INNER
 *   3003  CENTER
 *   3004  ODD
 *   3005  EVEN
 *   3010  PIXEL 1
 *   3011  PIXEL 2
 *   ...
 */


export const GROUP_ROLE_ALL = 0;
export const GROUP_ROLE_OUTER = 1;
export const GROUP_ROLE_INNER = 2;
export const GROUP_ROLE_CENTER = 3;
export const GROUP_ROLE_ODD = 4;
export const GROUP_ROLE_EVEN = 5;

/* First offset used for pixel / cell groups. */
export const GROUP_PIXEL_START = 10;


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