import { ABEFixture } from "../Fixtures/Types";
import { ABEPresetCaptureStep } from "./Types";
import { GetZonePresetNumber, PRESET_BEAM_EFFECT_START } from "./Numbers";

export function BuildBeamCapturePlan(fixture: ABEFixture): ABEPresetCaptureStep[] {
    const start = GetZonePresetNumber(fixture.zone, PRESET_BEAM_EFFECT_START);
    const command =
        "AutoCreate Fixture " + String(fixture.number) +
        " At Preset 5." + String(start) +
        " If FeatureGroup \"Beam\" /ChannelSet /Overwrite";

    return [{
        key: "BEAM_AUTOCREATE",
        name: "BEAM ChannelSets - " + fixture.name,
        selectionCommand: "ClearAll",
        valueCommand: command,
        storeCommand: "ClearAll",
        clearCommand: "ClearAll",
    }];
}

export function ReportBeamCapturePlan(fixture: ABEFixture): void {
    const start = GetZonePresetNumber(fixture.zone, PRESET_BEAM_EFFECT_START);
    const command =
        "AutoCreate Fixture " + String(fixture.number) +
        " At Preset 5." + String(start) +
        " If FeatureGroup \"Beam\" /ChannelSet /Overwrite";

    Echo("[ABE] =======================================");
    Echo("[ABE] BEAM AUTOCREATE / CHANNELSETS");
    Echo("[ABE] FIXTURE=" + String(fixture.number) + " " + fixture.name);
    Echo("[ABE] DESTINATION=Preset 5." + String(start));
    Echo("[ABE] COMMAND=" + command);
    Echo("[ABE] =======================================");
}
