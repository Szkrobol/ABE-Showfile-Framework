import { Append } from "../Core/UI/Builder";
import { DeleteObject } from "../Core/UI/Object";
import { ABEUIObject } from "../Core/UI/Types";
import { LoadZones } from "../Core/Zones";
import {
    ABEFxEditProperty,
    FX_EDIT_PREFIX,
    FX_EDIT_SPEED,
    FX_EDIT_X,
    FX_EDIT_Y,
    NextEditValue,
    ParseEditAction,
    ParseEditSequence,
    ResolveEditTargets,
} from "../Presets/FxEditLogic";

/*
 * FX EDIT window: +/- buttons for the MAtricks values of one effect (phase, block, group, wings, shuffle, speed). Every click
 * writes the value into the recipe line(s) and cooks the sequence, so it is audible/visible at once. "ALL ZONES" applies the
 * change to the same effect of every zone.
 */

const WIDTH = 1000;
const TITLE_HEIGHT = 60;
const MAX_LINES = 8;

interface EditorState {
    overlay: ABEUIObject;
    window: ABEUIObject;
    sequence: number;
    allZones: boolean;
    buttons: { prop: ABEFxEditProperty; center: ABEUIObject }[];
    allButton: ABEUIObject | null;
}

let state: EditorState | null = null;
let signalTable: any = null;
let pluginComponent: any = null;

/* The sequence in the argument text of the plugin call (Main gets the command-line argument next to the display handle). */
export function FindEditSequence(context: any[]): number | null {
    for (let i = 0; i < context.length; i++) {
        if (typeof context[i] === "string") {
            const found = ParseEditSequence(context[i] as string);
            if (found !== null) return found;
        }
    }
    return null;
}

export function IsEditRequest(context: any[]): boolean {
    for (let i = 0; i < context.length; i++) {
        if (typeof context[i] === "string" && (context[i] as string).indexOf(FX_EDIT_PREFIX) >= 0) return true;
    }
    return false;
}

function RecipeLines(sequence: number): any[] {
    const result: any[] = [];
    try {
        const sequences: any = DataPool().Sequences;
        const seq: any = sequences[sequence];
        if (seq === null || seq === undefined) return result;
        const part: any = seq[3][1];
        for (let i = 1; i <= MAX_LINES; i++) {
            const line: any = part[i];
            if (line === null || line === undefined) break;
            result.push(line);
        }
    } catch (err) {}
    return result;
}

function ReadValue(sequence: number, prop: ABEFxEditProperty): string {
    const lines = RecipeLines(sequence);
    if (lines.length === 0) return "?";
    const value: any = lines[0].Get(lines[0], prop.name);
    if (value === null || value === undefined || value === "") return "None";
    /* "-360.0" -> "-360": the decimals only take room */
    const text = String(value);
    return text.length > 2 && text.substring(text.length - 2) === ".0" ? text.substring(0, text.length - 2) : text;
}

function Refresh(): void {
    if (state === null) return;
    let log = "[ABE] FX EDIT seq " + String(state.sequence) + " lines=" + String(RecipeLines(state.sequence).length);
    for (let i = 0; i < state.buttons.length; i++) {
        const entry = state.buttons[i];
        const value = ReadValue(state.sequence, entry.prop);
        entry.center.Text = entry.prop.label + " = " + value;
        log += " " + entry.prop.name + "=" + value;
    }
    Echo(log);
    if (state.allButton !== null) state.allButton.Text = state.allZones ? "ALL ZONES: ON" : "ALL ZONES: OFF";
}

function Change(prop: ABEFxEditProperty, dir: number): void {
    if (state === null) return;
    const next = NextEditValue(prop, ReadValue(state.sequence, prop), dir);
    const zoneStarts: number[] = [];
    const zones = LoadZones();
    for (let i = 0; i < zones.length; i++) zoneStarts.push(zones[i].start);
    const targets = ResolveEditTargets(state.sequence, zoneStarts, state.allZones);
    for (let t = 0; t < targets.length; t++) {
        const lines = RecipeLines(targets[t]);
        for (let l = 0; l < lines.length; l++) lines[l].Set(lines[l], prop.name, next);
        if (lines.length > 0) Cmd("Cook Sequence " + String(targets[t]) + " /Overwrite /NoConfirm");
    }
    Refresh();
}

function Close(): void {
    if (state === null) return;
    const current = state;
    state = null;
    DeleteObject(current.overlay, current.window);
}

export function SetupFxEditorCallbacks(table: any, component: any): void {
    signalTable = table;
    pluginComponent = component;
    signalTable.ABE_FxEditClose = () => { Close(); };
    signalTable.ABE_FxEditAll = () => {
        if (state === null) return;
        state.allZones = !state.allZones;
        Refresh();
    };
}

function AddRow(grid: ABEUIObject, column: number, row: number, prop: ABEFxEditProperty, id: string): ABEUIObject {
    const minus = Append(grid, "Button");
    minus.Anchors = String(column) + "," + String(row);
    minus.Text = "-";
    minus.PluginComponent = pluginComponent;
    signalTable["ABE_FxEd_" + id + "_dec"] = () => { Change(prop, -1); };
    minus.Clicked = "ABE_FxEd_" + id + "_dec";

    const center = Append(grid, "UIObject");
    center.Anchors = String(column + 1) + "," + String(row);
    center.Text = prop.label;
    center.HasHover = "No";

    const plus = Append(grid, "Button");
    plus.Anchors = String(column + 2) + "," + String(row);
    plus.Text = "+";
    plus.PluginComponent = pluginComponent;
    signalTable["ABE_FxEd_" + id + "_inc"] = () => { Change(prop, 1); };
    plus.Clicked = "ABE_FxEd_" + id + "_inc";
    return center;
}

export function ShowFxEditor(sequence: number, context: any[]): void {
    if (signalTable === null) return;
    if (state !== null) Close();

    const display = GetFocusDisplay();
    const overlay = display.ScreenOverlay;
    const base = Append(overlay, "BaseInput");
    base.Name = "ABE_FX_EDIT";
    base.W = WIDTH;
    base.H = 520;
    base.Columns = 1;
    base.Rows = 2;
    base[1][1].SizePolicy = "Fixed";
    base[1][1].Size = String(TITLE_HEIGHT);
    base[1][2].SizePolicy = "Stretch";
    base.AutoClose = "No";
    base.CloseOnEscape = "Yes";

    const title = Append(base, "TitleBar");
    title.Columns = 2;
    title.Rows = 1;
    title.Anchors = "0,0";
    const titleButton = Append(title, "TitleButton");
    titleButton.Anchors = "0,0";
    let name = "Sequence " + String(sequence);
    try {
        const seq: any = DataPool().Sequences[sequence];
        if (seq !== null && seq !== undefined && seq.name !== undefined) name = String(seq.name);
    } catch (err) {}
    titleButton.Text = "FX EDIT  " + name;
    const closeButton = Append(title, "CloseButton");
    closeButton.Anchors = "1,0";
    closeButton.PluginComponent = pluginComponent;
    closeButton.Clicked = "ABE_FxEditClose";

    const frame = Append(base, "DialogFrame");
    frame.Anchors = { left: 0, right: 0, top: 1, bottom: 1 };
    frame.Columns = 1;
    frame.Rows = 1;
    frame[1][1].SizePolicy = "Stretch";

    const grid = Append(frame, "UILayoutGrid");
    grid.Columns = 7;
    grid.Rows = FX_EDIT_X.length + 3;
    grid.Anchors = { left: 0, right: 0, top: 0, bottom: 0 };
    /* columns: [-] label [+] gap [-] label [+]; wide labels, narrow buttons ([2] = columns, [1] = rows) */
    const widths = [90, 0, 90, 30, 90, 0, 90];
    for (let c = 0; c < widths.length; c++) {
        if (widths[c] === 0) {
            grid[2][c + 1].SizePolicy = "Stretch";
        } else {
            grid[2][c + 1].SizePolicy = "Fixed";
            grid[2][c + 1].Size = String(widths[c]);
        }
    }

    const entries: { prop: ABEFxEditProperty; center: ABEUIObject }[] = [];
    for (let r = 0; r < FX_EDIT_X.length; r++) {
        entries.push({ prop: FX_EDIT_X[r], center: AddRow(grid, 0, r, FX_EDIT_X[r], "x" + String(r)) });
        entries.push({ prop: FX_EDIT_Y[r], center: AddRow(grid, 4, r, FX_EDIT_Y[r], "y" + String(r)) });
    }
    entries.push({ prop: FX_EDIT_SPEED, center: AddRow(grid, 0, FX_EDIT_X.length, FX_EDIT_SPEED, "speed") });

    const all = Append(grid, "Button");
    all.Anchors = { left: 4, right: 6, top: FX_EDIT_X.length, bottom: FX_EDIT_X.length };
    all.PluginComponent = pluginComponent;
    all.Clicked = "ABE_FxEditAll";

    const done = Append(grid, "Button");
    done.Anchors = "0," + String(FX_EDIT_X.length + 1);
    done.Text = "CLOSE";
    done.PluginComponent = pluginComponent;
    done.Clicked = "ABE_FxEditClose";

    state = { overlay, window: base, sequence, allZones: false, buttons: entries, allButton: all };
    Refresh();
    for (let i = 0; i < context.length; i++) {
        if (typeof context[i] !== "string") continue;
        const action = ParseEditAction(context[i] as string);
        if (action === null) continue;
        const all = [...FX_EDIT_X, ...FX_EDIT_Y, FX_EDIT_SPEED];
        for (let p = 0; p < all.length; p++) if (all[p].name === action.name) Change(all[p], action.dir);
    }
}
