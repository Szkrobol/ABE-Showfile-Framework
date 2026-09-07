import {
    ABEZone,
} from "../Core/Zones";

import {
    ABEFixture,
} from "../Fixtures/Types";


/*
 * Role of an auto-generated group within a zone.
 *
 * - GRID      : ogólna selekcja całej strefy (grid 3D lub linearny).
 * - LINEAR    : ta sama strefa w porządku linearnym (kolejność początkowa).
 * - SYM       : grupa symetryczna (lustrzana względem środka).
 * - SPECIAL_1 : pusty placeholder definiowany przez użytkownika.
 * - SPECIAL_2 : pusty placeholder definiowany przez użytkownika.
 * - PIXEL     : grupa dla POJEDYNCZEJ instancji / komórki (tylko
 *               multi-instance fixtures).
 * - RING      : grupa dla pojedynczego ringa pozycji (definiowana później).
 */
export type ABEGroupRole =
    | "GRID"
    | "LINEAR"
    | "SYM"
    | "ODD"
    | "EVEN"
    | "SPECIAL_1"
    | "SPECIAL_2"
    | "PIXEL"
    | "RING";


export interface ABEGroup {

    number:
        number;

    name:
        string;

    zone:
        ABEZone;

    /*
     * Fixtures referenced by this group. For PIXEL groups this is the
     * single parent fixture whose cell(s) the group addresses.
     */
    fixtures:
        ABEFixture[];

    role:
        ABEGroupRole;

    /* For PIXEL groups: which cell (1-based) inside the parent. */
    cell?:
        number;

    /* For RING groups: ring index. */
    ring?:
        number;
}