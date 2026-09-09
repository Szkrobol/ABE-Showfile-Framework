import {
    ABEFixture,
} from "../Fixtures/Types";


export type ABEPresetCategory =
    "DIMMER" |
    "POSITION" |
    "COLOR" |
    "GOBO" |
    "BEAM" |
    "CONTROL";


export interface ABEPresetDefinition {
    key: string;
    name: string;
    category: ABEPresetCategory;
    offset: number;
    enabled: boolean;
}


export interface ABEPresetPlan {
    fixture: ABEFixture;
    definitions: ABEPresetDefinition[];
}


export interface ABEPresetBuildResult {
    fixtureNumber: number;
    presetNumbers: number[];
    created: number;
}


export interface ABEDimmerPresetDefinition extends ABEPresetDefinition {
    category: "DIMMER";
    level: number;
}


export interface ABEDimmerCaptureStep {
    key: string;
    name: string;
    level: number;
    selectionCommand: string;
    valueCommand: string;
    storeCommand: string;
    clearCommand: string;
}
