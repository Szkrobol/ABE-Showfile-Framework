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

export type ABEColorAppearanceReferenceMode = "AUTO" | "FIXTURE" | "MANUAL";

export interface ABEColorAppearanceReference {
    mode: ABEColorAppearanceReferenceMode;
    fixtureNo: number | null;
}

export const COLOR_APPEARANCE_REFERENCE_GLOBAL_VAR = "ABE_ColorAppearanceReference";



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

function ReadRGBFromFixture(fixtureIndex: number): ABEColorRGB {
    const result: ABEColorRGB = { r: null, g: null, b: null };
    const attributes = [
        { key: "r", name: "ColorRGB_R" },
        { key: "g", name: "ColorRGB_G" },
        { key: "b", name: "ColorRGB_B" },
    ];

    for (let i = 0; i < attributes.length; i++) {
        const item = attributes[i];
        const uiIndex = GetAttributeUIIndex(fixtureIndex, item.name);
        if (uiIndex === null) continue;

        try {
            const phaser = GetProgPhaser(uiIndex, false);
            if (phaser !== null && phaser !== undefined &&
                phaser[0] !== null && phaser[0] !== undefined) {
                result[item.key as "r" | "g" | "b"] = phaser[0].absolute;
            }
        } catch (err) {}
    }

    return result;
}

function ReadColorPresetFromFixture(
    fixtureNo: number,
    presetNumber: number,
): ABEColorRGB {
    Cmd("ClearAll");
    Cmd("Fixture " + String(fixtureNo));
    Cmd("At Preset 4." + String(presetNumber));

    const color = ReadRGBFromFixture(fixtureNo);

    Cmd("ClearAll");
    return color;
}

function GetColorAppearanceReference(): ABEColorAppearanceReference {
    /*
     * Setup GUI persistence will use this GlobalVar.
     * Expected format:
     *   ABE_ColorAppearanceReference = "AUTO"
     *   ABE_ColorAppearanceReference = "FIXTURE:1001"
     *   ABE_ColorAppearanceReference = "MANUAL"
     *
     * If the variable is unavailable/invalid, AUTO is the safe default.
     */
    try {
        const value = GetVar(GlobalVars(), COLOR_APPEARANCE_REFERENCE_GLOBAL_VAR);
        if (value === null || value === undefined || value === "") {
            return { mode: "AUTO", fixtureNo: null };
        }

        if (value === "AUTO") return { mode: "AUTO", fixtureNo: null };
        if (value === "MANUAL") return { mode: "MANUAL", fixtureNo: null };

        const prefix = "FIXTURE:";
        if (value.indexOf(prefix) === 0) {
            const fixtureNo = tonumber(value.substring(prefix.length));
            if (fixtureNo !== null && fixtureNo !== undefined) {
                return { mode: "FIXTURE", fixtureNo };
            }
        }
    } catch (err) {}

    return { mode: "AUTO", fixtureNo: null };
}

export function SetColorAppearanceReference(reference: ABEColorAppearanceReference): boolean {
    let value = "AUTO";

    if (reference.mode === "MANUAL") {
        value = "MANUAL";
    } else if (reference.mode === "FIXTURE" && reference.fixtureNo !== null) {
        value = "FIXTURE:" + String(reference.fixtureNo);
    }

    return SetVar(
        GlobalVars(),
        COLOR_APPEARANCE_REFERENCE_GLOBAL_VAR,
        value,
    );
}

export function GetStoredColorAppearanceReference(): ABEColorAppearanceReference {
    return GetColorAppearanceReference();
}

function FindFixtureByNumber(fixtures: ABEFixture[], fixtureNo: number): ABEFixture | null {
    for (let i = 0; i < fixtures.length; i++) {
        if (fixtures[i].number === fixtureNo) return fixtures[i];
    }
    return null;
}

function ReadReferenceRGB(
    fixtures: ABEFixture[],
    definition: ABEColorDefinition,
    reference: ABEColorAppearanceReference,
): ABEColorRGB {
    if (reference.mode === "MANUAL") {
        return { r: null, g: null, b: null };
    }

    if (reference.mode === "FIXTURE" && reference.fixtureNo !== null) {
        const fixture = FindFixtureByNumber(fixtures, reference.fixtureNo);
        if (fixture !== null) {
            return ReadColorPresetFromFixture(fixture.fixtureNo, definition.offset);
        }

        Echo("[ABE] COLOR APPEARANCE -> reference fixture " +
            String(reference.fixtureNo) + " not found in discovery");
        return { r: null, g: null, b: null };
    }

    /*
     * AUTO: first discovered fixture with a complete RGB result.
     * Later this will be extended to CMY -> Color Wheel -> Gel fallback.
     */
    for (let i = 0; i < fixtures.length; i++) {
        const fixture = fixtures[i];
        if (!fixture.capabilities.color) continue;

        const rgb = ReadColorPresetFromFixture(fixture.fixtureNo, definition.offset);
        if (rgb.r !== null && rgb.g !== null && rgb.b !== null) {
            Echo("[ABE] COLOR APPEARANCE AUTO -> fixture " + String(fixture.fixtureNo));
            return rgb;
        }
    }

    return { r: null, g: null, b: null };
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

    for (let z = 0; z < zoneFixtures.length; z++) {
        const fixture = zoneFixtures[z];
        Echo("[ABE] COLOR MERGE -> " + fixture.zone.key + " " + fixture.name);
        StoreColorMacro(fixture);
        Cmd("Go Macro " + String(fixture.zone.start + 50));
    }

    const reference = GetColorAppearanceReference();
    Echo("[ABE] COLOR APPEARANCE REFERENCE -> " + reference.mode +
        (reference.fixtureNo !== null ? " " + String(reference.fixtureNo) : ""));

    const presets: ABEColorResult[] = [];

    for (let i = 0; i < definitions.length; i++) {
        const definition = definitions[i];
        if (!definition.enabled) continue;

        let rgb: ABEColorRGB = { r: null, g: null, b: null };

        if (readBack && reference.mode !== "MANUAL") {
            rgb = ReadReferenceRGB(fixtures, definition, reference);
        }

        presets.push({
            definition,
            presetNumber: definition.offset,
            rgb,
        });

        if (rgb.r !== null && rgb.g !== null && rgb.b !== null) {
            Echo("[ABE] COLOR RGB -> " + definition.name + " = R:" +
                String(rgb.r) + " G:" + String(rgb.g) + " B:" + String(rgb.b));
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
