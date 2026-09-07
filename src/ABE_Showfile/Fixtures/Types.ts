import {
    ABEZone,
} from "../Core/Zones";


/*
 * Detected hardware capabilities of a fixture.
 *
 * ABE is capability-driven (see plan chapter 8):
 * we never offer a button / feature the fixture does not have.
 */
export interface ABECapabilities {
    dimmer: boolean;
    pan: boolean;
    tilt: boolean;
    color: boolean;
    zoom: boolean;
    focus: boolean;
    gobo1: boolean;
    gobo2: boolean;
    prism: boolean;
    frost: boolean;
    strobe: boolean;
}


export function CreateEmptyCapabilities(): ABECapabilities {
    return {
        dimmer: false,
        pan: false,
        tilt: false,
        color: false,
        zoom: false,
        focus: false,
        gobo1: false,
        gobo2: false,
        prism: false,
        frost: false,
        strobe: false,
    };
}


export function MergeCapabilities(target: ABECapabilities, source: ABECapabilities): ABECapabilities {
    return {
        dimmer: target.dimmer || source.dimmer,
        pan: target.pan || source.pan,
        tilt: target.tilt || source.tilt,
        color: target.color || source.color,
        zoom: target.zoom || source.zoom,
        focus: target.focus || source.focus,
        gobo1: target.gobo1 || source.gobo1,
        gobo2: target.gobo2 || source.gobo2,
        prism: target.prism || source.prism,
        frost: target.frost || source.frost,
        strobe: target.strobe || source.strobe,
    };
}


export interface ABEGroupingFixture {
    number: number;
    name: string;
    zone: ABEZone;
}


/*
 * A subfixture (cell / instance) of a patched fixture.
 * A multi-instance fixture (e.g. a pixel bar, or a wash with many
 * cells) exposes several SubFixture children. We keep each one so the
 * generated groups can address every cell individually.
 */
export interface ABESubFixture {
    /* 1-based cell index as used on the MA3 command line (X.1, X.2 ...) */
    cell: number;
    /* Parent fixture number */
    parentNumber: number;
    /*
     * Command-line address segment used to select this single cell.
     * For a fixture with subfixtures this is e.g. "1001.2".
     * For a single-cell fixture it is just the fixture number.
     */
    address: string;
}


export interface ABEFixture {
    number: number;
    name: string;
    zone: ABEZone;
    /* Number of the grouping fixture this fixture belongs to. */
    parentNumber: number;
    /* Subfixtures (cells) of this fixture. At least one entry always exists. */
    subfixtures: ABESubFixture[];
    subfixtureCount: number;
    capabilities: ABECapabilities;
    /* How many attributes/channels were inspected (debug helper). */
    channelCount: number;
}