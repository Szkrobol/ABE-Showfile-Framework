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


export interface ABEFixtureValueCommand {
    fixtureNumber: number;
    pan: number;
    tilt: number;
}


export interface ABEPresetCaptureStep {
    key: string;
    name: string;
    selectionCommand: string | string[];
    valueCommand?: string | string[];
    fixtureValues?: ABEFixtureValueCommand[];
    finalSelectionCommand?: string | string[];
    storeCommand: string | string[];
    clearCommand: string | string[];
}


export interface ABEDimmerPresetDefinition extends ABEPresetDefinition {
    category: "DIMMER";
    level: number;
}


export interface ABEDimmerCaptureStep extends ABEPresetCaptureStep {
    level: number;
    valueCommand: string;
}
