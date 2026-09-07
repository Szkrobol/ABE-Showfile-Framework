import {
    ABEZone,
} from "../Core/Zones";


export interface ABEGroupingFixture {
    number: number;
    name: string;
    zone: ABEZone;
}


export interface ABEFixture {
    number: number;
    name: string;
    zone: ABEZone;
    parentNumber: number;
}