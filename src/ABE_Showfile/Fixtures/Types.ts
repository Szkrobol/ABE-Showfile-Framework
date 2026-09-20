import {
    ABEZone,
} from "../Core/Zones";

export type ABEFeatureGroup =
    | "DIMMER"
    | "POSITION"
    | "GOBO"
    | "COLOR"
    | "BEAM"
    | "FOCUS"
    | "CONTROL"
    | "";

export type ABEStrobeMode =
    | "NATIVE"
    | "SHUTTER"
    | "DIMMER"
    | "NONE";

export interface ABEChannelSet {
    index: number;
    name: string;
}

export interface ABEChannelFunction {
    name: string;
    channelSets: ABEChannelSet[];
}

export type ABESemanticCapabilityRole =
    | "DIMMER" | "POSITION" | "COLOR" | "COLOR_RGB" | "GOBO" | "BEAM"
    | "FOCUS" | "FROST" | "STROBE" | "EFFECT" | "CONTROL" | "OTHER";

export interface ABEDiscoveredAttribute {
    name: string;
    featureGroup: ABEFeatureGroup;
    uiChannelIndex: number | null;
    channelSets: ABEChannelSet[];
    channelFunctions?: ABEChannelFunction[];
    semanticRoles?: ABESemanticCapabilityRole[];
    sourceName?: string;
    sourcePath?: string;
    sourceNumber?: number | null;
    sourceDepth?: number;
}

export type ABECapabilitySourceKind =
    | "ROOT"
    | "MODULE"
    | "PIXEL_GROUP"
    | "INSTANCE"
    | "OTHER";

export interface ABESemanticCapabilitySource {
    kind: ABECapabilitySourceKind;
    name: string;
    path: string;
    depth: number;
    number: number | null;
    attributes: ABEDiscoveredAttribute[];
    roles: ABESemanticCapabilityRole[];
}

export interface ABESemanticCapabilityModel {
    sources: ABESemanticCapabilitySource[];
}

export type ABENativeStrobeFunctionType =
    | "STROBE"
    | "RANDOM"
    | "PULSE"
    | "MODE";

export interface ABENativeStrobeFunction {
    type: ABENativeStrobeFunctionType;
    name: string;
    attribute: string;
    channelSets: ABEChannelSet[];
}

export interface ABENativeStrobeCapability {
    attribute: string;
    functions: ABENativeStrobeFunction[];
}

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
    shutter: boolean;
    zoomAttribute: string | null;
    frostAttribute: string | null;
    prismAttribute: string | null;
    strobeAttribute: string | null;
    shutterAttribute: string | null;
    nativeStrobe: ABENativeStrobeCapability | null;
    strobeMode: ABEStrobeMode;
}

export function CreateEmptyCapabilities(): ABECapabilities {
    return {
        dimmer: false, pan: false, tilt: false, color: false, zoom: false,
        focus: false, gobo1: false, gobo2: false, prism: false, frost: false, strobe: false,
        shutter: false,
        zoomAttribute: null, frostAttribute: null, prismAttribute: null,
        strobeAttribute: null, shutterAttribute: null,
        nativeStrobe: null,
        strobeMode: "NONE",
    };
}

export function MergeCapabilities(target: ABECapabilities, source: ABECapabilities): ABECapabilities {
    const strobeMode: ABEStrobeMode =
        target.strobeMode !== "NONE" ? target.strobeMode : source.strobeMode;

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
        shutter: target.shutter || source.shutter,
        zoomAttribute: target.zoomAttribute !== null ? target.zoomAttribute : source.zoomAttribute,
        frostAttribute: target.frostAttribute !== null ? target.frostAttribute : source.frostAttribute,
        prismAttribute: target.prismAttribute !== null ? target.prismAttribute : source.prismAttribute,
        strobeAttribute: target.strobeAttribute !== null ? target.strobeAttribute : source.strobeAttribute,
        shutterAttribute: target.shutterAttribute !== null ? target.shutterAttribute : source.shutterAttribute,
        nativeStrobe: target.nativeStrobe !== null ? target.nativeStrobe : source.nativeStrobe,
        strobeMode,
    };
}

export interface ABEGroupingFixture {
    number: number;
    name: string;
    zone: ABEZone;
}

export interface ABESubFixture {
    cell: number;
    parentNumber: number;
    address: string;
    depth: number;
    isLeaf: boolean;
}

export interface ABEFixturePosition {
    x: number | null;
    y: number | null;
    z: number | null;
    rotX: number | null;
    rotY: number | null;
    rotZ: number | null;
    available: boolean;
}

export interface ABEFixtureDomainProfile {
    key: string;
    masterAddress: string;
    leafAddresses: string[];
    leafCount: number;
}

export interface ABEFixtureProfile {
    multiInstance: boolean;
    hierarchical: boolean;
    leafCount: number;
    maxDepth: number;
    domainKeys: string[];
    domains: ABEFixtureDomainProfile[];
    leafAddresses: string[];
}

export interface ABEFixtureCapabilityResolver {
    get(role: ABESemanticCapabilityRole, preferredKinds?: ABECapabilitySourceKind[]): ABEDiscoveredAttribute | null;
    getAll(role: ABESemanticCapabilityRole, preferredKinds?: ABECapabilitySourceKind[]): ABEDiscoveredAttribute[];
}

export interface ABEFixture {
    number: number;
    name: string;
    zone: ABEZone;
    parentNumber: number;
    subfixtures: ABESubFixture[];
    subfixtureCount: number;
    capabilities: ABECapabilities;
    channelCount: number;
    attributes: ABEDiscoveredAttribute[];
    profile: ABEFixtureProfile;
    position: ABEFixturePosition;
}
