import { ABEFixture } from "../Fixtures/Types";
import { GetZoneGroupNumber, GROUP_ROLE_ALL } from "../Groups/Numbers";
import { ABEColorDefinition, GetColorDefinitions } from "./Definitions";
import {
    APPEARANCE_COLOR_WHITE,
    APPEARANCE_COLOR_SCARLET,
    APPEARANCE_COLOR_RED,
    APPEARANCE_COLOR_SURPRISE_PEACH,
    APPEARANCE_COLOR_ORANGE,
    APPEARANCE_COLOR_LIGHT_AMBER,
    APPEARANCE_COLOR_YELLOW,
    APPEARANCE_COLOR_LIME_GREEN,
    APPEARANCE_COLOR_GREEN,
    APPEARANCE_COLOR_SOFT_GREEN,
    APPEARANCE_COLOR_SUMMER_BLUE,
    APPEARANCE_COLOR_BLUE,
    APPEARANCE_COLOR_PALE_VIOLET,
    APPEARANCE_COLOR_VIOLET,
    APPEARANCE_COLOR_ROSE_PINK,
    APPEARANCE_COLOR_PINK,
    APPEARANCE_COLOR_ZIRCON_WARM_AMBER_2,
    APPEARANCE_COLOR_ZIRCON_COOL_BLUE_6,
} from "./Numbers";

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

export interface ABEColorBuildResult {
    presets: ABEColorResult[];
}

function Quote(value: string): string {
    return value.replace(/"/g, '\"');
}

function GetAppearanceNumber(definition: ABEColorDefinition): number {
    switch (definition.key) {
        case "WHITE": return APPEARANCE_COLOR_WHITE;
        case "SCARLET": return APPEARANCE_COLOR_SCARLET;
        case "RED": return APPEARANCE_COLOR_RED;
        case "SURPRISE_PEACH": return APPEARANCE_COLOR_SURPRISE_PEACH;
        case "ORANGE": return APPEARANCE_COLOR_ORANGE;
        case "LIGHT_AMBER": return APPEARANCE_COLOR_LIGHT_AMBER;
        case "YELLOW": return APPEARANCE_COLOR_YELLOW;
        case "LIME_GREEN": return APPEARANCE_COLOR_LIME_GREEN;
        case "GREEN": return APPEARANCE_COLOR_GREEN;
        case "SOFT_GREEN": return APPEARANCE_COLOR_SOFT_GREEN;
        case "SUMMER_BLUE": return APPEARANCE_COLOR_SUMMER_BLUE;
        case "BLUE": return APPEARANCE_COLOR_BLUE;
        case "PALE_VIOLET": return APPEARANCE_COLOR_PALE_VIOLET;
        case "VIOLET": return APPEARANCE_COLOR_VIOLET;
        case "ROSE_PINK": return APPEARANCE_COLOR_ROSE_PINK;
        case "PINK": return APPEARANCE_COLOR_PINK;
        case "ZIRCON_WARM_AMBER_2": return APPEARANCE_COLOR_ZIRCON_WARM_AMBER_2;
        case "ZIRCON_COOL_BLUE_6": return APPEARANCE_COLOR_ZIRCON_COOL_BLUE_6;
    }
    return 1;
}

function BuildMacroLine(groupNumber: number, definition: ABEColorDefinition): string {
    return [
        "Group " + String(groupNumber),
        'At Gel "' + Quote(definition.swatch) + '"."' + Quote(definition.gel) + '"',
        'Store Preset 4.' + String(definition.offset) +
            ' "' + Quote(definition.name) + '" /Merge /NoConfirmation',
    ].join(";");
}

/*
 * Build one Zone contribution to the global Color preset set.
 *
 * Every Zone writes into the SAME Preset 4.x objects using /Merge.
 * There are deliberately no zone-local Color preset numbers.
 */
export function BuildColorMacro(
    fixture: ABEFixture,
): { macroNumber: number; groupNumber: number; lines: string[]; presets: number[] } {
    const groupNumber = GetZoneGroupNumber(fixture.zone, GROUP_ROLE_ALL);
    const definitions = GetColorDefinitions();
    const lines: string[] = ["ClearAll"];
    const presets: number[] = [];

    for (let i = 0; i < definitions.length; i++) {
        const definition = definitions[i];
        if (!definition.enabled) continue;

        presets.push(definition.offset);
        lines.push(BuildMacroLine(groupNumber, definition));
    }

    lines.push("ClearAll");

    return {
        macroNumber: fixture.zone.start + 50,
        groupNumber,
        lines,
        presets,
    };
}

export function StoreColorMacro(fixture: ABEFixture): number {
    const plan = BuildColorMacro(fixture);

    Cmd("Delete Macro " + String(plan.macroNumber) + " /nc");
    Cmd("Store Macro " + String(plan.macroNumber) + " /Overwrite");
    Cmd("Delete Macro " + String(plan.macroNumber) + ".1 Thru");
    Cmd("Store Macro " + String(plan.macroNumber) + ".1 Thru " + String(plan.lines.length) + " /Overwrite");
    Cmd("Label Macro " + String(plan.macroNumber) + ' "ABE ' + Quote(fixture.zone.name) + ' COLOR MERGE"');

    for (let i = 0; i < plan.lines.length; i++) {
        Cmd("Set Macro " + String(plan.macroNumber) + "." + String(i + 1) + " 'command' '" + plan.lines[i] + "'");
    }

    return plan.macroNumber;
}

function GetAttributeUIIndex(fixtureIndex: number, attributeName: string): number | null {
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
    if (selected === null || selected === undefined) return { r: null, g: null, b: null };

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
                    result[item.key as "r" | "g" | "b"] = phaser[0].absolute;
                }
            } catch (err) {}
        }

        if (result.r !== null && result.g !== null && result.b !== null) return result;

        try {
            selected = SelectionNext(selected);
        } catch (err) {
            selected = null;
        }
    }

    return { r: null, g: null, b: null };
}

function ReadColorPreset(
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

function RGB255(value: number | null): number {
    if (value === null || value === undefined) return 128;
    return value / 100 * 255;
}

function BuildColorAppearance(definition: ABEColorDefinition, rgb: ABEColorRGB): void {
    const appearanceNumber = GetAppearanceNumber(definition);

    Cmd("Store Appearance " + String(appearanceNumber) + " /Overwrite");
    Cmd("Label Appearance " + String(appearanceNumber) + ' "ABE ' + Quote(definition.name) + '"');
    Cmd("Set Appearance " + String(appearanceNumber) + " 'ImageMode' 'Bar'");
    Cmd("Set Appearance " + String(appearanceNumber) + " 'ImageR' '" + String(RGB255(rgb.r)) + "'");
    Cmd("Set Appearance " + String(appearanceNumber) + " 'ImageG' '" + String(RGB255(rgb.g)) + "'");
    Cmd("Set Appearance " + String(appearanceNumber) + " 'ImageB' '" + String(RGB255(rgb.b)) + "'");
    Cmd("Set Appearance " + String(appearanceNumber) + " 'ImageAlpha' '255'");
}

/*
 * Executes one Zone contribution at a time.
 *
 * This is intentionally still Zone-iterative because every fixture type can
 * resolve Gel differently. The resulting Preset objects are GLOBAL because
 * every Store uses the same Preset 4.x number with /Merge.
 *
 * Appearance reference selection will be added separately. For now readback
 * uses the first fixture of each Zone only as a temporary test mechanism.
 */
export function ExecuteColorPresetBuild(fixtures: ABEFixture[], readBack: boolean = true): ABEColorBuildResult {
    const zoneFixtures: ABEFixture[] = [];
    const seenZones: { [key: string]: boolean } = {};

    for (let i = 0; i < fixtures.length; i++) {
        const fixture = fixtures[i];
        if (!fixture.capabilities.color) continue;
        if (seenZones[fixture.zone.key]) continue;
        seenZones[fixture.zone.key] = true;
        zoneFixtures.push(fixture);
    }

    const definitions = GetColorDefinitions();
    const rgbByKey: { [key: string]: ABEColorRGB } = {};

    for (let z = 0; z < zoneFixtures.length; z++) {
        const fixture = zoneFixtures[z];
        Echo("[ABE] COLOR MERGE -> " + fixture.zone.key + " " + fixture.name);

        StoreColorMacro(fixture);
        Cmd("Go Macro " + String(fixture.zone.start + 50));

        /*
         * Readback is deliberately NOT part of the merge decision.
         * It will later use the configured global Appearance Reference fixture.
         */
        if (readBack) {
            for (let i = 0; i < definitions.length; i++) {
                const definition = definitions[i];
                if (!definition.enabled) continue;
                const rgb = ReadColorPreset(fixture, definition.offset);
                if (rgb.r !== null && rgb.g !== null && rgb.b !== null && rgbByKey[definition.key] === undefined) {
                    rgbByKey[definition.key] = rgb;
                }
            }
        }
    }

    const presets: ABEColorResult[] = [];
    for (let i = 0; i < definitions.length; i++) {
        const definition = definitions[i];
        if (!definition.enabled) continue;
        presets.push({
            definition,
            presetNumber: definition.offset,
            rgb: rgbByKey[definition.key] || { r: null, g: null, b: null },
        });
        const rgb = rgbByKey[definition.key];
        if (rgb !== undefined) {
            Echo("[ABE] COLOR RGB -> " + definition.name + " = R:" + String(rgb.r) + " G:" + String(rgb.g) + " B:" + String(rgb.b));
            BuildColorAppearance(definition, rgb);
        } else {
            Echo("[ABE] COLOR RGB -> " + definition.name + " = unavailable");
        }
    }

    Cmd("ClearAll");
    return { presets };
}

export function ReportColorPlan(fixtures: ABEFixture[]): void {
    const zones: { [key: string]: boolean } = {};
    const definitions = GetColorDefinitions();

    Echo("[ABE] =======================================");
    Echo("[ABE] GLOBAL COLOR PRESET PLAN");
    Echo("[ABE] =======================================");

    for (let i = 0; i < fixtures.length; i++) {
        const fixture = fixtures[i];
        if (!fixture.capabilities.color || zones[fixture.zone.key]) continue;
        zones[fixture.zone.key] = true;
        Echo("[ABE] " + fixture.zone.key + " -> GROUP " +
            String(GetZoneGroupNumber(fixture.zone, GROUP_ROLE_ALL)) +
            " MERGES INTO GLOBAL PRESETS 4.1..4." + String(definitions.length));
    }

    for (let i = 0; i < definitions.length; i++) {
        const d = definitions[i];
        Echo("[ABE]   Preset 4." + String(d.offset) + " " + d.name +
            " <- Gel " + d.swatch + "." + d.gel);
    }

    Echo("[ABE] =======================================");
}
