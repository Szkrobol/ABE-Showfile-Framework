import {
    ABEZone,
} from "../Core/Zones";

import {
    ABEFixture,
} from "../Fixtures/Types";


export interface ABEGroup {

    number:
        number;

    name:
        string;

    zone:
        ABEZone;

    fixtures:
        ABEFixture[];
}