import {
    ABEFixture,
} from "../Fixtures/Types";


export type ABEPresetCategory =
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
