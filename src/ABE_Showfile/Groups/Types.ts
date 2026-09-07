import {
    ABEZone,
} from "../Core/Zones";

import {
    ABEFixture,
} from "../Fixtures/Types";


/*
 * Role of an auto-generated group within a zone.
 *
 * Structural roles are derived from the position of the fixture in the
 * zone list (see plan chapter 4). PIXEL groups address individual cells
 * of multi-instance fixtures.
 */
export type ABEGroupRole =
    | "ALL"
    | "OUTER"
    | "INNER"
    | "CENTER"
    | "ODD"
    | "EVEN"
    | "PIXEL";


export interface ABEGroup {

    number:
        number;

    name:
        string;

    zone:
        ABEZone;

    /*
     * Fixtures referenced by this group. For PIXEL groups this is the
     * single parent fixture the group points at.
     */
    fixtures:
        ABEFixture[];

    role:
        ABEGroupRole;

    /* For PIXEL groups: which cell (1-based) inside the parent. */
    cell?:
        number;
}