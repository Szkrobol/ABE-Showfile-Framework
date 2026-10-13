import { ABEDiscoveredPatch } from "../Fixtures/Discovery";
import { ABEUIObject } from "../Core/UI/Types";
import { Append } from "../Core/UI/Builder";
import { DeleteObject } from "../Core/UI/Object";
import { FindChildByName } from "../Core/PoolRead";
import { FindSection, GetSections, PlanSection, RunAll, RunSection, VerifyAll, VerifySection } from "../Sections/Registry";
import { GetParamValue, SetParamValue } from "../Sections/Params";
import { ABEParamDef, ABESectionResult, ABESectionRunRecord } from "../Sections/Types";

/*
 * ABE GUI shell (level 1): a stack-less page switcher built on the same overlay pattern as Groups/ConfigUI.ts.
 *   main      - Build everything / Verify everything / Sections / Zones & groups / Close
 *   sections  - one row per registered section: RUN | VERIFY | DETAILS
 *   section   - parameters of one section + PLAN | RUN | VERIFY
 * Everything it can do is a registered section (Sections/Registry.ts), so new engines show up here without UI code.
 */

interface ShellContext {
    parent: ABEUIObject;
    window: ABEUIObject;
    page: ABEUIObject | null;
    discovery: ABEDiscoveredPatch;
    statusLabel: ABEUIObject | null;
    status: string;
    openGroups: () => void;
    textInputs: { key: string; input: ABEUIObject }[];
    currentSection: string | null;
}

let shell: ShellContext | null = null;
let signalTable: any = null;
let pluginComponent: any = null;

const WIDTH = 1100;
const HEIGHT = 800;
const TITLE_HEIGHT = 70;
const OVERLAY_NAME = "ABE_SHELL";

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

function AddLabel(grid: ABEUIObject, column: number, row: number, text: string): ABEUIObject {
    const label = Append(grid, "UIObject");
    label.Anchors = String(column) + "," + String(row);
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
    grid.Rows = 7;

    AddLabel(grid, 0, 0, "ABE SHOWFILE  -  " + String(GetSections().length) + " sections");
    shell.statusLabel = AddLabel(grid, 0, 1, shell.status);

    AddButton(grid, 0, 2, "BUILD EVERYTHING", "ABE_UI_BuildAll", () => {
        SetStatus("BUILD ALL running...");
        const records = RunAll(shell !== null ? shell.discovery : ({ zones: [], totalSubfixtures: 0 } as any));
        SetStatus("BUILD ALL done: " + SummaryText(records));
    });
    AddButton(grid, 0, 3, "VERIFY EVERYTHING", "ABE_UI_VerifyAll", () => {
        SetStatus("VERIFY ALL running...");
        const records = VerifyAll(shell !== null ? shell.discovery : ({ zones: [], totalSubfixtures: 0 } as any));
        let failed = 0;
        for (let i = 0; i < records.length; i++) failed += records[i].result.failed;
        SetStatus("VERIFY ALL " + (failed === 0 ? "PASS" : "FAIL") + ": " + SummaryText(records));
    });
    AddButton(grid, 0, 4, "SECTIONS >", "ABE_UI_Sections", () => { ShowSections(); });
    AddButton(grid, 0, 5, "ZONES & GROUPS >", "ABE_UI_Groups", () => {
        if (shell !== null) shell.openGroups();
    });
    AddButton(grid, 0, 6, "CLOSE", "ABE_UI_Close", () => { CloseShell(); });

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
    grid.Columns = 4;
    grid.Rows = sections.length + 3;

    AddLabel(grid, 0, 0, "SECTIONS");
    shell.statusLabel = AddLabel(grid, 0, 1, shell.status);

    for (let i = 0; i < sections.length; i++) {
        const section = sections[i];
        const row = i + 2;

        AddLabel(grid, 0, row, section.category + "  -  " + section.title);
        AddButton(grid, 1, row, "RUN", "ABE_UI_Run_" + section.id, () => {
            SetStatus(section.id + " running...");
            const result = RunSection(section.id, shell !== null ? shell.discovery : ({ zones: [], totalSubfixtures: 0 } as any));
            SetStatus(section.id + " run: " + ResultText(result));
        });
        AddButton(grid, 2, row, "VERIFY", "ABE_UI_Verify_" + section.id, () => {
            const result = VerifySection(section.id, shell !== null ? shell.discovery : ({ zones: [], totalSubfixtures: 0 } as any));
            SetStatus(section.id + " verify: " + (result.failed === 0 ? "PASS " : "FAIL ") + ResultText(result));
        });
        AddButton(grid, 3, row, "DETAILS >", "ABE_UI_Open_" + section.id, () => { ShowSection(section.id); });
    }

    AddButton(grid, 0, sections.length + 2, "< BACK", "ABE_UI_BackMain", () => { ShowMain(); });

    shell.page = built.frame;
}

function SaveTextParams(sectionId: string): void {
    if (shell === null) return;
    for (let i = 0; i < shell.textInputs.length; i++) {
        const value = shell.textInputs[i].input.Content;
        if (typeof value === "string") SetParamValue(sectionId, shell.textInputs[i].key, value);
    }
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
    grid.Columns = 3;
    grid.Rows = section.params.length + 6;

    AddLabel(grid, 0, 0, section.category + "  -  " + section.title);
    shell.statusLabel = AddLabel(grid, 0, 1, shell.status);
    AddLabel(grid, 0, 2, "depends on: " + (section.dependsOn.length > 0 ? section.dependsOn.join(", ") : "-"));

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
            shell.textInputs.push({ key: definition.key, input });
        }
        row++;
    }

    AddButton(grid, 0, row, "PLAN", "ABE_UI_Plan_" + section.id, () => {
        const lines = PlanSection(section.id, shell !== null ? shell.discovery : ({ zones: [], totalSubfixtures: 0 } as any));
        for (let i = 0; i < lines.length; i++) Echo("[ABE] PLAN " + section.id + ": " + lines[i]);
        SetStatus(section.id + " plan: " + (lines.length > 0 ? lines[0] : "(empty)"));
    });
    AddButton(grid, 1, row, "RUN", "ABE_UI_Run_" + section.id, () => {
        SaveTextParams(section.id);
        SetStatus(section.id + " running...");
        const result = RunSection(section.id, shell !== null ? shell.discovery : ({ zones: [], totalSubfixtures: 0 } as any));
        SetStatus(section.id + " run: " + ResultText(result));
    });
    AddButton(grid, 2, row, "VERIFY", "ABE_UI_Verify_" + section.id, () => {
        const result = VerifySection(section.id, shell !== null ? shell.discovery : ({ zones: [], totalSubfixtures: 0 } as any));
        SetStatus(section.id + " verify: " + (result.failed === 0 ? "PASS " : "FAIL ") + ResultText(result));
    });
    row++;

    AddButton(grid, 0, row, "< BACK", "ABE_UI_BackSections", () => { ShowSections(); });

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
}

export function ShowShell(discovery: ABEDiscoveredPatch, openGroups: () => void): void {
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
    base.W = WIDTH;
    base.H = HEIGHT;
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
    titleButton.Text = "ABE SHOWFILE";

    const closeButton = Append(title, "CloseButton");
    closeButton.Anchors = "1,0";
    closeButton.PluginComponent = pluginComponent;
    closeButton.Clicked = "ABE_ShellClose";

    shell = {
        parent: screenOverlay,
        window: base,
        page: null,
        discovery,
        statusLabel: null,
        status: "ready",
        openGroups,
        textInputs: [],
        currentSection: null,
    };

    ShowMain();
}
