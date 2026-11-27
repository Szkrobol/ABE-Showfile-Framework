import { FindChildByName } from "../Core/PoolRead";
import { RunAll } from "./ColorPicker";
import { ABECurrentLayoutElement, ABESyncKind, DiffLayout, IsLayoutInSync } from "./LayoutSync";

/*
 * Generic layout engine shared by every ABE layout (10 COLOR PICKER, 11 DIM FX, 12 COL FX, ...): element geometry (a label
 * column and 50x50 buttons on a 50 px grid, rows going down), command generation, reading a layout back, and build / sync
 * (T20). A layout is only generated into an EMPTY layout; a built one is the operator's to arrange and is only synchronised
 * with the plan (add missing, move on-grid, remove stale) or rebuilt on request (section parameter "rebuild").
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
    /* show the object's own name on the button (FX layouts, which have no icons); colour buttons rely on their appearance */
    showName?: boolean;
}

export interface ABELayoutSpec {
    number: number;
    name: string;
    /* log prefix, e.g. "COLOR LAYOUT" */
    tag: string;
    plan: (fixtures: any[]) => ABELayoutElement[];
    /* plan compared with the current elements (retired objects included) */
    diff: (fixtures: any[], current: ABECurrentLayoutElement[]) => ReturnType<typeof DiffLayout>;
}

export function LayoutLabel(text: string, row: number): ABELayoutElement {
    return { kind: "LABEL", number: 0, text, x: 0, y: -row * LAYOUT_TILE, w: LAYOUT_LABEL_WIDTH, h: LAYOUT_TILE };
}

/* A 50x50 button in column `column` (0 = first after the label column) of `row`. */
export function LayoutTile(
    kind: ABELayoutElementKind,
    number: number,
    column: number,
    row: number,
    showName: boolean = false,
): ABELayoutElement {
    return {
        kind, number, text: "",
        x: LAYOUT_LABEL_WIDTH + column * LAYOUT_TILE, y: -row * LAYOUT_TILE, w: LAYOUT_TILE, h: LAYOUT_TILE,
        showName,
    };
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
export function BuildLayoutCommands(plan: ABELayoutElement[], layoutNumber: number, firstIndex: number = 1): string[] {
    const layout = String(layoutNumber);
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
        commands.push("Set " + target + " visibilityobjectname " + (element.showName === true ? "Visible" : "Hidden"));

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
export function GetLayoutElementCount(layoutNumber: number): number | null {
    const pool: any = FindChildByName(DataPool(), "Layouts");
    if (pool === null || pool === undefined) return null;
    const layout: any = pool[layoutNumber];
    if (layout === null || layout === undefined) return null;
    try {
        const count = Number(layout.Count(layout));
        return count === count ? count : null;
    } catch (err) {
        return null;
    }
}

/*
 * Get(...) of POSX/POSY can return a negative coordinate wrapped to 16 bits (-300 read as 65236 on MA3 2.5.1.1, while the property
 * dump shows -300): values above 32767 are taken as negative.
 */
function ReadNumber(element: any, property: string): number {
    try {
        let value = Number(element.Get(element, property));
        if (value > 32767 && value < 65536) value -= 65536;
        return value === value ? value : 0;
    } catch (err) {
        return 0;
    }
}

function ReadText(element: any, property: string): string {
    try {
        const value = element.Get(element, property);
        return value === null || value === undefined ? "" : String(value);
    } catch (err) {
        return "";
    }
}

/* First integer of an OBJECT value such as "88 'ALL FX Zircon Cool Blue 6'" (0 when there is none). */
function ParseObjectNumber(value: string): number {
    let digits = "";
    for (let i = 0; i < value.length; i++) {
        const char = value.charAt(i);
        if (char >= "0" && char <= "9") digits += char;
        else if (digits.length > 0) break;
    }
    return digits.length > 0 ? Number(digits) : 0;
}

/* Reads the elements of the layout back (kind and number from ASSIGNTYPE/OBJECT, place from POSX/POSY; verified by probe ABE_Debug=44). */
export function ReadLayoutElements(layoutNumber: number): ABECurrentLayoutElement[] | null {
    const count = GetLayoutElementCount(layoutNumber);
    const pool: any = FindChildByName(DataPool(), "Layouts");
    if (count === null || pool === null || pool === undefined) return null;
    const layout: any = pool[layoutNumber];
    const result: ABECurrentLayoutElement[] = [];
    for (let k = 1; k <= count; k++) {
        const element: any = layout[k];
        if (element === null || element === undefined) continue;
        const assignType = ReadText(element, "ASSIGNTYPE");
        const kind: ABESyncKind = assignType === "Sequence" ? "SEQUENCE" : (assignType === "Macro" ? "MACRO" : "LABEL");
        result.push({
            index: k, kind,
            number: kind === "LABEL" ? 0 : ParseObjectNumber(ReadText(element, "OBJECT")),
            text: ReadText(element, "CUSTOMTEXTTEXT"),
            x: ReadNumber(element, "POSX"), y: ReadNumber(element, "POSY"),
            w: ReadNumber(element, "WIDTH"), h: ReadNumber(element, "HEIGHT"),
        });
    }
    return result;
}

/*
 * Brings a built layout in line with the plan (T20) without touching the rest: adds missing buttons, moves buttons that sit on
 * the generated grid to their planned place (rows close up after a removed zone), removes stale labels / retired buttons.
 * Buttons off the grid (the operator's manual arrangement) and objects outside the plan stay as they are.
 */
export function ExecuteLayoutSync(spec: ABELayoutSpec, fixtures: any[]): { executed: number; failed: number; notes: string[] } {
    const notes: string[] = [];
    const layout = String(spec.number);
    const current = ReadLayoutElements(spec.number);
    if (current === null) {
        notes.push("Layout " + layout + " nie istnieje: nie ma czego synchronizować");
        return { executed: 0, failed: 1, notes };
    }

    const diff = spec.diff(fixtures, current);
    if (IsLayoutInSync(diff)) {
        notes.push("Layout " + layout + " zgodny z planem");
        return { executed: 0, failed: 0, notes };
    }
    Echo("[ABE] " + spec.tag + " SYNC -> add " + String(diff.add.length) + ", move " + String(diff.move.length) + ", remove " + String(diff.remove.length));

    Cmd("ClearAll");
    const commands: string[] = [];
    for (let i = 0; i < diff.move.length; i++) {
        const target = "Layout " + layout + "." + String(diff.move[i].index);
        commands.push("Set " + target + " posx " + String(diff.move[i].x));
        commands.push("Set " + target + " posy " + String(diff.move[i].y));
    }
    for (let i = 0; i < diff.remove.length; i++) commands.push("Delete Layout " + layout + "." + String(diff.remove[i]) + " /NoConfirm");
    if (!RunAll(commands, "layout " + layout + " sync", notes)) return { executed: 0, failed: 1, notes };

    if (diff.add.length > 0) {
        /* indices may have shifted after the deletes: append after whatever the layout holds now */
        const count = GetLayoutElementCount(spec.number);
        if (count === null) return { executed: 0, failed: 1, notes };
        if (!RunAll(BuildLayoutCommands(diff.add, spec.number, count + 1), "layout " + layout + " sync add", notes)) return { executed: 0, failed: 1, notes };
    }
    return { executed: diff.add.length + diff.move.length + diff.remove.length, failed: 0, notes };
}

/* A fresh layout holds at most one blank element; more means the operator (or an earlier build) filled it. */
const BLANK_LAYOUT_ELEMENTS = 1;

export function ExecuteLayoutBuild(
    spec: ABELayoutSpec,
    fixtures: any[],
    rebuild: boolean,
): { executed: number; failed: number; notes: string[] } {
    const notes: string[] = [];
    const plan = spec.plan(fixtures);
    const count = GetLayoutElementCount(spec.number);

    /* A built layout is the operator's: it is only synchronised with the plan (T20); 'rebuild' replaces it. */
    if (count !== null && count > BLANK_LAYOUT_ELEMENTS && !rebuild) return ExecuteLayoutSync(spec, fixtures);

    const layout = String(spec.number);
    Cmd("ClearAll");
    if (count === null) Cmd("Store Layout " + layout);
    else Cmd("Delete Layout " + layout + ".1 Thru /NoConfirm");
    Cmd("Label Layout " + layout + " \"" + spec.name + "\"");

    Echo("[ABE] " + spec.tag + " -> " + String(plan.length) + " elements");
    if (!RunAll(BuildLayoutCommands(plan, spec.number), "layout " + layout, notes)) {
        /* Leave it empty, not half built: the next run (without 'rebuild') builds it again. */
        Cmd("Delete Layout " + layout + ".1 Thru /NoConfirm");
        return { executed: 0, failed: 1, notes };
    }
    return { executed: plan.length, failed: 0, notes };
}
