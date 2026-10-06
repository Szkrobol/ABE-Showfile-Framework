import { ABEFixture } from "../Fixtures/Types";
import { ABEColorRGB, ABEColorResult, ABEColorZoneResult } from "./Types";
import { GetZoneGroupNumber, GROUP_ROLE_ALL } from "../Groups/Numbers";

function GetAttributeUIIndex(
    fixtureIndex: number,
    attributeName: string,
): number | null {
    try {
        const attributeIndex = GetAttributeIndex(attributeName);
        if (attributeIndex === null || attributeIndex === undefined) return null;

        const uiIndex = GetUIChannelIndex(fixtureIndex, attributeIndex);
        if (uiIndex === null || uiIndex === undefined) return null;

        return uiIndex;
    } catch (err) {
        return null;
    }
}

function ReadRGBFromSelection(): ABEColorRGB {
    let selected = SelectionFirst();
    if (selected === null || selected === undefined) {
        return { r: null, g: null, b: null };
    }

    /*
     * Do not assume that the first selected subfixture owns the color
     * attributes. Multi-instance fixtures such as ColorStrike can have
     * RGB only on a child/pixel level. Scan the current selection until
     * one subfixture exposes all three RGB channels.
     */
    while (selected !== null && selected !== undefined) {
        const result: ABEColorRGB = { r: null, g: null, b: null };
        const attributes = [
            { key: "r", name: "ColorRGB_R" },
            { key: "g", name: "ColorRGB_G" },
            { key: "b", name: "ColorRGB_B" },
        ];

        for (let i = 0; i < attributes.length; i++) {
            const item = attributes[i];
            const uiIndex = GetAttributeUIIndex(selected, item.name);
            if (uiIndex === null) continue;

            try {
                const phaser = GetProgPhaser(uiIndex, false);
                if (phaser !== null && phaser !== undefined &&
                    phaser[0] !== null && phaser[0] !== undefined) {
                    result[item.key as "r" | "g" | "b"] =
                        Number(phaser[0].absolute);
                }
            } catch (err) {}
        }

        if (result.r !== null && result.g !== null && result.b !== null) {
            return result;
        }

        try {
            selected = SelectionNext(selected);
        } catch (err) {
            selected = null;
        }
    }

    return { r: null, g: null, b: null };
}

/**
 * Mirrors the old TSZ Color Picker's readback:
 * Group -> At Preset 4.X -> read ColorRGB_R/G/B from the programmer.
 *
 * Returned values are MA3 percentages (0..100), not 0..255.
 */
export function ReadColorPreset(
    fixture: ABEFixture,
    presetNumber: number,
): ABEColorRGB {
    Cmd("ClearAll");
    Cmd("Group " + String(GetZoneGroupNumber(fixture.zone, GROUP_ROLE_ALL)));
    Cmd("At Preset 4." + String(presetNumber));

    const color = ReadRGBFromSelection();

    Cmd("ClearAll");
    return color;
}

export function ReadColorZone(
    fixture: ABEFixture,
    zoneResult: ABEColorZoneResult,
): ABEColorZoneResult {
    const results: ABEColorResult[] = [];

    for (let i = 0; i < zoneResult.presets.length; i++) {
        const preset = zoneResult.presets[i];
        const rgb = ReadColorPreset(fixture, preset.presetNumber);
        results.push({
            definition: preset.definition,
            presetNumber: preset.presetNumber,
            rgb,
        });

        Echo(
            "[ABE] COLOR RGB -> " + preset.definition.name +
            " = R:" + String(rgb.r) +
            " G:" + String(rgb.g) +
            " B:" + String(rgb.b),
        );
    }

    return {
        fixtureNumber: zoneResult.fixtureNumber,
        zoneName: zoneResult.zoneName,
        selectionGroup: zoneResult.selectionGroup,
        macroNumber: zoneResult.macroNumber,
        presets: results,
    };
}
