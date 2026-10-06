import { ABEFixture } from "../Fixtures/Types";
import { ABEColorZoneResult } from "./Types";
import { GetColorAppearanceNumber } from "./Numbers";

function RGB255(value: number | null): number {
    if (value === null || value === undefined) return 128;
    return value / 100 * 255;
}

/**
 * Create one base Appearance for every generated color.
 *
 * The old plugin later expanded these into six busking states
 * (All/Single/FX Active/Inactive). That layer will be added separately.
 */
export function BuildColorAppearances(
    fixture: ABEFixture,
    result: ABEColorZoneResult,
): void {
    for (let i = 0; i < result.presets.length; i++) {
        const item = result.presets[i];
        const appearanceNumber = GetColorAppearanceNumber(
            fixture.zone,
            item.definition.offset - 200,
        );

        Cmd("Store Appearance " + String(appearanceNumber) + " /Overwrite");
        Cmd(
            "Label Appearance " + String(appearanceNumber) +
            ' "ABE ' + item.definition.name + '"',
        );
        Cmd(
            "Set Appearance " + String(appearanceNumber) +
            " 'ImageMode' 'Bar'",
        );
        Cmd(
            "Set Appearance " + String(appearanceNumber) +
            " 'ImageR' '" + String(RGB255(item.rgb.r)) + "'",
        );
        Cmd(
            "Set Appearance " + String(appearanceNumber) +
            " 'ImageG' '" + String(RGB255(item.rgb.g)) + "'",
        );
        Cmd(
            "Set Appearance " + String(appearanceNumber) +
            " 'ImageB' '" + String(RGB255(item.rgb.b)) + "'",
        );
        Cmd(
            "Set Appearance " + String(appearanceNumber) +
            " 'ImageAlpha' '255'",
        );
    }
}
