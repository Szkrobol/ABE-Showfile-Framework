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

import {
    ReadWindowSize,
} from "../UI/WindowSize";


interface GroupConfigContext {
    parent: ABEUIObject;
    window: ABEUIObject;
    page: ABEUIObject | null;
    config: ABEGroupBuildConfig;
    discovery: ABEDiscoveredPatch;
    nameInputs: ABEUIObject[];
    nameInputIndices: number[];
    toggleButtons: ABEUIObject[];
    positionNameInputs: ABEUIObject[];
    positionFixtureInputs: ABEUIObject[];
    positionToggleButtons: ABEUIObject[];
    positionIndices: number[];
    currentZoneId: number | null;
    onConfirm: (this: void, config: ABEGroupBuildConfig, zoneId: number) => void;
}


let context: GroupConfigContext | null = null;
let signalTable: any = null;
let pluginComponent: any = null;


const TITLE_HEIGHT = 70;


function RoleLabel(entry: ABEGroupConfigEntry): string {
    if (entry.domain !== undefined) {
        return "DOMAIN " + String(entry.domain) + "  " + entry.role;
    }

    return entry.role;
}


function UpdateToggle(index: number): void {
    if (context === null) return;

    const entry = context.config.entries[index];
    entry.enabled = !entry.enabled;

    const localIndex = context.nameInputIndices.indexOf(index);
    if (localIndex >= 0 && localIndex < context.toggleButtons.length) {
        context.toggleButtons[localIndex].Text = entry.enabled ? "ON" : "OFF";
    }
}


function UpdatePositionToggle(index: number): void {
    if (context === null) return;

    const entry = context.config.positionGroups[index];
    entry.enabled = !entry.enabled;

    const localIndex = context.positionIndices.indexOf(index);
    if (localIndex >= 0 && localIndex < context.positionToggleButtons.length) {
        context.positionToggleButtons[localIndex].Text = entry.enabled ? "ON" : "OFF";
    }
}


function ParseFixtureNumbers(value: string): number[] {
    const result: number[] = [];
    const normalized = value.split(",").join("+");
    const parts = normalized.split("+");

    for (let i = 0; i < parts.length; i++) {
        const number = Number(parts[i].trim());
        if (!isNaN(number) && number > 0 && number % 1 === 0) {
            let exists = false;
            for (let j = 0; j < result.length; j++) {
                if (result[j] === number) exists = true;
            }
            if (!exists) result.push(number);
        }
    }

    return result;
}


function SaveAndBuild(): void {
    if (context === null) return;
    if (context.currentZoneId === null) return;

    const zoneId = context.currentZoneId;

    for (let i = 0; i < context.nameInputs.length; i++) {
        const value = context.nameInputs[i].Content;
        const configIndex = context.nameInputIndices[i];
        if (typeof value === "string" && value.trim().length > 0) {
            context.config.entries[configIndex].name = value;
        }
    }

    for (let i = 0; i < context.positionNameInputs.length; i++) {
        const index = context.positionIndices[i];
        const nameValue = context.positionNameInputs[i].Content;
        const fixtureValue = context.positionFixtureInputs[i].Content;

        if (typeof nameValue === "string" && nameValue.trim().length > 0) {
            context.config.positionGroups[index].name = nameValue;
        }

        if (typeof fixtureValue === "string") {
            context.config.positionGroups[index].fixtureNumbers =
                ParseFixtureNumbers(fixtureValue);
        }
    }

    const config = context.config;
    const callback = context.onConfirm;

    SetGroupBuildConfig(config);
    callback(config, zoneId);
    ShowZoneSelector();
}


function Cancel(): void {
    if (context === null) return;

    const parent = context.parent;
    const window = context.window;

    DeleteObject(parent, window);
    context = null;
}


function ClearPage(): void {
    if (context === null) return;
    if (context.page === null) return;

    const page = context.page;
    DeleteObject(context.window, page);

    context.page = null;
    context.nameInputs = [];
    context.nameInputIndices = [];
    context.toggleButtons = [];
    context.positionNameInputs = [];
    context.positionFixtureInputs = [];
    context.positionToggleButtons = [];
    context.positionIndices = [];
}


function ShowZonePage(zoneId: number): void {
    if (context === null) return;

    ClearPage();
    context.currentZoneId = zoneId;

    const frame = Append(context.window, "DialogFrame");
    frame.Anchors = { left: 0, right: 0, top: 1, bottom: 1 };
    frame.Columns = 1;
    frame.Rows = 1;
    frame[1][1].SizePolicy = "Stretch";

    const scrollContainer = Append(frame, "ScrollContainer");
    scrollContainer.Anchors = { left: 0, right: 0, top: 0, bottom: 0 };

    const scrollBox = Append(scrollContainer, "ScrollBox");
    scrollBox.Anchors = { left: 0, right: 0, top: 0, bottom: 0 };

    const entries: number[] = [];
    for (let i = 0; i < context.config.entries.length; i++) {
        if (context.config.entries[i].zoneId === zoneId) entries.push(i);
    }

    const positionEntries: number[] = [];
    for (let i = 0; i < context.config.positionGroups.length; i++) {
        if (context.config.positionGroups[i].zoneId === zoneId) positionEntries.push(i);
    }

    const sectionRows = 1 + entries.length + 1 + 1 + positionEntries.length + 1 + 1;
    const grid = Append(scrollBox, "UILayoutGrid");
    grid.Columns = 3;
    grid.Rows = sectionRows;
    grid.Anchors = { left: 0, right: 0, top: 0, bottom: 0 };

    const groupHeader = Append(grid, "UIObject");
    groupHeader.Anchors = "0,0";
    groupHeader.Text = "GROUP";

    const enabledHeader = Append(grid, "UIObject");
    enabledHeader.Anchors = "1,0";
    enabledHeader.Text = "BUILD";

    const nameHeader = Append(grid, "UIObject");
    nameHeader.Anchors = "2,0";
    nameHeader.Text = "NAME";

    const nameInputs: ABEUIObject[] = [];
    const nameInputIndices: number[] = [];
    const toggleButtons: ABEUIObject[] = [];

    for (let i = 0; i < entries.length; i++) {
        const configIndex = entries[i];
        const entry = context.config.entries[configIndex];
        const row = i + 1;

        const roleLabel = Append(grid, "UIObject");
        roleLabel.Anchors = "0," + String(row);
        roleLabel.Text = RoleLabel(entry);

        const toggle = Append(grid, "Button");
        toggle.Anchors = "1," + String(row);
        toggle.Text = entry.enabled ? "ON" : "OFF";
        toggle.PluginComponent = pluginComponent;

        const signalName = "ABE_GroupToggle_" + String(configIndex);
        signalTable[signalName] = () => { UpdateToggle(configIndex); };
        toggle.Clicked = signalName;
        toggleButtons.push(toggle);

        const input = Append(grid, "LineEdit");
        input.Anchors = "2," + String(row);
        input.Content = entry.name;
        nameInputs.push(input);
        nameInputIndices.push(configIndex);
    }

    let row = entries.length + 1;

    const positionSection = Append(grid, "UIObject");
    positionSection.Anchors = "0," + String(row);
    positionSection.Text = "POSITION GROUPS (custom fixture subsets)";
    row++;

    const positionNameHeader = Append(grid, "UIObject");
    positionNameHeader.Anchors = "0," + String(row);
    positionNameHeader.Text = "POSITION NAME";
    const positionFixtureHeader = Append(grid, "UIObject");
    positionFixtureHeader.Anchors = "1," + String(row);
    positionFixtureHeader.Text = "FIXTURES";
    const positionBuildHeader = Append(grid, "UIObject");
    positionBuildHeader.Anchors = "2," + String(row);
    positionBuildHeader.Text = "BUILD";
    row++;

    const positionNameInputs: ABEUIObject[] = [];
    const positionFixtureInputs: ABEUIObject[] = [];
    const positionToggleButtons: ABEUIObject[] = [];
    const positionIndices: number[] = [];

    for (let i = 0; i < positionEntries.length; i++) {
        const index = positionEntries[i];
        const entry = context.config.positionGroups[index];

        const nameInput = Append(grid, "LineEdit");
        nameInput.Anchors = "0," + String(row);
        nameInput.Content = entry.name;
        positionNameInputs.push(nameInput);

        const fixtureInput = Append(grid, "LineEdit");
        fixtureInput.Anchors = "1," + String(row);
        fixtureInput.Content = entry.fixtureNumbers.length > 0
            ? entry.fixtureNumbers.join(" + ")
            : "e.g. 1001 + 1003";
        positionFixtureInputs.push(fixtureInput);

        const toggle = Append(grid, "Button");
        toggle.Anchors = "2," + String(row);
        toggle.Text = entry.enabled ? "ON" : "OFF";
        toggle.PluginComponent = pluginComponent;

        const signalName = "ABE_PositionGroupToggle_" + String(index);
        signalTable[signalName] = () => { UpdatePositionToggle(index); };
        toggle.Clicked = signalName;

        positionToggleButtons.push(toggle);
        positionIndices.push(index);
        row++;
    }

    const actionRow = row;

    const backButton = Append(grid, "Button");
    backButton.Anchors = "0," + String(actionRow);
    backButton.Text = "< BACK";
    backButton.PluginComponent = pluginComponent;
    backButton.Clicked = "ABE_GroupConfigBack";

    const createButton = Append(grid, "Button");
    createButton.Anchors = "1," + String(actionRow);
    createButton.Text = "CREATE GROUPS";
    createButton.PluginComponent = pluginComponent;
    createButton.Clicked = "ABE_GroupConfigCreate";

    const cancelButton = Append(grid, "Button");
    cancelButton.Anchors = "2," + String(actionRow);
    cancelButton.Text = "CANCEL";
    cancelButton.PluginComponent = pluginComponent;
    cancelButton.Clicked = "ABE_GroupConfigCancel";

    context.page = frame;
    context.nameInputs = nameInputs;
    context.nameInputIndices = nameInputIndices;
    context.toggleButtons = toggleButtons;
    context.positionNameInputs = positionNameInputs;
    context.positionFixtureInputs = positionFixtureInputs;
    context.positionToggleButtons = positionToggleButtons;
    context.positionIndices = positionIndices;
}


function ShowZoneSelector(): void {
    if (context === null) return;

    ClearPage();
    context.currentZoneId = null;

    const frame = Append(context.window, "DialogFrame");
    frame.Anchors = { left: 0, right: 0, top: 1, bottom: 1 };
    frame.Columns = 1;
    frame.Rows = 1;
    frame[1][1].SizePolicy = "Stretch";

    const scrollContainer = Append(frame, "ScrollContainer");
    scrollContainer.Anchors = { left: 0, right: 0, top: 0, bottom: 0 };

    const scrollBox = Append(scrollContainer, "ScrollBox");
    scrollBox.Anchors = { left: 0, right: 0, top: 0, bottom: 0 };

    const zones = context.discovery.zones;
    const grid = Append(scrollBox, "UILayoutGrid");
    grid.Columns = 1;
    grid.Rows = zones.length + 1;
    grid.Anchors = { left: 0, right: 0, top: 0, bottom: 0 };

    const header = Append(grid, "UIObject");
    header.Anchors = "0,0";
    header.Text = "SELECT FIXTURE TYPE";

    for (let i = 0; i < zones.length; i++) {
        const zone = zones[i].zone;
        const button = Append(grid, "Button");
        button.Anchors = "0," + String(i + 1);
        button.Text =
            "Z" + String(zone.id).padStart(2, "0") +
            "   " + zone.name + "   >";
        button.PluginComponent = pluginComponent;

        const signalName = "ABE_GroupConfigZone_" + String(zone.id);
        signalTable[signalName] = () => { ShowZonePage(zone.id); };
        button.Clicked = signalName;
    }

    context.page = frame;
}


export function SetupGroupConfigCallbacks(
    table: any,
    component: any,
): void {
    signalTable = table;
    pluginComponent = component;

    signalTable.ABE_GroupConfigCreate = () => { SaveAndBuild(); };
    signalTable.ABE_GroupConfigCancel = () => { Cancel(); };
    signalTable.ABE_GroupConfigBack = () => { ShowZoneSelector(); };
}


export function ShowGroupConfigUI(
    discovery: ABEDiscoveredPatch,
    onConfirm: (this: void, config: ABEGroupBuildConfig, zoneId: number) => void,
): void {
    if (context !== null) return;

    const display = GetFocusDisplay();
    const screenOverlay = display.ScreenOverlay;
    const config = CreateDefaultGroupBuildConfig(discovery);

    const base = Append(screenOverlay, "BaseInput");
    base.Name = "ABE_GROUP_CONFIG";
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

    context = {
        parent: screenOverlay,
        window: base,
        page: null,
        config,
        discovery,
        nameInputs: [],
        nameInputIndices: [],
        toggleButtons: [],
        positionNameInputs: [],
        positionFixtureInputs: [],
        positionToggleButtons: [],
        positionIndices: [],
        currentZoneId: null,
        onConfirm,
    };

    ShowZoneSelector();
}
