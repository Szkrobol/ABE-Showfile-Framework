import { FindChildByName } from "../Core/PoolRead";
import { ABEZone } from "../Core/Zones";
import { ABEFixture } from "../Fixtures/Types";
import {
    GetColorPickerMacroNumber,
    GetColorPickerZones,
    GetColorSequenceNumber,
    RunAll,
} from "./ColorPicker";
import { GetColorDefinitions } from "./Definitions";
import { COLOR_PICKER_LAYOUT_NAME, COLOR_PICKER_LAYOUT_NUMBER } from "./Numbers";

/*
 * The colour layout, built like the old TSZ Color Picker grid: a label column and one 50x50 button per colour in every row.
 *   row 0         ALL zones   -> macros 50 + colour (Go Sequence of every zone)
 *   rows 1..n     one per zone -> sequences zone.start + 400 + colour (the button shows on/off by the sequence's appearance)
 *   last row      FX COLOR    -> macros 70 + colour (global FX colour, swaps its own appearance)
 * Buttons are the objects themselves (Action Go+), no bars/names/borders, so the appearance is all that shows. Rows go down
 * (posy decreases by 50 per row), like the old layouts. The layout is only generated into an EMPTY layout; a built one is
 * the operator's to arrange and is rebuilt only on request (section parameter "rebuild").
 */

export const LAYOUT_TILE = 50;
export const LAYOUT_LABEL_WIDTH = 150;

export type ABELayoutElementKind = "SEQUENCE" | "MACRO" | "LABEL";

export interface ABELayoutElement {
    kind: ABELayoutElementKind;
    /* sequence or macro number (0 for a label) */
    number: number;
    text: string;
    x: number;
    y: number;
    w: number;
    h: number;
}

function Label(text: string, row: number): ABELayoutElement {
    return { kind: "LABEL", number: 0, text, x: 0, y: -row * LAYOUT_TILE, w: LAYOUT_LABEL_WIDTH, h: LAYOUT_TILE };
}

function Tile(kind: ABELayoutElementKind, number: number, colourIndex: number, row: number): ABELayoutElement {
    return {
        kind, number, text: "",
        x: LAYOUT_LABEL_WIDTH + colourIndex * LAYOUT_TILE, y: -row * LAYOUT_TILE, w: LAYOUT_TILE, h: LAYOUT_TILE,
    };
}

export function BuildColorLayoutPlan(zones: ABEZone[]): ABELayoutElement[] {
    const result: ABELayoutElement[] = [];
    const definitions = GetColorDefinitions();
    const colours: number[] = [];
    for (let d = 0; d < definitions.length; d++) {
        if (definitions[d].enabled) colours.push(definitions[d].offset);
    }
    if (colours.length === 0 || zones.length === 0) return result;

    let row = 0;
    result.push(Label("ALL", row));
    for (let c = 0; c < colours.length; c++) result.push(Tile("MACRO", GetColorPickerMacroNumber(null, "COLOR", colours[c]), c, row));
    row++;

    for (let z = 0; z < zones.length; z++) {
        result.push(Label(zones[z].name, row));
        for (let c = 0; c < colours.length; c++) result.push(Tile("SEQUENCE", GetColorSequenceNumber(zones[z], colours[c]), c, row));
        row++;
    }

    /* one empty row between the selected colours and the FX colour */
    row++;
    result.push(Label("FX COLOR", row));
    for (let c = 0; c < colours.length; c++) result.push(Tile("MACRO", GetColorPickerMacroNumber(null, "FX", colours[c]), c, row));

    return result;
}

function Quote(value: string): string {
    let result = "";
    for (let i = 0; i < value.length; i++) {
        const char = value.charAt(i);
        if (char === "'") result += "''";
        else result += char;
    }
    return result;
}

/*
 * Commands that add the elements to an existing layout; element k is the k-th added (Assign appends), so `firstIndex` is
 * the number the first of them gets (1 for an empty layout, the current element count + 1 when appending).
 */
export function BuildColorLayoutCommands(plan: ABELayoutElement[], firstIndex: number = 1): string[] {
    const layout = String(COLOR_PICKER_LAYOUT_NUMBER);
    const commands: string[] = [];

    for (let i = 0; i < plan.length; i++) {
        const element = plan[i];
        const target = "Layout " + layout + "." + String(i + firstIndex);

        if (element.kind === "LABEL") commands.push("Store " + target);
        else commands.push("Assign " + (element.kind === "SEQUENCE" ? "Sequence " : "Macro ") + String(element.number) + " At Layout " + layout);

        commands.push("Set " + target + " posx " + String(element.x));
        commands.push("Set " + target + " posy " + String(element.y));
        commands.push("Set " + target + " positionw " + String(element.w));
        commands.push("Set " + target + " positionh " + String(element.h));
        commands.push("Set " + target + " visibilityborder Hidden");
        commands.push("Set " + target + " visibilityicon Hidden");
        commands.push("Set " + target + " visibilityobjectname Hidden");

        /* A blank (label) element has no object: MA3 2.5.1.1 answers "Illegal property" to the bar and Action settings. */
        if (element.kind === "LABEL") {
            commands.push("Set " + target + " bordersize 0");
            commands.push("Set " + target + " 'CustomTextText' '" + Quote(element.text) + "'");
            commands.push("Set " + target + " 'CustomTextSize' '20'");
        }
        else {
            commands.push("Set " + target + " visibilitybar Hidden");
            commands.push("Set " + target + " visibilityindicatorbar Hidden");
            commands.push("Set " + target + " 'Action' 'Go+'");
        }
    }

    return commands;
}

/* Number of elements of the layout (null when the layout does not exist or the count cannot be read). */
export function GetColorLayoutElementCount(): number | null {
    const pool: any = FindChildByName(DataPool(), "Layouts");
    if (pool === null || pool === undefined) return null;
    const layout: any = pool[COLOR_PICKER_LAYOUT_NUMBER];
    if (layout === null || layout === undefined) return null;
    try {
        const count = Number(layout.Count(layout));
        return count === count ? count : null;
    } catch (err) {
        return null;
    }
}

/*
 * Puts the planned MACRO buttons (all zones, FX colour) back at their planned places and leaves everything else of the
 * layout alone. For a layout that lost its macro buttons (MA3 removes a layout button when the macro under it is deleted).
 */
export function ExecuteColorLayoutRepair(fixtures: ABEFixture[]): { executed: number; failed: number; notes: string[] } {
    const notes: string[] = [];
    const count = GetColorLayoutElementCount();
    if (count === null) {
        notes.push("Layout " + String(COLOR_PICKER_LAYOUT_NUMBER) + " nie istnieje: nie ma czego naprawiać");
        return { executed: 0, failed: 1, notes };
    }

    const macros: ABELayoutElement[] = [];
    const plan = BuildColorLayoutPlan(GetColorPickerZones(fixtures));
    for (let i = 0; i < plan.length; i++) {
        if (plan[i].kind === "MACRO") macros.push(plan[i]);
    }

    Cmd("ClearAll");
    Echo("[ABE] COLOR LAYOUT REPAIR -> " + String(macros.length) + " macro buttons appended after " + String(count) + " elements");
    if (!RunAll(BuildColorLayoutCommands(macros, count + 1), "layout " + String(COLOR_PICKER_LAYOUT_NUMBER), notes)) {
        return { executed: 0, failed: 1, notes };
    }
    return { executed: macros.length, failed: 0, notes };
}

/* A fresh layout holds at most one blank element; more means the operator (or an earlier build) filled it. */
const BLANK_LAYOUT_ELEMENTS = 1;

export function ExecuteColorLayoutBuild(
    fixtures: ABEFixture[],
    rebuild: boolean,
): { executed: number; failed: number; notes: string[] } {
    const notes: string[] = [];
    const plan = BuildColorLayoutPlan(GetColorPickerZones(fixtures));
    const count = GetColorLayoutElementCount();

    if (count !== null && count > BLANK_LAYOUT_ELEMENTS && !rebuild) {
        notes.push("Layout " + String(COLOR_PICKER_LAYOUT_NUMBER) + " ma już " + String(count) +
            " elementów: nie nadpisuję (włącz parametr 'rebuild', aby zbudować od nowa)");
        return { executed: 0, failed: 0, notes };
    }

    const layout = String(COLOR_PICKER_LAYOUT_NUMBER);
    Cmd("ClearAll");
    if (count === null) Cmd("Store Layout " + layout);
    else Cmd("Delete Layout " + layout + ".1 Thru /NoConfirm");
    Cmd("Label Layout " + layout + " \"" + COLOR_PICKER_LAYOUT_NAME + "\"");

    Echo("[ABE] COLOR LAYOUT -> " + String(plan.length) + " elements");
    if (!RunAll(BuildColorLayoutCommands(plan), "layout " + layout, notes)) {
        /* Leave it empty, not half built: the next run (without 'rebuild') builds it again. */
        Cmd("Delete Layout " + layout + ".1 Thru /NoConfirm");
        return { executed: 0, failed: 1, notes };
    }
    return { executed: plan.length, failed: 0, notes };
}
