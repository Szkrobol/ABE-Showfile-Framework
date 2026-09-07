import {
    ABEZone,
} from "../Core/Zones";


/*
 * Group number layout inside one zone's 1000-number block.
 *
 * ABE builds a small fixed set of base groups per zone, plus per-cell
 * (pixel) groups for multi-instance fixtures and ring positions.
 *
 * Example for Z03 (base 3000):
 *
 *   3000  Z03 ALL / GRID        (ogólna, grid 3D lub linearny)
 *   3001  Z03 LINEAR            (linearna)
 *   3002  Z03 SYM               (symetryczna)
 *   3003  Z03 SPECJALNE 1        (pusty placeholder)
 *   3004  Z03 SPECJALNE 2        (pusty placeholder)
 *   3010  Z03 PIXEL 1           (gry dla instancji)
 *   3011  Z03 PIXEL 2
 *   ...
 */


/* Base-group offsets. */
export const GROUP_ROLE_GRID = 0;   // ogólna (ALL / grid)
export const GROUP_ROLE_LINEAR = 1; // linearna
export const GROUP_ROLE_SYM = 2;    // symetryczna
export const GROUP_ROLE_ODD = 3;    // nieparzyste
export const GROUP_ROLE_EVEN = 4;   // parzyste
export const GROUP_ROLE_SPECIAL_1 = 5; // specjalna 1 (placeholder)
export const GROUP_ROLE_SPECIAL_2 = 6; // specjalna 2 (placeholder)

/* First offset used for pixel / cell groups. */
export const GROUP_PIXEL_START = 10;

/* Offset base for ring groups (we leave room for pixels). */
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