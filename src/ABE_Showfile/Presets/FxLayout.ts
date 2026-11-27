import { FindChildByName } from "../Core/PoolRead";
import { ReadFamilyVar } from "../Core/FamilyState";
import { ABEZone } from "../Core/Zones";
import { ABEFixture } from "../Fixtures/Types";
import { RunAll } from "./ColorPicker";
import {
    ABELayoutElement,
    ABELayoutSpec,
    ExecuteLayoutBuild,
    LayoutLabel,
    LayoutTile,
} from "./LayoutEngine";
import { GetFxIconOffAppearance, GetFxIconOnAppearance, GetEffectIconKey, ImportFxIcons } from "./FxIcons";
import { BuildDimSwitchCommands, GetDimSwitchSequenceNumber } from "./DimSwitch";
import { ReadFadeVar } from "../Core/FadeState";
import { ResolveCueFade } from "./FadeSettings";
import { ABEFamily, FilterZonesByFamily } from "./LayoutFamilies";
import { ABECurrentLayoutElement, DiffLayout } from "./LayoutSync";
import { FX_MACRO_KIND_BULB, GetFxMacroNumber } from "./Numbers";

/*
 * Effect layouts (11 DIM FX, 12 COL FX): one row per zone, the same pattern for both families:
 *   [zone label] [BULB] [shape 1 .. shape N] [STOP]      header row: [ALL] ... [STOP ALL]
 * BULB = macro: the zone's group(s) at Dimmer FULL (an effect needs light); shapes = the zone's effect sequences (Go+ toggles
 * them); STOP = macro: Off of the zone's effect sequences of that family. Macros: numbers in Presets/Numbers.ts (FX_MACRO_*).
 * The per-row "calculator" of the old layouts is not generated (opening an editor from a macro is not verified).
 */

export interface ABEFxRow {
    zone: ABEZone;
    /* GRID group(s) of the zone (one per domain for hierarchical pixels) */
    groups: number[];
}

export interface ABEFxLayoutConfig {
    layoutNumber: number;
    /* DIM FX only: first column is the zone dimmer switch (sequence ON / OFF) */
    dimSwitch?: boolean;
    /* the one FX EDIT macro of the layout (header, next to STOP ALL): puts the plugin call into the command line, a click on an effect appends its sequence */
    editMacro?: number;
    /* per-effect EDIT macros of the first try (base + zoneId * 10 + slot): their tiles are removed from the layout */
    legacyEditBase?: number;
    layoutName: string;
    tag: string;
    family: ABEFamily;
    /* macro kind of the STOP macro and the number of the STOP ALL macro */
    stopKind: number;
    stopAllMacro: number;
    /* effect slots (sequence = start + offset + slot), in the order of the columns, and their effect keys (icons) */
    shapes: number[];
    keys: string[];
    rows: (fixtures: ABEFixture[]) => ABEFxRow[];
    sequence: (zone: ABEZone, shape: number) => number;
    /* sequence numbers of an older numbering (T27c: MOVE FX +600 -> +700): their tiles are removed from the layout */
    legacySequence?: (zone: ABEZone, shape: number) => number;
}

export interface ABEFxMacro {
    number: number;
    name: string;
    lines: string[];
    /* the lines only fill the command line (AddToCmdline=Yes, Execute=No) */
    toCmdline?: boolean;
}

/* What FX EDIT writes into the command line; the layout click appends " Sequence N", Enter starts the plugin (plugin.ts). */
export const FX_EDIT_PLUGIN_NAME = "abe-showfile-framework";
export function BuildFxEditMacroLine(pluginRef: string): string {
    return "Call Plugin " + pluginRef + " 'EDITFX:";
}

/* Number of this plugin in the Plugins pool (the name has hyphens that MA3 splits in a command line); null when not found. */
export function FindOwnPluginNumber(): number | null {
    const pool: any = DataPool().Plugins;
    if (pool === null || pool === undefined) return null;
    for (let i = 1; i <= 200; i++) {
        const plugin: any = pool[i];
        if (plugin === null || plugin === undefined) break;
        if (String(plugin.name) === FX_EDIT_PLUGIN_NAME) {
            const no = Number(plugin.No);
            return no === no && no > 0 ? no : i;
        }
    }
    return null;
}

function GetLegacyEditMacroNumber(config: ABEFxLayoutConfig, zone: ABEZone, slot: number): number {
    return (config.legacyEditBase as number) + zone.id * 10 + slot;
}

function SequenceList(config: ABEFxLayoutConfig, zone: ABEZone): string {
    const numbers: string[] = [];
    for (const shape of config.shapes) numbers.push(String(config.sequence(zone, shape)));
    return numbers.join(" + ");
}

/* Zones shown in the layout: the matrix column of the layout's family. */
export function SelectFxRows(config: ABEFxLayoutConfig, rows: ABEFxRow[]): ABEFxRow[] {
    const zones = FilterZonesByFamily(rows.map((row) => row.zone), config.family, ReadFamilyVar);
    return rows.filter((row) => zones.indexOf(row.zone) >= 0);
}

export function BuildFxLayoutPlan(config: ABEFxLayoutConfig, rows: ABEFxRow[]): ABELayoutElement[] {
    const result: ABELayoutElement[] = [];
    if (rows.length === 0 || config.shapes.length === 0) return result;
    const first = config.dimSwitch === true ? 1 : 0;
    const stopColumn = config.shapes.length + first;

    result.push(LayoutLabel("ALL", 0));
    result.push(LayoutTile("MACRO", config.stopAllMacro, stopColumn, 0));
    if (config.editMacro !== undefined) result.push(LayoutTile("MACRO", config.editMacro, stopColumn - 1, 0));

    for (let r = 0; r < rows.length; r++) {
        const zone = rows[r].zone;
        const row = r + 1;
        result.push(LayoutLabel(zone.name, row));
        if (config.dimSwitch === true) result.push(LayoutTile("SEQUENCE", GetDimSwitchSequenceNumber(zone), 0, row));
        for (let s = 0; s < config.shapes.length; s++) {
            result.push(LayoutTile("SEQUENCE", config.sequence(zone, config.shapes[s]), s + first, row));
        }
        result.push(LayoutTile("MACRO", GetFxMacroNumber(zone.id, config.stopKind), stopColumn, row));
    }
    return result;
}

/* Buttons of zones the matrix switched off: removed from the layout wherever they sit. */
export function BuildFxLayoutRetired(config: ABEFxLayoutConfig, all: ABEFxRow[], selected: ABEFxRow[]): ABELayoutElement[] {
    const result: ABELayoutElement[] = [];
    for (const row of all) {
        /* the first version had a BULB macro in every layout: removed wherever it still sits */
        result.push(LayoutTile("MACRO", GetFxMacroNumber(row.zone.id, FX_MACRO_KIND_BULB), 0, 0));
        if (config.legacyEditBase !== undefined) {
            for (const shape of config.shapes) result.push(LayoutTile("MACRO", GetLegacyEditMacroNumber(config, row.zone, shape), 0, 0));
        }
        if (config.legacySequence !== undefined) {
            for (const shape of config.shapes) result.push(LayoutTile("SEQUENCE", config.legacySequence(row.zone, shape), 0, 0));
        }
        if (selected.indexOf(row) >= 0) continue;
        if (config.dimSwitch === true) result.push(LayoutTile("SEQUENCE", GetDimSwitchSequenceNumber(row.zone), 0, 0));
        for (const shape of config.shapes) result.push(LayoutTile("SEQUENCE", config.sequence(row.zone, shape), 0, 0));
        result.push(LayoutTile("MACRO", GetFxMacroNumber(row.zone.id, config.stopKind), 0, 0));
    }
    return result;
}

/* The macros the layout needs (for every zone that has the effects, whatever the matrix says; the matrix only filters the layout). */
export function BuildFxMacros(config: ABEFxLayoutConfig, rows: ABEFxRow[], pluginRef: string = "1"): ABEFxMacro[] {
    const result: ABEFxMacro[] = [];
    const all: string[] = [];
    for (const row of rows) {
        const sequences = SequenceList(config, row.zone);
        all.push(sequences);
        result.push({
            number: GetFxMacroNumber(row.zone.id, config.stopKind),
            name: "STOP",
            lines: ["Off Sequence " + sequences],
        });
    }
    if (config.editMacro !== undefined && rows.length > 0) {
        result.push({ number: config.editMacro, name: "FX EDIT", lines: [BuildFxEditMacroLine(pluginRef)], toCmdline: true });
    }
    if (rows.length > 0) result.push({ number: config.stopAllMacro, name: "STOP ALL " + config.layoutName, lines: ["Off Sequence " + all.join(" + ")] });
    return result;
}

function Quote(value: string): string {
    let result = "";
    for (let i = 0; i < value.length; i++) {
        const char = value.charAt(i);
        if (char === "\"") result += "\\\"";
        else result += char;
    }
    return result;
}

function QuoteSingle(value: string): string {
    let result = "";
    for (let i = 0; i < value.length; i++) {
        const char = value.charAt(i);
        if (char === "'") result += "''";
        else result += char;
    }
    return "'" + result + "'";
}

/* Same macro syntax as the colour picker macros (verified on MA3 2.5.1.1). */
export function BuildFxMacroCreationCommands(macro: ABEFxMacro): string[] {
    const base = "Macro " + String(macro.number);
    const commands: string[] = ["Store " + base + " /Overwrite", "Label " + base + " \"" + Quote(macro.name) + "\""];
    for (let i = 0; i < macro.lines.length; i++) {
        const line = String(i + 1);
        commands.push("Store " + base + "." + line);
        /* a line with its own single quote (the plugin call) goes in double quotes: '' is not an escape in a Set value (verified on MA3) */
        const text = macro.lines[i];
        const value = text.indexOf("'") >= 0 ? "\"" + Quote(text) + "\"" : QuoteSingle(text);
        commands.push("Set " + base + "." + line + " Property \"Command\" " + value);
        if (macro.toCmdline === true) {
            commands.push("Set " + base + "." + line + " Property \"AddToCmdline\" \"Yes\"");
            commands.push("Set " + base + "." + line + " Property \"Execute\" \"No\"");
        }
    }
    return commands;
}

/* Writes the macros (a macro is never deleted: a layout button that points at it would go with it; only its lines are cleared). */
export function ExecuteFxMacros(config: ABEFxLayoutConfig, fixtures: ABEFixture[]): { executed: number; failed: number; notes: string[] } {
    const notes: string[] = [];
    const pool: any = FindChildByName(DataPool(), "Macros");
    const own = FindOwnPluginNumber();
    if (own === null) notes.push("nie znaleziono własnej wtyczki w puli Plugins: FX EDIT woła ją po numerze 1");
    const macros = BuildFxMacros(config, config.rows(fixtures), own === null ? "1" : String(own));
    let executed = 0;
    let failed = 0;
    for (let m = 0; m < macros.length; m++) {
        const existing: any = pool === null || pool === undefined ? null : pool[macros[m].number];
        if (existing !== null && existing !== undefined) Cmd("Delete Macro " + String(macros[m].number) + ".1 Thru /NoConfirm");
        if (RunAll(BuildFxMacroCreationCommands(macros[m]), "makro " + String(macros[m].number) + " " + macros[m].name, notes)) executed++;
        else failed++;
    }
    Cmd("ClearAll");
    return { executed, failed, notes };
}

export function ComputeFxLayoutDiff(config: ABEFxLayoutConfig, fixtures: ABEFixture[], current: ABECurrentLayoutElement[]) {
    const all = config.rows(fixtures);
    const selected = SelectFxRows(config, all);
    return DiffLayout(BuildFxLayoutPlan(config, selected), current, BuildFxLayoutRetired(config, all, selected));
}

export function BuildCurrentFxLayoutPlan(config: ABEFxLayoutConfig, fixtures: ABEFixture[]): ABELayoutElement[] {
    return BuildFxLayoutPlan(config, SelectFxRows(config, config.rows(fixtures)));
}

export function MakeFxLayoutSpec(config: ABEFxLayoutConfig): ABELayoutSpec {
    return {
        number: config.layoutNumber,
        name: config.layoutName,
        tag: config.tag,
        plan: (fixtures: any[]) => BuildCurrentFxLayoutPlan(config, fixtures),
        diff: (fixtures: any[], current: ABECurrentLayoutElement[]) => ComputeFxLayoutDiff(config, fixtures, current),
    };
}

/*
 * Icons: imports them and gives every button its look. Sequences: dim icon (sequence) + bright icon (cue 1, shown while the
 * effect runs, PreferCueAppearance); macros: BULB / STOP icons. A missing sequence (effects not built) is only noted.
 */
export function ExecuteFxAppearances(config: ABEFxLayoutConfig, fixtures: ABEFixture[]): string[] {
    const notes: string[] = [];
    ImportFxIcons(notes);
    const rows = config.rows(fixtures);
    let missing = 0;

    for (const row of rows) {
        for (let s = 0; s < config.shapes.length; s++) {
            const sequence = "Sequence " + String(config.sequence(row.zone, config.shapes[s]));
            const key = GetEffectIconKey(config.keys[s]);
            const commands: string[] = [
                "Set " + sequence + " Property \"PreferCueAppearance\" \"Yes\"",
                "Assign Appearance " + String(GetFxIconOffAppearance(key)) + " At " + sequence,
                "Assign Appearance " + String(GetFxIconOnAppearance(key)) + " At " + sequence + " Cue 1",
            ];
            for (const command of commands) {
                const result: any = Cmd(command);
                if (result === null || result === undefined || String(result) !== "OK") {
                    if (missing === 0) notes.push("pierwsza odrzucona: " + command + " -> " + String(result));
                    missing++;
                    break;
                }
            }
        }
        if (config.dimSwitch === true) {
            const sw = "Sequence " + String(GetDimSwitchSequenceNumber(row.zone));
            Cmd("Set " + sw + " Property \"PreferCueAppearance\" \"Yes\"");
            Cmd("Assign Appearance " + String(GetFxIconOffAppearance("BULB")) + " At " + sw);
            Cmd("Assign Appearance " + String(GetFxIconOnAppearance("BULB")) + " At " + sw + " Cue 1");
            Cmd("Assign Appearance " + String(GetFxIconOnAppearance("DIM_OFF")) + " At " + sw + " Cue 2");
        }
        Cmd("Assign Appearance " + String(GetFxIconOffAppearance("STOP")) + " At Macro " + String(GetFxMacroNumber(row.zone.id, config.stopKind)));
    }
    if (rows.length > 0) Cmd("Assign Appearance " + String(GetFxIconOffAppearance("STOP")) + " At Macro " + String(config.stopAllMacro));
    if (rows.length > 0 && config.editMacro !== undefined) Cmd("Assign Appearance " + String(GetFxIconOffAppearance("EDIT")) + " At Macro " + String(config.editMacro));
    if (missing > 0) notes.push(String(missing) + " sekwencji efektów bez wyglądu (czy sekcja efektów była zbudowana?)");
    Cmd("ClearAll");
    return notes;
}

/* Macros first (the layout points at them), then the icons, then the layout itself (build when empty, otherwise sync; 'rebuild' replaces it). */
function ExecuteDimSwitches(config: ABEFxLayoutConfig, fixtures: ABEFixture[]): { executed: number; failed: number; notes: string[] } {
    const notes: string[] = [];
    let executed = 0;
    let failed = 0;
    if (config.dimSwitch !== true) return { executed, failed, notes };
    const rows = config.rows(fixtures);
    for (const row of rows) {
        if (RunAll(BuildDimSwitchCommands(row.zone, row.groups, ResolveCueFade(config.layoutNumber, row.zone.id, false, ReadFadeVar)), "przełącznik dimmera " + row.zone.key, notes)) executed++;
        else failed++;
    }
    return { executed, failed, notes };
}

export function ExecuteFxLayoutBuild(
    config: ABEFxLayoutConfig,
    fixtures: ABEFixture[],
    rebuild: boolean,
): { executed: number; failed: number; notes: string[] } {
    const macros = ExecuteFxMacros(config, fixtures);
    const switches = ExecuteDimSwitches(config, fixtures);
    macros.executed += switches.executed;
    macros.failed += switches.failed;
    macros.notes = macros.notes.concat(switches.notes);
    macros.notes = macros.notes.concat(ExecuteFxAppearances(config, fixtures));
    const layout = ExecuteLayoutBuild(MakeFxLayoutSpec(config), fixtures, rebuild);
    return {
        executed: macros.executed + layout.executed,
        failed: macros.failed + layout.failed,
        notes: macros.notes.concat(layout.notes),
    };
}
