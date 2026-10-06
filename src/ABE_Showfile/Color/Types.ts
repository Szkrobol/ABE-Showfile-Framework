import { ABEFixture } from "../Fixtures/Types";

export interface ABEColorDefinition {
    key: string;
    name: string;
    swatch: string;
    gel: string;
    offset: number;
    enabled: boolean;
}

export interface ABEColorRGB {
    r: number | null;
    g: number | null;
    b: number | null;
}

export interface ABEColorResult {
    definition: ABEColorDefinition;
    presetNumber: number;
    rgb: ABEColorRGB;
}

export interface ABEColorZoneResult {
    fixtureNumber: number;
    zoneName: string;
    selectionGroup: number;
    macroNumber: number;
    presets: ABEColorResult[];
}

export interface ABEColorBuildResult {
    zones: ABEColorZoneResult[];
}
