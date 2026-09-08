import {
    ABEZone,
} from "../Core/Zones";

import {
    ABEFixture,
} from "../Fixtures/Types";


/*
 * Role of an auto-generated group within a zone.
 *
 * The important distinction is between a physical fixture master and an
 * effect element (pixel master). Busking groups for color / dimmer effects
 * can use pixel masters, while movement / position groups can continue to
 * use fixture masters.
 */
export type ABEGroupRole =
    | "GRID"
    | "LINEAR"
    | "SYM"
    | "ODD"
    | "EVEN"
    | "SPECIAL_1"
    | "SPECIAL_2"
    | "PIXEL_MASTER"
    | "RING";


export interface ABEGroup {
    number: number;
    name: string;
    zone: ABEZone;

    /*
     * Physical fixtures referenced by this group. For PIXEL_MASTER this is
     * the parent fixture whose discovered subfixture addresses are stored.
     */
    fixtures: ABEFixture[];

    role: ABEGroupRole;

    /* Optional topology metadata for a pixel master. */
    fixtureNumber?: number;
    domain?: number;
}
