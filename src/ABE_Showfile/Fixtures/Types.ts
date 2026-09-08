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
 * A node / cell in the discovered subfixture hierarchy.
 *
 * The hierarchy can be deeper than X.1 / X.2. For example:
 *
 * 6001.1       structural Plate node
 * 6001.1.1     actual Plate pixel
 * 6001.1.2     actual Plate pixel
 * 6001.2       structural Beam node
 * 6001.2.1     actual Beam pixel
 *
 * `depth` tells us where the node sits in the hierarchy and `isLeaf`
 * tells later generators whether it is an actual leaf cell or an
 * intermediate structural node.
 */
export interface ABESubFixture {
    /* 1-based discovery index within the parent fixture */
    cell: number;
    /* Parent fixture number */
    parentNumber: number;
    /* Full command-line address, e.g. "6001.1.7" */
    address: string;
    /* Hierarchy depth below the parent fixture */
    depth: number;
    /* True when this node has no child subfixtures */
    isLeaf: boolean;
}


export interface ABEFixture {
    number: number;
    name: string;
    zone: ABEZone;
    /* Number of the grouping fixture this fixture belongs to. */
    parentNumber: number;
    /* Full discovered subfixture hierarchy. At least one entry always exists. */
    subfixtures: ABESubFixture[];
    subfixtureCount: number;
    capabilities: ABECapabilities;
    /* How many attributes/channels were inspected (debug helper). */
    channelCount: number;
}