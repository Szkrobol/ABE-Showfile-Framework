import { ReadFamilyVar } from "../Core/FamilyState";
import { ABEZone } from "../Core/Zones";
import { ABEFixture } from "../Fixtures/Types";
import {
    GetColorPickerMacroNumber,
    GetColorPickerZones,
    GetColorSequenceNumber,
} from "./ColorPicker";
import { GetColorDefinitions } from "./Definitions";
import {
    ABELayoutElement,
    ABELayoutSpec,
    BuildLayoutCommands,
    ExecuteLayoutBuild,
    ExecuteLayoutSync,
    GetLayoutElementCount,
    LayoutLabel,
    LayoutTile,
    ReadLayoutElements,
} from "./LayoutEngine";
import { AnyFamilyEnabled, FilterZonesByFamily } from "./LayoutFamilies";
import { ABECurrentLayoutElement, DiffLayout } from "./LayoutSync";
import { COLOR_PICKER_LAYOUT_NAME, COLOR_PICKER_LAYOUT_NUMBER } from "./Numbers";

/*
 * The colour layout (10), built like the old TSZ Color Picker grid: a label column and one 50x50 button per colour in every row.
 *   row 0         ALL zones   -> macros 50 + colour (Go Sequence of every zone)
 *   rows 1..n     one per zone -> sequences zone.start + 400 + colour (the button shows on/off by the sequence's appearance)
 *   last row      FX COLOR    -> macros 70 + colour (global FX colour, swaps its own appearance)
 * Buttons are the objects themselves (Action Go+), no bars/names/borders, so the appearance is all that shows. The generic
 * part (geometry, commands, reading, build / sync) lives in Presets/LayoutEngine.ts.
 */

export { LAYOUT_TILE, LAYOUT_LABEL_WIDTH } from "./LayoutEngine";
export type { ABELayoutElement, ABELayoutElementKind } from "./LayoutEngine";

function EnabledColours(): number[] {
    const definitions = GetColorDefinitions();
    const colours: number[] = [];
    for (let d = 0; d < definitions.length; d++) {
        if (definitions[d].enabled) colours.push(definitions[d].offset);
    }
    return colours;
}

/* Zones shown in the colour layout (matrix column COL) and whether the FX COLOR row is shown (COL FX on for at least one zone). */
export function GetColorLayoutSelection(all: ABEZone[]): { zones: ABEZone[]; showFx: boolean } {
    return {
        zones: FilterZonesByFamily(all, "COL", ReadFamilyVar),
        showFx: AnyFamilyEnabled(all, "COLFX", ReadFamilyVar),
    };
}

/* Tiles ABE generates for zones / the FX row that the matrix switched off: they are removed from the layout wherever they sit. */
export function BuildColorLayoutRetired(all: ABEZone[], selection: { zones: ABEZone[]; showFx: boolean }): ABELayoutElement[] {
    const result: ABELayoutElement[] = [];
    const colours = EnabledColours();
    for (const zone of all) {
        if (selection.zones.indexOf(zone) >= 0) continue;
        for (const colour of colours) result.push(LayoutTile("SEQUENCE", GetColorSequenceNumber(zone, colour), 0, 0));
    }
    if (!selection.showFx) {
        for (const colour of colours) result.push(LayoutTile("MACRO", GetColorPickerMacroNumber(null, "FX", colour), 0, 0));
    }
    return result;
}

export function BuildColorLayoutPlan(zones: ABEZone[], showFx: boolean = true): ABELayoutElement[] {
    const result: ABELayoutElement[] = [];
    const colours = EnabledColours();
    if (colours.length === 0 || zones.length === 0) return result;

    let row = 0;
    result.push(LayoutLabel("ALL", row));
    for (let c = 0; c < colours.length; c++) result.push(LayoutTile("MACRO", GetColorPickerMacroNumber(null, "COLOR", colours[c]), c, row));
    row++;

    for (let z = 0; z < zones.length; z++) {
        result.push(LayoutLabel(zones[z].name, row));
        for (let c = 0; c < colours.length; c++) result.push(LayoutTile("SEQUENCE", GetColorSequenceNumber(zones[z], colours[c]), c, row));
        row++;
    }

    /* one empty row between the selected colours and the FX colour */
    if (showFx) {
        row++;
        result.push(LayoutLabel("FX COLOR", row));
        for (let c = 0; c < colours.length; c++) result.push(LayoutTile("MACRO", GetColorPickerMacroNumber(null, "FX", colours[c]), c, row));
    }

    return result;
}

export function BuildColorLayoutCommands(plan: ABELayoutElement[], firstIndex: number = 1): string[] {
    return BuildLayoutCommands(plan, COLOR_PICKER_LAYOUT_NUMBER, firstIndex);
}

export function GetColorLayoutElementCount(): number | null {
    return GetLayoutElementCount(COLOR_PICKER_LAYOUT_NUMBER);
}

export function ReadColorLayoutElements(): ABECurrentLayoutElement[] | null {
    return ReadLayoutElements(COLOR_PICKER_LAYOUT_NUMBER);
}

/* The plan (zones / FX row chosen in the matrix) compared with what the layout holds; shared by sync and the section's plan. */
export function ComputeColorLayoutDiff(fixtures: ABEFixture[], current: ABECurrentLayoutElement[]) {
    const all = GetColorPickerZones(fixtures);
    const selection = GetColorLayoutSelection(all);
    return DiffLayout(BuildColorLayoutPlan(selection.zones, selection.showFx), current, BuildColorLayoutRetired(all, selection));
}

/* The planned elements for the current matrix settings. */
export function BuildCurrentColorLayoutPlan(fixtures: ABEFixture[]): ABELayoutElement[] {
    const selection = GetColorLayoutSelection(GetColorPickerZones(fixtures));
    return BuildColorLayoutPlan(selection.zones, selection.showFx);
}

const COLOR_LAYOUT_SPEC: ABELayoutSpec = {
    number: COLOR_PICKER_LAYOUT_NUMBER,
    name: COLOR_PICKER_LAYOUT_NAME,
    tag: "COLOR LAYOUT",
    plan: (fixtures: any[]) => BuildCurrentColorLayoutPlan(fixtures),
    diff: (fixtures: any[], current: ABECurrentLayoutElement[]) => ComputeColorLayoutDiff(fixtures, current),
};

export function ExecuteColorLayoutSync(fixtures: ABEFixture[]): { executed: number; failed: number; notes: string[] } {
    return ExecuteLayoutSync(COLOR_LAYOUT_SPEC, fixtures);
}

export function ExecuteColorLayoutBuild(
    fixtures: ABEFixture[],
    rebuild: boolean,
): { executed: number; failed: number; notes: string[] } {
    return ExecuteLayoutBuild(COLOR_LAYOUT_SPEC, fixtures, rebuild);
}
