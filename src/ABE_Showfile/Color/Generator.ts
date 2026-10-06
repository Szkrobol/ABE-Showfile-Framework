import { ABEFixture } from "../Fixtures/Types";
import { ABEColorDefinition, ABEColorZoneResult } from "./Types";
import { GetColorDefinitions } from "./Definitions";
import { GetColorMacroNumber, GetColorPresetNumber } from "./Numbers";
import { GetZoneGroupNumber, GROUP_ROLE_ALL } from "../Groups/Numbers";

function Quote(value: string): string {
    return value.replace(/"/g, '\"');
}

function BuildMacroLine(
    groupNumber: number,
    definition: ABEColorDefinition,
    presetNumber: number,
): string {
    return [
        "Group " + String(groupNumber),
        'At Gel "' + Quote(definition.swatch) + '"."' + Quote(definition.gel) + '"',
        'Store Preset 4.' + String(presetNumber) +
            ' "' + Quote(definition.name) + '" /Overwrite /NoConfirmation',
    ].join(";");
}

/**
 * Build the same basic workflow as the old TSZ Color Picker:
 *
 * ClearAll
 * Group X
 * At Gel "Book"."Gel"
 * Store Preset 4.X
 *
 * The color itself is deliberately NOT represented as RGB here.
 */
export function BuildColorMacro(
    fixture: ABEFixture,
): { macroNumber: number; groupNumber: number; lines: string[]; presets: number[] } {
    const macroNumber = GetColorMacroNumber(fixture.zone);
    const groupNumber = GetZoneGroupNumber(fixture.zone, GROUP_ROLE_ALL);
    const definitions = GetColorDefinitions();
    const lines: string[] = ["ClearAll"];
    const presets: number[] = [];

    for (let i = 0; i < definitions.length; i++) {
        const definition = definitions[i];
        if (!definition.enabled) continue;

        const presetNumber = GetColorPresetNumber(fixture.zone, definition.offset);
        presets.push(presetNumber);

        lines.push(
            BuildMacroLine(groupNumber, definition, presetNumber),
        );
    }

    lines.push("ClearAll");

    return {
        macroNumber,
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
    Cmd(
        "Store Macro " + String(plan.macroNumber) +
        ".1 Thru " + String(plan.lines.length) + " /Overwrite",
    );
    Cmd(
        "Label Macro " + String(plan.macroNumber) +
        ' "ABE ' + Quote(fixture.zone.name) + ' COLOR PRESETS"',
    );

    for (let i = 0; i < plan.lines.length; i++) {
        Cmd(
            "Set Macro " + String(plan.macroNumber) +
            "." + String(i + 1) +
            " 'command' '" + plan.lines[i] + "'",
        );
    }

    return plan.macroNumber;
}

export function BuildColorZonePlan(fixture: ABEFixture): ABEColorZoneResult {
    const definitions = GetColorDefinitions();
    const macro = BuildColorMacro(fixture);
    const presets = [];

    for (let i = 0; i < definitions.length; i++) {
        const definition = definitions[i];
        if (!definition.enabled) continue;
        presets.push({
            definition,
            presetNumber: GetColorPresetNumber(fixture.zone, definition.offset),
            rgb: { r: null, g: null, b: null },
        });
    }

    return {
        fixtureNumber: fixture.number,
        zoneName: fixture.zone.name,
        selectionGroup: macro.groupNumber,
        macroNumber: macro.macroNumber,
        presets,
    };
}
