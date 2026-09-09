import {
    ABEDiscoveredPatch,
} from "../Fixtures/Discovery";

import {
    ABEUIObject,
} from "../Core/UI/Types";

import {
    Append,
} from "../Core/UI/Builder";

import {
    DeleteObject,
} from "../Core/UI/Object";

import {
    ABEGroupBuildConfig,
    ABEGroupConfigEntry,
    CreateDefaultGroupBuildConfig,
    SetGroupBuildConfig,
} from "./Config";


interface GroupConfigContext {
    parent: ABEUIObject;
    window: ABEUIObject;
    config: ABEGroupBuildConfig;
    nameInputs: ABEUIObject[];
    toggleButtons: ABEUIObject[];
    onConfirm: (config: ABEGroupBuildConfig) => void;
}


let context: GroupConfigContext | null = null;
let signalTable: any = null;
let pluginComponent: any = null;


const WIDTH = 900;
const HEIGHT = 800;
const TITLE_HEIGHT = 60;


function RoleLabel(entry: ABEGroupConfigEntry): string {
    if (entry.domain !== undefined) {
        return "D" + String(entry.domain) + "  " + entry.role;
    }

    return entry.role;
}


function UpdateToggle(
    index: number,
): void {
    if (context === null) return;

    const entry = context.config.entries[index];
    entry.enabled = !entry.enabled;

    context.toggleButtons[index].Text =
        entry.enabled ? "ON" : "OFF";
}


function SaveAndBuild(): void {
    if (context === null) return;

    for (let i = 0; i < context.config.entries.length; i++) {
        const value = context.nameInputs[i].Content;

        if (typeof value === "string" && value.trim().length > 0) {
            context.config.entries[i].name = value;
        }
    }

    const config = context.config;
    const callback = context.onConfirm;
    const parent = context.parent;
    const window = context.window;

    SetGroupBuildConfig(config);

    DeleteObject(parent, window);
    context = null;

    callback(config);
}


function Cancel(): void {
    if (context === null) return;

    const parent = context.parent;
    const window = context.window;

    DeleteObject(parent, window);
    context = null;
}


export function SetupGroupConfigCallbacks(
    table: any,
    component: any,
): void {
    signalTable = table;
    pluginComponent = component;

    signalTable.ABE_GroupConfigCreate = () => {
        SaveAndBuild();
    };

    signalTable.ABE_GroupConfigCancel = () => {
        Cancel();
    };
}


function AddSectionHeader(
    grid: ABEUIObject,
    row: number,
    text: string,
): void {
    const header = Append(grid, "UIObject");
    header.Anchors = "0," + String(row);
    header.Text = "=== " + text + " ===";

    const info = Append(grid, "UIObject");
    info.Anchors = "1," + String(row);
    info.Text = "";

    const build = Append(grid, "UIObject");
    build.Anchors = "2," + String(row);
    build.Text = "";

    const name = Append(grid, "UIObject");
    name.Anchors = "3," + String(row);
    name.Text = "";
}


function AddGroupRow(
    grid: ABEUIObject,
    row: number,
    entry: ABEGroupConfigEntry,
    index: number,
): void {
    if (context === null) return;

    const role = Append(grid, "UIObject");
    role.Anchors = "0," + String(row);
    role.Text = RoleLabel(entry);

    const toggle = Append(grid, "Button");
    toggle.Anchors = "1," + String(row);
    toggle.Text = entry.enabled ? "ON" : "OFF";
    toggle.PluginComponent = pluginComponent;

    const signalName = "ABE_GroupToggle_" + String(index);
    signalTable[signalName] = () => {
        UpdateToggle(index);
    };
    toggle.Clicked = signalName;
    context.toggleButtons[index] = toggle;

    const input = Append(grid, "LineEdit");
    input.Anchors = "2," + String(row);
    input.Content = entry.name;
    input.Name = "ABE_GroupName_" + String(index);
    context.nameInputs[index] = input;

    const number = Append(grid, "UIObject");
    number.Anchors = "3," + String(row);
    number.Text = "ZONE " + String(entry.zoneId) +
        (entry.domain === undefined ? "" : "  D" + String(entry.domain));
}


export function ShowGroupConfigUI(
    discovery: ABEDiscoveredPatch,
    onConfirm: (config: ABEGroupBuildConfig) => void,
): void {
    if (context !== null) return;

    const display = GetFocusDisplay();
    const screenOverlay = display.ScreenOverlay;
    const config = CreateDefaultGroupBuildConfig(discovery);

    const base = Append(screenOverlay, "BaseInput");
    base.Name = "ABE_GROUP_CONFIG";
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
    titleButton.Text = "ABE GROUP SETUP";

    const closeButton = Append(title, "CloseButton");
    closeButton.Anchors = "1,0";
    closeButton.PluginComponent = pluginComponent;
    closeButton.Clicked = "ABE_GroupConfigCancel";

    const frame = Append(base, "DialogFrame");
    frame.Anchors = { left: 0, right: 0, top: 1, bottom: 1 };
    frame.Columns = 1;
    frame.Rows = 1;
    frame[1][1].SizePolicy = "Stretch";

    const scrollContainer = Append(frame, "ScrollContainer");
    scrollContainer.Anchors = { left: 0, right: 0, top: 0, bottom: 0 };

    const scrollBox = Append(scrollContainer, "ScrollBox");
    scrollBox.Anchors = { left: 0, right: 0, top: 0, bottom: 0 };

    const grid = Append(scrollBox, "UILayoutGrid");
    grid.Columns = 4;

    let rows = 1;
    let previousZone = -1;
    let previousDomain: number | undefined = undefined;

    for (let i = 0; i < config.entries.length; i++) {
        const entry = config.entries[i];

        if (entry.zoneId !== previousZone) {
            rows++;
            previousZone = entry.zoneId;
            previousDomain = undefined;
        }

        if (
            entry.domain !== undefined &&
            entry.domain !== previousDomain
        ) {
            rows++;
            previousDomain = entry.domain;
        }

        rows++;
    }

    rows++;
    grid.Rows = rows;
    grid.Anchors = { left: 0, right: 0, top: 0, bottom: 0 };

    const groupHeader = Append(grid, "UIObject");
    groupHeader.Anchors = "0,0";
    groupHeader.Text = "GROUP";

    const buildHeader = Append(grid, "UIObject");
    buildHeader.Anchors = "1,0";
    buildHeader.Text = "BUILD";

    const nameHeader = Append(grid, "UIObject");
    nameHeader.Anchors = "2,0";
    nameHeader.Text = "NAME";

    const idHeader = Append(grid, "UIObject");
    idHeader.Anchors = "3,0";
    idHeader.Text = "ZONE / DOMAIN";

    const nameInputs: ABEUIObject[] = [];
    const toggleButtons: ABEUIObject[] = [];

    context = {
        parent: screenOverlay,
        window: base,
        config,
        nameInputs,
        toggleButtons,
        onConfirm,
    };

    let row = 1;
    previousZone = -1;
    previousDomain = undefined;

    for (let i = 0; i < config.entries.length; i++) {
        const entry = config.entries[i];

        if (entry.zoneId !== previousZone) {
            AddSectionHeader(
                grid,
                row,
                "ZONE " + String(entry.zoneId),
            );
            row++;
            previousZone = entry.zoneId;
            previousDomain = undefined;
        }

        if (
            entry.domain !== undefined &&
            entry.domain !== previousDomain
        ) {
            AddSectionHeader(
                grid,
                row,
                "PIXEL DOMAIN " + String(entry.domain),
            );
            row++;
            previousDomain = entry.domain;
        }

        AddGroupRow(grid, row, entry, i);
        row++;
    }

    const createButton = Append(grid, "Button");
    createButton.Anchors = "1," + String(row);
    createButton.Text = "CREATE GROUPS";
    createButton.PluginComponent = pluginComponent;
    createButton.Clicked = "ABE_GroupConfigCreate";

    const cancelButton = Append(grid, "Button");
    cancelButton.Anchors = "2," + String(row);
    cancelButton.Text = "CANCEL";
    cancelButton.PluginComponent = pluginComponent;
    cancelButton.Clicked = "ABE_GroupConfigCancel";
}
