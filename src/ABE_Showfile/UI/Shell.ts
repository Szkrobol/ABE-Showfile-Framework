import { ABEDiscoveredPatch } from "../Fixtures/Discovery";
import {
    ClampNumber, HEIGHT_VAR, MAX_HEIGHT, MAX_WIDTH, MIN_HEIGHT, MIN_WIDTH, ReadWindowSize, WIDTH_VAR,
} from "./WindowSize";
import { ABEUIObject } from "../Core/UI/Types";
import { Append } from "../Core/UI/Builder";
import { DeleteObject } from "../Core/UI/Object";
import { FindChildByName } from "../Core/PoolRead";
import { ReadFamilyVar, WriteFamilyEnabled } from "../Core/FamilyState";
import { ReadFadeVar, WriteColourFadeIgnored, WriteFadeDefault, WriteLayoutFade } from "../Core/FadeState";
import {
    FADE_LAYOUTS, FormatFadeSeconds, GetDefaultFade, GetLayoutFade, IsColourFadeIgnored, NextFadeStep, ParseFadeSeconds, SuggestWheelZones,
} from "../Presets/FadeSettings";
import { ABEZone } from "../Core/Zones";
import { GetColorPickerZones } from "../Presets/ColorPicker";
import { GetAllFixtures } from "../Sections/Checks";
import { FAMILIES, ABEFamily, FamilyVarName, IsFamilyEnabled } from "../Presets/LayoutFamilies";
import { FindSection, GetSections, PlanSection, RunAll, RunSection, VerifyAll, VerifySection } from "../Sections/Registry";
import { GetParamValue, SetParamValue } from "../Sections/Params";
import { ABEParamDef, ABESectionResult, ABESectionRunRecord } from "../Sections/Types";
import {
    ABEPaletteEntry,
    BuildPaletteResetCommands,
    BuildPaletteStoreCommands,
    GetActivePalette,
    MAX_PALETTE_COLORS,
    ValidatePaletteInput,
} from "../Presets/Palette";

/*
 * ABE GUI shell (level 2, UX only): a stack-less page switcher built on the same overlay pattern as Groups/ConfigUI.ts.
 *   main      - Build everything / Verify everything / Sections / Zones & groups / Close
 *   sections  - one row per registered section: last result | RUN | VERIFY | DETAILS
 *   section   - parameters of one section + PLAN (preview shown on the page) | RUN | VERIFY
 * Everything it can do is a registered section (Sections/Registry.ts), so new engines show up here without UI code.
 * Parameters are saved on every action (int parameters are validated); the window does not repaint while a run is
 * in progress, so results are shown after the run returns.
 */

interface ShellTextInput {
    key: string;
    kind: string;
    input: ABEUIObject;
}

interface ShellPlanPreview {
    sectionId: string;
    lines: string[];
}

interface ShellContext {
    parent: ABEUIObject;
    window: ABEUIObject;
    page: ABEUIObject | null;
    discovery: ABEDiscoveredPatch | null;
    discover: () => ABEDiscoveredPatch | null;
    statusLabel: ABEUIObject | null;
    status: string;
    openGroups: () => void;
    textInputs: ShellTextInput[];
    currentSection: string | null;
    planPreview: ShellPlanPreview | null;
}

let shell: ShellContext | null = null;
let signalTable: any = null;
let pluginComponent: any = null;

/* Last result per section id, e.g. "RUN executed=43 failed=0" or "PASS executed=43 failed=0". Lives with the module. */
const lastResults: { [id: string]: string } = {};

const SIZE_STEP = 1.15;

/* Stores a new size and reopens the window at that size (the page is lost - back to the main page). */
function ResizeShell(factor: number): void {
    if (shell === null) return;
    const current = ReadWindowSize();
    const w = ClampNumber(Math.floor(current.w * factor), MIN_WIDTH, MAX_WIDTH);
    const h = ClampNumber(Math.floor(current.h * factor), MIN_HEIGHT, MAX_HEIGHT);
    Cmd("SetGlobalVar \"" + WIDTH_VAR + "\" \"" + String(w) + "\"");
    Cmd("SetGlobalVar \"" + HEIGHT_VAR + "\" \"" + String(h) + "\"");
    const previous = shell;
    const discover = () => previous.discover();
    const openGroups = () => previous.openGroups();
    const status = "rozmiar okna " + String(w) + "x" + String(h);
    CloseShell();
    ShowShell(discover, openGroups);
    SetStatus(status);
}
const TITLE_HEIGHT = 70;
const OVERLAY_NAME = "ABE_SHELL";
const MAX_PREVIEW_LINES = 25;

const PLUGIN_NAME = "abe-showfile-framework";

/*
 * `Plugin "<name>"` from the command line / OSC passes the signal table but NOT the component handle
 * (select(4, ...) is nil), and without it buttons cannot deliver `Clicked`. The component is the first child
 * of this plugin's object in DataPool().Plugins.
 */
function ResolveComponentFromPool(): any {
    const plugins: any = FindChildByName(DataPool(), "Plugins");
    const plugin: any = FindChildByName(plugins, PLUGIN_NAME);
    if (plugin === null || plugin === undefined) return null;
    const component: any = plugin[1];
    if (component === null || component === undefined) return null;
    return component;
}

/* ------------------------------------------------------------------ helpers */

function SetStatus(text: string): void {
    if (shell === null) return;
    shell.status = text;
    if (shell.statusLabel !== null) shell.statusLabel.Text = text;
    Echo("[ABE] UI " + text);
}

function ResultText(result: ABESectionResult): string {
    return "executed=" + String(result.executed) + " failed=" + String(result.failed);
}

function SummaryText(records: ABESectionRunRecord[]): string {
    let executed = 0;
    let failed = 0;
    let skipped = 0;
    for (let i = 0; i < records.length; i++) {
        executed += records[i].result.executed;
        failed += records[i].result.failed;
        if (records[i].skipped) skipped++;
    }
    return "sections=" + String(records.length) + " executed=" + String(executed) +
        " failed=" + String(failed) + (skipped > 0 ? " skipped=" + String(skipped) : "");
}

function ResultFor(id: string): string {
    const value = lastResults[id];
    return value === undefined ? "-" : value;
}

function RecordRecords(records: ABESectionRunRecord[], verify: boolean): void {
    for (let i = 0; i < records.length; i++) {
        const record = records[i];
        if (record.skipped) {
            lastResults[record.id] = "SKIPPED";
            continue;
        }
        const failed = record.result.failed > 0;
        lastResults[record.id] = (verify ? (failed ? "FAIL " : "PASS ") : "RUN ") + ResultText(record.result);
    }
}

/* The patch is read lazily, on the first action that needs it (opening the window no longer waits for the discovery). */
function CurrentDiscovery(): ABEDiscoveredPatch {
    const empty: ABEDiscoveredPatch = { zones: [], totalSubfixtures: 0 } as any;
    if (shell === null) return empty;
    if (shell.discovery === null) {
        SetStatus("odczyt patcha...");
        shell.discovery = shell.discover();
        if (shell.discovery === null) SetStatus("patch niepoprawny - zob. System Monitor");
    }
    return shell.discovery !== null ? shell.discovery : empty;
}

/* False when the patch is invalid (CurrentDiscovery already set the status): the action must stop instead of running on an empty patch. */
function EnsurePatch(): boolean {
    CurrentDiscovery();
    return shell !== null && shell.discovery !== null;
}

function IsDigits(value: string): boolean {
    if (value.length === 0) return false;
    for (let i = 0; i < value.length; i++) {
        const ch = value.charAt(i);
        if (ch < "0" || ch > "9") return false;
    }
    return true;
}

function ClearPage(): void {
    if (shell === null) return;
    if (shell.page !== null) DeleteObject(shell.window, shell.page);
    shell.page = null;
    shell.statusLabel = null;
    shell.textInputs = [];
}

function BuildFrame(): { grid: ABEUIObject; frame: ABEUIObject } | null {
    if (shell === null) return null;

    const frame = Append(shell.window, "DialogFrame");
    frame.Anchors = { left: 0, right: 0, top: 1, bottom: 1 };
    frame.Columns = 1;
    frame.Rows = 1;
    frame[1][1].SizePolicy = "Stretch";

    const scrollContainer = Append(frame, "ScrollContainer");
    scrollContainer.Anchors = { left: 0, right: 0, top: 0, bottom: 0 };

    const scrollBox = Append(scrollContainer, "ScrollBox");
    scrollBox.Anchors = { left: 0, right: 0, top: 0, bottom: 0 };

    const grid = Append(scrollBox, "UILayoutGrid");
    grid.Anchors = { left: 0, right: 0, top: 0, bottom: 0 };

    return { grid, frame };
}

/*
 * Column widths of a grid: widths[c] > 0 = fixed width in pixels, 0 = takes the remaining space (Stretch).
 * [TEST] MA3 idiom: obj[1] is the Rows collection and obj[2] the Columns collection (like the title bar's [2][c]); the old
 * attempt used grid[c][r] and blanked the window (GRANDMA3_REFERENCE section 8). Switch off without redeploy:
 * SetGlobalVar "ABE_UI_ColumnSizes" "0". Any error leaves the equal-width columns.
 */
function SetColumnWidths(grid: ABEUIObject, widths: number[]): void {
    try {
        const flag: any = GetVar(GlobalVars(), "ABE_UI_ColumnSizes");
        if (flag === "0") return;
        const columns: any = grid[2];
        for (let c = 0; c < widths.length; c++) {
            const column: any = columns[c + 1];
            if (column === null || column === undefined) continue;
            if (widths[c] > 0) {
                column.SizePolicy = "Fixed";
                column.Size = String(widths[c]);
            } else {
                column.SizePolicy = "Stretch";
            }
        }
    } catch (err) {
        Echo("[ABE] UI column widths not applied: " + String(err));
    }
}

function AddLabel(grid: ABEUIObject, column: number, row: number, text: string): ABEUIObject {
    const label = Append(grid, "UIObject");
    label.Anchors = String(column) + "," + String(row);
    label.Text = text;
    return label;
}

/* A label spanning the columns firstColumn..lastColumn of one row (long texts must not be squeezed into a narrow column). */
function AddSpanLabel(grid: ABEUIObject, firstColumn: number, lastColumn: number, row: number, text: string): ABEUIObject {
    const label = Append(grid, "UIObject");
    label.Anchors = { left: firstColumn, right: lastColumn, top: row, bottom: row };
    label.Text = text;
    return label;
}

function AddButton(
    grid: ABEUIObject,
    column: number,
    row: number,
    text: string,
    signalName: string,
    action: () => void,
): ABEUIObject {
    const button = Append(grid, "Button");
    button.Anchors = String(column) + "," + String(row);
    button.Text = text;
    button.PluginComponent = pluginComponent;
    signalTable[signalName] = () => { action(); };
    button.Clicked = signalName;
    return button;
}

/* -------------------------------------------------------------------- pages */

function ShowMain(): void {
    if (shell === null) return;
    ClearPage();
    shell.currentSection = null;

    const built = BuildFrame();
    if (built === null) return;
    const grid = built.grid;
    grid.Columns = 1;
    grid.Rows = 11;

    AddLabel(grid, 0, 0, "ABE SHOWFILE  -  " + String(GetSections().length) + " sections");
    shell.statusLabel = AddLabel(grid, 0, 1, shell.status);

    AddButton(grid, 0, 2, "BUILD EVERYTHING", "ABE_UI_BuildAll", () => {
        if (!EnsurePatch()) return;
        SetStatus("BUILD ALL running...");
        const records = RunAll(CurrentDiscovery());
        RecordRecords(records, false);
        SetStatus("BUILD ALL done: " + SummaryText(records));
    });
    AddButton(grid, 0, 3, "VERIFY EVERYTHING", "ABE_UI_VerifyAll", () => {
        if (!EnsurePatch()) return;
        SetStatus("VERIFY ALL running...");
        const records = VerifyAll(CurrentDiscovery());
        RecordRecords(records, true);
        let failed = 0;
        for (let i = 0; i < records.length; i++) failed += records[i].result.failed;
        SetStatus("VERIFY ALL " + (failed === 0 ? "PASS" : "FAIL") + ": " + SummaryText(records));
    });
    AddButton(grid, 0, 4, "SECTIONS >", "ABE_UI_Sections", () => { ShowSections(); });
    AddButton(grid, 0, 5, "ZONES & GROUPS >", "ABE_UI_Groups", () => {
        if (shell !== null) shell.openGroups();
    });
    AddButton(grid, 0, 6, "COLOUR PALETTE >", "ABE_UI_Palette", () => {
        paletteDraft = null;
        paletteResetArmed = false;
        ShowPalette();
    });
    AddButton(grid, 0, 7, "LAYOUT MATRIX >", "ABE_UI_Matrix", () => {
        matrixDraft = null;
        /* the patch is read before the page is cleared (the window does not repaint during a read), and outside any pcall */
        if (!EnsurePatch()) return;
        ShowMatrix();
    });
    AddButton(grid, 0, 8, "FADE >", "ABE_UI_Fade", () => {
        if (!EnsurePatch()) return;
        ShowFade();
    });
    AddButton(grid, 0, 9, "PRESELECT BUILD", "ABE_UI_Preselect", () => {
        if (!EnsurePatch()) return;
        SetStatus("PRESELECT building...");
        const built = RunSection("preselect", CurrentDiscovery());
        const verified = VerifySection("preselect", CurrentDiscovery());
        lastResults["preselect"] = (verified.failed === 0 ? "PASS " : "FAIL ") + ResultText(verified);
        SetStatus("PRESELECT run: " + ResultText(built) + " | verify: " + (verified.failed === 0 ? "PASS " : "FAIL ") + ResultText(verified));
    });
    AddButton(grid, 0, 10, "CLOSE", "ABE_UI_Close", () => { CloseShell(); });

    shell.page = built.frame;
}

/* ---------------------------------------------------------------- palette editor */

interface ShellPaletteRow {
    swatch: ABEUIObject;
    gel: ABEUIObject;
    name: ABEUIObject;
}

let paletteDraft: ABEPaletteEntry[] | null = null;
let paletteRows: ShellPaletteRow[] = [];
let paletteCountInput: ABEUIObject | null = null;
let paletteResetArmed = false;
let paletteStoredCount = 0;

function TrimText(text: string): string {
    let start = 0;
    let end = text.length;
    while (start < end && text.substring(start, start + 1) === " ") start++;
    while (end > start && text.substring(end - 1, end) === " ") end--;
    return text.substring(start, end);
}

function ReadInput(input: ABEUIObject): string {
    const value = input.Content;
    return typeof value === "string" ? TrimText(value) : "";
}

/* The values typed on the page (also the unfinished ones) go back into the draft. */
function CollectPaletteDraft(): void {
    if (paletteDraft === null) return;
    for (let i = 0; i < paletteRows.length && i < paletteDraft.length; i++) {
        paletteDraft[i] = { swatch: ReadInput(paletteRows[i].swatch), gel: ReadInput(paletteRows[i].gel), name: ReadInput(paletteRows[i].name) };
    }
}

function ResizePaletteDraft(count: number): void {
    if (paletteDraft === null) return;
    while (paletteDraft.length > count) paletteDraft.pop();
    while (paletteDraft.length < count) paletteDraft.push({ swatch: "MA", gel: "", name: "" });
}

/* Writes the draft after validation; returns false (and says why in the status) when it cannot be saved. */
function SavePalette(): boolean {
    CollectPaletteDraft();
    if (paletteDraft === null) return false;
    const problem = ValidatePaletteInput(paletteDraft);
    if (problem !== null) {
        SetStatus("paleta NIE zapisana: " + problem);
        return false;
    }
    const commands = BuildPaletteStoreCommands(paletteDraft, paletteStoredCount);
    for (let i = 0; i < commands.length; i++) Cmd(commands[i]);
    paletteStoredCount = paletteDraft.length;
    return true;
}

/*
 * Builds the palette's sections. The colour layout (10) is synchronised with the palette (T20): buttons of dropped colours vanish
 * with their macros/sequences, new colours get their columns; manual arrangements of the layout stay.
 */
function BuildPaletteSections(): void {
    if (!EnsurePatch()) return;
    SetStatus("budowanie palety...");
    const ids = ["color", "color_appearance", "color_picker", "color_layout"];
    let executed = 0;
    let failed = 0;
    for (let i = 0; i < ids.length; i++) {
        const result = RunSection(ids[i], CurrentDiscovery());
        lastResults[ids[i]] = "RUN " + ResultText(result);
        executed += result.executed;
        failed += result.failed;
    }
    SetStatus("paleta zbudowana (" + String(paletteStoredCount) + " kolorow): executed=" + String(executed) + " failed=" + String(failed));
}

function ShowPalette(): void {
    if (shell === null) return;
    ClearPage();
    shell.currentSection = null;

    if (paletteDraft === null) {
        const active = GetActivePalette();
        paletteDraft = [];
        for (let i = 0; i < active.length; i++) paletteDraft.push({ swatch: active[i].swatch, gel: active[i].gel, name: active[i].name });
        paletteStoredCount = active.length;
    }

    const built = BuildFrame();
    if (built === null) return;
    const grid = built.grid;
    const count = paletteDraft.length;
    grid.Columns = 4;
    grid.Rows = count + 10;
    /* two Stretch columns collapsed (gel and name were not shown), so every column is fixed and sized from the window width */
    const free = ReadWindowSize().w - 80 - 170 - 70;
    const gelWidth = Math.floor(free / 2);
    SetColumnWidths(grid, [80, 170, gelWidth, free - gelWidth]);

    /* header block (title, status), a gap, the column titles with a rule, then one row per colour */
    AddSpanLabel(grid, 0, 3, 0, "COLOUR PALETTE   -   " + String(count) + " kolorow   (Color 4.1 .. 4." + String(count) + ")");
    shell.statusLabel = AddSpanLabel(grid, 0, 3, 1, shell.status);
    AddLabel(grid, 0, 3, "PRESET");
    AddLabel(grid, 1, 3, "SWATCH (MA / Lee)");
    AddLabel(grid, 2, 3, "GEL (biblioteka MA)");
    AddLabel(grid, 3, 3, "NAZWA PRESETU");
    AddSpanLabel(grid, 0, 3, 4, "------------------------------------------------------------------------------------------------------------------------");

    paletteRows = [];
    for (let i = 0; i < count; i++) {
        const row = i + 5;
        AddLabel(grid, 0, row, "4." + String(i + 1));
        const swatch = Append(grid, "LineEdit");
        swatch.Anchors = "1," + String(row);
        swatch.Content = paletteDraft[i].swatch;
        const gel = Append(grid, "LineEdit");
        gel.Anchors = "2," + String(row);
        gel.Content = paletteDraft[i].gel;
        const name = Append(grid, "LineEdit");
        name.Anchors = "3," + String(row);
        name.Content = paletteDraft[i].name;
        paletteRows.push({ swatch, gel, name });
    }

    /* gap row (count + 5), then the controls below the table */
    let row = count + 6;
    AddLabel(grid, 0, row, "Kolorow:");
    paletteCountInput = Append(grid, "LineEdit");
    paletteCountInput.Anchors = "1," + String(row);
    paletteCountInput.Content = String(count);
    AddButton(grid, 2, row, "APPLY COUNT", "ABE_UI_PaletteCount", () => {
        CollectPaletteDraft();
        const text = paletteCountInput === null ? "" : ReadInput(paletteCountInput);
        const next = IsDigits(text) ? Number(text) : 0;
        if (next < 1 || next > MAX_PALETTE_COLORS) {
            SetStatus("liczba kolorow: 1-" + String(MAX_PALETTE_COLORS));
            return;
        }
        ResizePaletteDraft(next);
        SetStatus("liczba kolorow = " + String(next) + " (jeszcze nie zapisano)");
        ShowPalette();
    });
    row++;

    AddButton(grid, 0, row, "SAVE", "ABE_UI_PaletteSave", () => {
        paletteResetArmed = false;
        if (SavePalette()) SetStatus("paleta zapisana (" + String(paletteStoredCount) + " kolorow); zbuduj: SAVE & BUILD");
    });
    AddButton(grid, 1, row, "SAVE & BUILD", "ABE_UI_PaletteBuild", () => {
        paletteResetArmed = false;
        if (!SavePalette()) return;
        BuildPaletteSections();
    });
    AddButton(grid, 2, row, paletteResetArmed ? "CONFIRM RESET" : "RESET DEFAULT", "ABE_UI_PaletteReset", () => {
        if (!paletteResetArmed) {
            paletteResetArmed = true;
            SetStatus("kliknij CONFIRM RESET, aby wrocic do domyslnych 18 kolorow");
            ShowPalette();
            return;
        }
        paletteResetArmed = false;
        const commands = BuildPaletteResetCommands();
        for (let i = 0; i < commands.length; i++) Cmd(commands[i]);
        paletteDraft = null;
        paletteStoredCount = GetActivePalette().length;
        BuildPaletteSections();
        ShowPalette();
    });
    row++;

    AddButton(grid, 0, row, "< BACK", "ABE_UI_PaletteBack", () => {
        paletteResetArmed = false;
        paletteDraft = null;
        ShowMain();
    });

    shell.page = built.frame;
}

/* ------------------------------------------------------------ zone x layout matrix (T21) */

let matrixDraft: { [varName: string]: boolean } | null = null;

function MatrixEnabled(zoneId: number, family: ABEFamily): boolean {
    const name = FamilyVarName(zoneId, family);
    if (matrixDraft !== null && matrixDraft[name] !== undefined) return matrixDraft[name];
    return IsFamilyEnabled(zoneId, family, ReadFamilyVar);
}

/* Writes the draft to the global vars and brings the colour layout (10) in line with it (rows close up, tiles of switched-off zones go). */
function ApplyMatrix(zones: ABEZone[]): void {
    if (matrixDraft === null) return;
    for (let z = 0; z < zones.length; z++) {
        for (let f = 0; f < FAMILIES.length; f++) {
            WriteFamilyEnabled(zones[z].id, FAMILIES[f].code, MatrixEnabled(zones[z].id, FAMILIES[f].code));
        }
    }
    if (!EnsurePatch()) return;
    SetStatus("matryza: synchronizacja layoutu...");
    const result = RunSection("color_layout", CurrentDiscovery());
    lastResults["color_layout"] = "RUN " + ResultText(result);
    SetStatus("matryca zapisana; layout COLOR: executed=" + String(result.executed) + " failed=" + String(result.failed));
}

function ShowMatrix(): void {
    if (shell === null) return;
    ClearPage();
    shell.currentSection = null;
    if (matrixDraft === null) matrixDraft = {};

    Echo("[ABE] UI matrix: start");
    const zones = GetColorPickerZones(GetAllFixtures(CurrentDiscovery()));
    Echo("[ABE] UI matrix: " + String(zones.length) + " stref");
    const built = BuildFrame();
    if (built === null) return;
    const grid = built.grid;
    grid.Columns = 1 + FAMILIES.length;
    grid.Rows = zones.length + 8;

    AddSpanLabel(grid, 0, FAMILIES.length, 0, "LAYOUT MATRIX   -   strefa x layout   ([X] = strefa w layoucie)");
    shell.statusLabel = AddSpanLabel(grid, 0, FAMILIES.length, 1, shell.status);
    AddLabel(grid, 0, 3, "STREFA");
    for (let f = 0; f < FAMILIES.length; f++) AddLabel(grid, f + 1, 3, FAMILIES[f].label + (FAMILIES[f].implemented ? "" : " *"));

    for (let z = 0; z < zones.length; z++) {
        const zone = zones[z];
        AddLabel(grid, 0, z + 4, zone.name);
        for (let f = 0; f < FAMILIES.length; f++) {
            const family = FAMILIES[f].code;
            AddButton(grid, f + 1, z + 4, MatrixEnabled(zone.id, family) ? "[X]" : "[ ]", "ABE_UI_Mx_" + String(zone.id) + "_" + family, () => {
                if (matrixDraft !== null) matrixDraft[FamilyVarName(zone.id, family)] = !MatrixEnabled(zone.id, family);
                SetStatus("zmieniono (jeszcze nie zastosowano): APPLY");
                ShowMatrix();
            });
        }
    }

    const row = zones.length + 5;
    AddSpanLabel(grid, 0, FAMILIES.length, row, "* layout tej rodziny jeszcze nie jest generowany: ustawienie jest tylko zapisywane");
    AddButton(grid, 0, row + 1, "APPLY", "ABE_UI_MxApply", () => {
        ApplyMatrix(zones);
        matrixDraft = null;
        ShowMatrix();
    });
    AddButton(grid, 1, row + 1, "ALL ON", "ABE_UI_MxAllOn", () => {
        matrixDraft = {};
        for (let z = 0; z < zones.length; z++) {
            for (let f = 0; f < FAMILIES.length; f++) matrixDraft[FamilyVarName(zones[z].id, FAMILIES[f].code)] = true;
        }
        SetStatus("wszystko wlaczone (jeszcze nie zastosowano): APPLY");
        ShowMatrix();
    });
    AddButton(grid, 2, row + 1, "< BACK", "ABE_UI_MxBack", () => {
        matrixDraft = null;
        ShowMain();
    });

    shell.page = built.frame;
    Echo("[ABE] UI matrix: strona zbudowana");
}

/* ------------------------------------------------------------ fade per layout + colour-wheel exception (T26) */

/* typed seconds ("1,5" ok) or null when it is not a non-negative number */
function ParseTypedFade(text: string): number | null {
    const value = Number(text.replace(",", "."));
    if (text === "" || value !== value || value < 0) return null;
    return ParseFadeSeconds(text);
}

let fadeInputs: { [layout: number]: ABEUIObject } = {};

/* Applies at the next build of the layout's sequences (RUN of the section); 0 = fade untouched. */
function ShowFade(): void {
    if (shell === null) return;
    ClearPage();
    shell.currentSection = null;

    const fixtures = GetAllFixtures(CurrentDiscovery());
    const zones = GetColorPickerZones(fixtures);
    const rows: { zoneId: number; attributeNames: string[] }[] = [];
    for (let i = 0; i < fixtures.length; i++) {
        const names: string[] = [];
        for (let a = 0; a < fixtures[i].attributes.length; a++) names.push(fixtures[i].attributes[a].name);
        rows.push({ zoneId: fixtures[i].zone.id, attributeNames: names });
    }
    const suggested = SuggestWheelZones(rows);

    const built = BuildFrame();
    if (built === null) return;
    const grid = built.grid;
    grid.Columns = 4;
    grid.Rows = FADE_LAYOUTS.length + zones.length + 8;
    fadeInputs = {};

    AddSpanLabel(grid, 0, 3, 0, "FADE   -   czas fade (s) sekwencji; przycisk = 0/0.5/1/2, pole = wlasna wartosc + SET; dziala po ponownym RUN sekcji");
    shell.statusLabel = AddSpanLabel(grid, 0, 3, 1, shell.status);

    /* row 2 = file-wide default (layouts without their own value follow it), ALL = copy it into every layout */
    AddLabel(grid, 0, 2, "DOMYSLNY (caly plik)");
    AddButton(grid, 1, 2, FormatFadeSeconds(GetDefaultFade(ReadFadeVar)) + " s", "ABE_UI_FdDef", () => {
        WriteFadeDefault(NextFadeStep(GetDefaultFade(ReadFadeVar)));
        ShowFade();
    });
    const defInput = Append(grid, "LineEdit");
    defInput.Anchors = "2,2";
    defInput.Content = FormatFadeSeconds(GetDefaultFade(ReadFadeVar));
    fadeInputs[0] = defInput;
    AddButton(grid, 3, 2, "SET", "ABE_UI_FdDefSet", () => {
        const typed = ParseTypedFade(ReadInput(defInput));
        if (typed === null) { SetStatus("fade: podaj liczbe >= 0"); return; }
        WriteFadeDefault(typed);
        ShowFade();
    });
    AddButton(grid, 0, 3, "USTAW WSZYSTKIE = DOMYSLNY", "ABE_UI_FdAll", () => {
        const value = GetDefaultFade(ReadFadeVar);
        for (let i = 0; i < FADE_LAYOUTS.length; i++) WriteLayoutFade(FADE_LAYOUTS[i].layout, value);
        SetStatus("wszystkie layouty = " + FormatFadeSeconds(value) + " s");
        ShowFade();
    });
    for (let l = 0; l < FADE_LAYOUTS.length; l++) {
        const info = FADE_LAYOUTS[l];
        const row = l + 4;
        AddLabel(grid, 0, row, String(info.layout) + "  " + info.label);
        AddButton(grid, 1, row, FormatFadeSeconds(GetLayoutFade(info.layout, ReadFadeVar)) + " s", "ABE_UI_Fd_" + String(info.layout), () => {
            WriteLayoutFade(info.layout, NextFadeStep(GetLayoutFade(info.layout, ReadFadeVar)));
            ShowFade();
        });
        const input = Append(grid, "LineEdit");
        input.Anchors = "2," + String(row);
        input.Content = FormatFadeSeconds(GetLayoutFade(info.layout, ReadFadeVar));
        fadeInputs[info.layout] = input;
        AddButton(grid, 3, row, "SET", "ABE_UI_FdSet_" + String(info.layout), () => {
            const typed = ParseTypedFade(ReadInput(input));
            if (typed === null) { SetStatus("fade: podaj liczbe >= 0"); return; }
            WriteLayoutFade(info.layout, typed);
            ShowFade();
        });
    }

    const zoneRow = FADE_LAYOUTS.length + 5;
    AddSpanLabel(grid, 0, 2, zoneRow, "KOLO BARW: [X] = strefa bez fade przy kolorze (10, 12); decyduje reczna lista, (?) = podpowiedz");
    for (let z = 0; z < zones.length; z++) {
        const zone = zones[z];
        const hint = suggested.indexOf(zone.id) >= 0 ? "  (?) wyglada na kolo barw" : "";
        AddLabel(grid, 0, zoneRow + 1 + z, zone.name + hint);
        AddButton(grid, 1, zoneRow + 1 + z, IsColourFadeIgnored(zone.id, ReadFadeVar) ? "[X]" : "[ ]", "ABE_UI_FdZ_" + String(zone.id), () => {
            WriteColourFadeIgnored(zone.id, !IsColourFadeIgnored(zone.id, ReadFadeVar));
            ShowFade();
        });
    }
    const last = zoneRow + zones.length + 2;
    AddSpanLabel(grid, 0, 2, last, "Layout bez wlasnej wartosci idzie za DOMYSLNYM; 10 bez ustawien = 1 s (jak dotad)");
    AddButton(grid, 0, last + 1, "< BACK", "ABE_UI_FdBack", () => { ShowMain(); });

    shell.page = built.frame;
}

function ShowSections(): void {
    if (shell === null) return;
    ClearPage();
    shell.currentSection = null;

    const built = BuildFrame();
    if (built === null) return;
    const sections = GetSections();
    const grid = built.grid;
    grid.Columns = 5;
    grid.Rows = sections.length + 3;
    /* name takes the rest, the result and the buttons are as wide as their content needs */
    SetColumnWidths(grid, [0, 280, 110, 130, 170]);

    AddLabel(grid, 0, 0, "SECTIONS");
    shell.statusLabel = AddLabel(grid, 0, 1, shell.status);

    for (let i = 0; i < sections.length; i++) {
        const section = sections[i];
        const row = i + 2;

        AddLabel(grid, 0, row, section.category + "  -  " + section.title);
        AddLabel(grid, 1, row, ResultFor(section.id));
        AddButton(grid, 2, row, "RUN", "ABE_UI_Run_" + section.id, () => {
            if (!EnsurePatch()) return;
            SetStatus(section.id + " running...");
            const result = RunSection(section.id, CurrentDiscovery());
            lastResults[section.id] = "RUN " + ResultText(result);
            SetStatus(section.id + " run: " + ResultText(result));
            ShowSections();
        });
        AddButton(grid, 3, row, "VERIFY", "ABE_UI_Verify_" + section.id, () => {
            if (!EnsurePatch()) return;
            const result = VerifySection(section.id, CurrentDiscovery());
            lastResults[section.id] = (result.failed === 0 ? "PASS " : "FAIL ") + ResultText(result);
            SetStatus(section.id + " verify: " + (result.failed === 0 ? "PASS " : "FAIL ") + ResultText(result));
            ShowSections();
        });
        AddButton(grid, 4, row, "DETAILS >", "ABE_UI_Open_" + section.id, () => {
            if (shell !== null) shell.planPreview = null;
            ShowSection(section.id);
        });
    }

    AddButton(grid, 0, sections.length + 2, "< BACK", "ABE_UI_BackMain", () => { ShowMain(); });

    shell.page = built.frame;
}

/* Saves every text/int parameter on the page. Returns false if an int parameter is invalid (it is not saved). */
function SaveTextParams(sectionId: string): boolean {
    if (shell === null) return true;
    let ok = true;
    for (let i = 0; i < shell.textInputs.length; i++) {
        const item = shell.textInputs[i];
        const value = item.input.Content;
        if (typeof value !== "string") continue;
        if (item.kind === "int" && !IsDigits(value)) {
            SetStatus("param " + item.key + ": niepoprawna liczba (" + value + ")");
            ok = false;
            continue;
        }
        SetParamValue(sectionId, item.key, value);
    }
    return ok;
}

function ShowSection(id: string): void {
    if (shell === null) return;
    const section = FindSection(id);
    if (section === null) return;

    ClearPage();
    shell.currentSection = id;

    const built = BuildFrame();
    if (built === null) return;
    const grid = built.grid;

    const preview: string[] = shell.planPreview !== null && shell.planPreview.sectionId === id
        ? shell.planPreview.lines
        : [];
    const previewShown = preview.length > MAX_PREVIEW_LINES ? MAX_PREVIEW_LINES : preview.length;
    const previewRows = preview.length > 0 ? previewShown + (preview.length > MAX_PREVIEW_LINES ? 2 : 1) : 0;

    grid.Columns = 3;
    grid.Rows = section.params.length + 6 + previewRows;
    SetColumnWidths(grid, [0, 220, 220]);

    AddLabel(grid, 0, 0, section.category + "  -  " + section.title);
    shell.statusLabel = AddLabel(grid, 0, 1, shell.status);
    AddLabel(grid, 0, 2, "depends on: " + (section.dependsOn.length > 0 ? section.dependsOn.join(", ") : "-") +
        "   last: " + ResultFor(section.id));

    let row = 3;
    for (let p = 0; p < section.params.length; p++) {
        const definition: ABEParamDef = section.params[p];
        AddLabel(grid, 0, row, definition.label);

        const current = GetParamValue(section.id, definition);
        if (definition.kind === "bool") {
            const button = AddButton(grid, 1, row, current === "1" ? "ON" : "OFF", "ABE_UI_Param_" + section.id + "_" + definition.key, () => {
                const next = GetParamValue(section.id, definition) === "1" ? "0" : "1";
                SetParamValue(section.id, definition.key, next);
                SetStatus(section.id + "." + definition.key + " = " + next);
                ShowSection(section.id);
            });
            button.Text = current === "1" ? "ON" : "OFF";
        } else {
            const input = Append(grid, "LineEdit");
            input.Anchors = "1," + String(row);
            input.Content = current;
            shell.textInputs.push({ key: definition.key, kind: definition.kind, input });
        }
        row++;
    }

    AddButton(grid, 0, row, "PLAN", "ABE_UI_Plan_" + section.id, () => {
        SaveTextParams(section.id);
        if (!EnsurePatch()) return;
        const lines = PlanSection(section.id, CurrentDiscovery());
        for (let i = 0; i < lines.length; i++) Echo("[ABE] PLAN " + section.id + ": " + lines[i]);
        if (shell !== null) shell.planPreview = { sectionId: section.id, lines };
        SetStatus(section.id + " plan: " + (lines.length > 0 ? String(lines.length) + " steps" : "(empty)"));
        ShowSection(section.id);
    });
    AddButton(grid, 1, row, "RUN", "ABE_UI_Run_" + section.id, () => {
        if (!SaveTextParams(section.id)) return;
        if (!EnsurePatch()) return;
        SetStatus(section.id + " running...");
        const result = RunSection(section.id, CurrentDiscovery());
        lastResults[section.id] = "RUN " + ResultText(result);
        SetStatus(section.id + " run: " + ResultText(result));
        ShowSection(section.id);
    });
    AddButton(grid, 2, row, "VERIFY", "ABE_UI_Verify_" + section.id, () => {
        SaveTextParams(section.id);
        if (!EnsurePatch()) return;
        const result = VerifySection(section.id, CurrentDiscovery());
        lastResults[section.id] = (result.failed === 0 ? "PASS " : "FAIL ") + ResultText(result);
        SetStatus(section.id + " verify: " + (result.failed === 0 ? "PASS " : "FAIL ") + ResultText(result));
        ShowSection(section.id);
    });
    row++;

    AddButton(grid, 0, row, "< BACK", "ABE_UI_BackSections", () => {
        SaveTextParams(section.id);
        ShowSections();
    });
    row++;

    /* Plan preview: one label per line (a multi-line Text is not verified in MA3 yet). */
    for (let i = 0; i < previewShown; i++) {
        AddLabel(grid, 0, row, preview[i]);
        row++;
    }
    if (preview.length > MAX_PREVIEW_LINES) {
        AddLabel(grid, 0, row, "... (+" + String(preview.length - MAX_PREVIEW_LINES) + " more)");
    }

    shell.page = built.frame;
}

/* ------------------------------------------------------------------- window */

function CloseShell(): void {
    if (shell === null) return;
    const parent = shell.parent;
    const window = shell.window;
    shell = null;
    DeleteObject(parent, window);
}

export function SetupShellCallbacks(table: any, component: any): void {
    signalTable = table;
    pluginComponent = component;
    signalTable.ABE_ShellClose = () => { CloseShell(); };

    /*
     * Buttons deliver their `Clicked` signal to `PluginComponent`. When the plugin is started WITHOUT the
     * component (e.g. `Plugin "..."` from OSC / the command line) there is no signal path and the buttons do
     * nothing, so say it loudly instead of showing a dead window.
     */
    Echo("[ABE] UI -> signalTable=" + (table === null || table === undefined ? "nil" : "present") +
        " pluginComponent=" + (component === null || component === undefined ? "nil" : "present"));

    /* Read-only probe for a non-blocking status update (level 2 planning): reports what the console provides. */
    Echo("[ABE] UI probe: Timer=" + typeof Timer + " coroutine=" + typeof coroutine);
}

export function ShowShell(discover: () => ABEDiscoveredPatch | null, openGroups: () => void): void {
    Echo("[ABE] UI -> ShowShell (open=" + (shell === null ? "no" : "yes") + ")");
    if (shell !== null) return;

    /*
     * GetFocusDisplay() is nil when the plugin is started without a focused display (e.g. from OSC / the
     * command line through the bridge). Fall back to display 1.
     */
    let display: any = null;
    try { display = GetFocusDisplay(); } catch (err) { display = null; }
    if (display === null || display === undefined) {
        try { display = GetDisplayByIndex(1); } catch (err) { display = null; }
    }
    if (display === null || display === undefined) {
        Echo("[ABE] UI -> no display available, cannot open the ABE shell");
        return;
    }
    const screenOverlay = display.ScreenOverlay;

    if (pluginComponent === null || pluginComponent === undefined) {
        pluginComponent = ResolveComponentFromPool();
        Echo("[ABE] UI -> component from the plugin pool: " +
            (pluginComponent === null || pluginComponent === undefined ? "NOT FOUND" : "found"));
    }

    if (pluginComponent === null || pluginComponent === undefined) {
        Echo("[ABE] UI -> the plugin was started without its component, so the buttons cannot work. " +
            "Start ABE from the plugin pool / a macro on the console, not from OSC.");
        return;
    }

    /* A window left by an earlier run (module state was reset by a reload) has dead callbacks: remove it. */
    for (let n = 0; n < 5; n++) {
        const stale: any = FindChildByName(screenOverlay, OVERLAY_NAME);
        if (stale === null) continue;
        try { DeleteObject(screenOverlay, stale); } catch (err) {}
    }

    const base = Append(screenOverlay, "BaseInput");
    base.Name = OVERLAY_NAME;
    const size = ReadWindowSize();
    base.W = size.w;
    base.H = size.h;
    base.Columns = 1;
    base.Rows = 2;
    base[1][1].SizePolicy = "Fixed";
    base[1][1].Size = String(TITLE_HEIGHT);
    base[1][2].SizePolicy = "Stretch";
    base.AutoClose = "No";
    base.CloseOnEscape = "Yes";

    const title = Append(base, "TitleBar");
    title.Columns = 4;
    title.Rows = 1;
    title.Anchors = "0,0";

    const titleButton = Append(title, "TitleButton");
    titleButton.Anchors = "0,0";
    titleButton.Text = "ABE SHOWFILE";

    const smallerButton = Append(title, "Button");
    smallerButton.Anchors = "1,0";
    smallerButton.Text = "SIZE -";
    smallerButton.PluginComponent = pluginComponent;
    signalTable.ABE_UI_SizeDown = () => { ResizeShell(1 / SIZE_STEP); };
    smallerButton.Clicked = "ABE_UI_SizeDown";

    const largerButton = Append(title, "Button");
    largerButton.Anchors = "2,0";
    largerButton.Text = "SIZE +";
    largerButton.PluginComponent = pluginComponent;
    signalTable.ABE_UI_SizeUp = () => { ResizeShell(SIZE_STEP); };
    largerButton.Clicked = "ABE_UI_SizeUp";

    const closeButton = Append(title, "CloseButton");
    closeButton.Anchors = "3,0";
    closeButton.PluginComponent = pluginComponent;
    closeButton.Clicked = "ABE_ShellClose";

    shell = {
        parent: screenOverlay,
        window: base,
        page: null,
        discovery: null,
        discover,
        statusLabel: null,
        status: "ready",
        openGroups,
        textInputs: [],
        currentSection: null,
        planPreview: null,
    };

    ShowMain();
}
