import {
    ABEZone,
} from "../Core/Zones";

import {
    ABEFixture,
} from "../Fixtures/Types";


export type ABEGroupRole =
    | "ALL"
    | "GRID"
    | "LINEAR"
    | "MASTER"
    | "ODD"
    | "EVEN"
    | "FIX_ODD"
    | "FIX_EVEN"
    | "DOMAIN_MASTER"
    | "POSITION";


export interface ABEGroup {
    number: number;
    name: string;
    zone: ABEZone;
    fixtures: ABEFixture[];
    role: ABEGroupRole;

    /* Optional topology metadata for generated domain groups. */
    fixtureNumber?: number;
    domain?: number;
    positionGroupIndex?: number;
}
