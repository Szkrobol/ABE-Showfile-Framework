import {
    ABEDiscoveredPatch,
    ABEDiscoveredZone,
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
    backButton: ABEUIObject;
    discovery: ABEDiscoveredPatch;
    config: ABEGroupBuildConfig;
    onConfirm: (config: ABEGroupBuildConfig) => void;
    nameInputs: ABEUIObject[];
    nameEntries: ABEGroupConfigEntry[];
}

let context: GroupConfigContext | null = null;
let signalTable: any = null;
let pluginComponent: any = null;

const WIDTH = 760;
const HEIGHT = 620;
const TITLE_HEIGHT = 60;

function GetZone(zoneId: number): ABEDiscoveredZone | null {
    if (context === null) return null;
    for (let i = 0; i < context.discovery.zones.length; i++) {
        if (context.discovery.zones[i].zone.id === zoneId) return context.discovery.zones[i];
    }
    return null;
}

function GetZoneEntries(zoneId: number): ABEGroupConfigEntry[] {
    const result: ABEGroupConfigEntry[] = [];
    if (context === null) return result;
    for (let i = 0; i < context.config.entries.length; i++) {
        const entry = context.config.entries[i];
        if (entry.zoneId === zoneId) result.push(entry);
    }
    return result;
}

function GetDomainEntries(zoneId: number, domain: number): ABEGroupConfigEntry[] {
    const result: ABEGroupConfigEntry[] = [];
    if (context === null) return result;
    for (let i = 0; i < context.config.entries.length; i++) {
        const entry = context.config.entries[i];
        if (entry.zoneId === zoneId && entry.domain === domain) result.push(entry);
    }
    return result;
}

function GetDomainList(zoneId: number): number[] {
    const result: number[] = [];
    if (context === null) return result;
    for (let i = 0; i < context.config.entries.length; i++) {
        const entry = context.config.entries[i];
        if (entry.zoneId !== zoneId || entry.domain === undefined) continue;
        let exists = false;
        for (let d = 0; d < result.length; d++) if (result[d] === entry.domain) exists = true;
        if (!exists) result.push(entry.domain);
    }
    return result;
}

function GetEnabledCount(zoneId: number): number {
    if (context === null) return 0;
    let count = 0;
    for (let i = 0; i < context.config.entries.length; i++) {
        const entry = context.config.entries[i];
        if (entry.zoneId === zoneId && entry.enabled) count++;
    }
    return count;
}

function GetEnabledDomainCount(zoneId: number, domain: number): number {
    const entries = GetDomainEntries(zoneId, domain);
    let count = 0;
    for (let i = 0; i < entries.length; i++) if (entries[i].enabled) count++;
    return count;
}

function UpdateToggle(entry: ABEGroupConfigEntry, button: ABEUIObject): void {
    entry.enabled = !entry.enabled;
    button.Text = entry.enabled ? "ON" : "OFF";
}

function SaveVisibleNames(): void {
    if (context === null) return;
    for (let i = 0; i < context.nameInputs.length; i++) {
        const value = context.nameInputs[i].Content;
        if (typeof value === "string" && value.trim().length > 0) context.nameEntries[i].name = value;
    }
    context.nameInputs = [];
    context.nameEntries = [];
}

function CloseWindow(): void {
    if (context === null) return;
    DeleteObject(context.parent, context.window);
}

function CloseAll(): void {
    if (context === null) return;
    CloseWindow();
    context = null;
}

function SaveAndBuild(): void {
    if (context === null) return;
    SaveVisibleNames();
    const config = context.config;
    const callback = context.onConfirm;
    SetGroupBuildConfig(config);
    CloseAll();
    callback(config);
}

function MakeBaseWindow(titleText: string): ABEUIObject {
    if (context === null) return GetFocusDisplay().ScreenOverlay;

    const base = Append(context.parent, "BaseInput");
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
    title.Columns = 3;
    title.Rows = 1;
    title.Anchors = "0,0";

    const backButton = Append(title, "Button");
    backButton.Anchors = "0,0";
    backButton.Text = "< BACK";
    backButton.PluginComponent = pluginComponent;

    const titleLabel = Append(title, "TitleButton");
    titleLabel.Anchors = "1,0";
    titleLabel.Text = titleText;

    const closeButton = Append(title, "CloseButton");
    closeButton.Anchors = "2,0";
    closeButton.PluginComponent = pluginComponent;
    closeButton.Clicked = "ABE_GroupConfigCancel";

    const frame = Append(base, "DialogFrame");
    frame.Anchors = { left: 0, right: 0, top: 1, bottom: 1 };
    frame.Columns = 1;
    frame.Rows = 1;
    frame[1][1].SizePolicy = "Stretch";

    context.window = base;
    context.backButton = backButton;
    return base;
}

function AddActionButtons(parent: ABEUIObject, row: number): void {
    const createButton = Append(parent, "Button");
    createButton.Anchors = "0," + String(row);
    createButton.Text = "CREATE GROUPS";
    createButton.PluginComponent = pluginComponent;
    createButton.Clicked = "ABE_GroupConfigCreate";

    const cancelButton = Append(parent, "Button");
    cancelButton.Anchors = "1," + String(row);
    cancelButton.Text = "CANCEL";
    cancelButton.PluginComponent = pluginComponent;
    cancelButton.Clicked = "ABE_GroupConfigCancel";
}

function CreateRootWindow(): void {
    if (context === null) return;
    const base = MakeBaseWindow("ABE GROUP SETUP");
    context.backButton.Text = "CANCEL";
    context.backButton.Clicked = "ABE_GroupConfigCancel";

    const frame = base[1][2];
    const grid = Append(frame, "UILayoutGrid");
    const zones = context.discovery.zones;
    grid.Columns = 3;
    grid.Rows = zones.length + 1;
    grid.Anchors = { left: 0, right: 0, top: 0, bottom: 0 };

    for (let i = 0; i < zones.length; i++) {
        const zone = zones[i];
        const button = Append(grid, "Button");
        button.Anchors = "0," + String(i);
        button.Text = zone.zone.key + "  " + zone.zone.name;
        button.PluginComponent = pluginComponent;
        const signalName = "ABE_GroupZone_" + String(zone.zone.id);
        signalTable[signalName] = () => OpenZone(zone.zone.id);
        button.Clicked = signalName;

        const count = Append(grid, "UIObject");
        count.Anchors = "1," + String(i);
        count.Text = String(zone.fixtures.length) + " FIXTURES";

        const state = Append(grid, "UIObject");
        state.Anchors = "2," + String(i);
        state.Text = String(GetEnabledCount(zone.zone.id)) + " GROUPS ON";
    }
    AddActionButtons(grid, zones.length);
}

function OpenZone(zoneId: number): void {
    if (context === null) return;
    CloseWindow();
    CreateZoneWindow(zoneId);
}

function OpenDomain(zoneId: number, domain: number): void {
    if (context === null) return;
    SaveVisibleNames();
    CloseWindow();
    CreateDomainWindow(zoneId, domain);
}

function BackToZones(): void {
    if (context === null) return;
    SaveVisibleNames();
    CloseWindow();
    CreateRootWindow();
}

function BackToZone(zoneId: number): void {
    if (context === null) return;
    SaveVisibleNames();
    CloseWindow();
    CreateZoneWindow(zoneId);
}

function AddGroupRow(grid: ABEUIObject, row: number, entry: ABEGroupConfigEntry): void {
    if (context === null) return;
    const role = Append(grid, "UIObject");
    role.Anchors = "0," + String(row);
    role.Text = entry.role;

    const toggle = Append(grid, "Button");
    toggle.Anchors = "1," + String(row);
    toggle.Text = entry.enabled ? "ON" : "OFF";
    toggle.PluginComponent = pluginComponent;
    const toggleSignal = "ABE_GroupToggle_" + String(entry.zoneId) + "_" + entry.role + "_" + (entry.domain === undefined ? "G" : String(entry.domain));
    signalTable[toggleSignal] = () => UpdateToggle(entry, toggle);
    toggle.Clicked = toggleSignal;

    const input = Append(grid, "LineEdit");
    input.Anchors = "2," + String(row);
    input.Content = entry.name;
    context.nameInputs.push(input);
    context.nameEntries.push(entry);
}

function CreateZoneWindow(zoneId: number): void {
    if (context === null) return;
    const zone = GetZone(zoneId);
    if (zone === null) return;

    const base = MakeBaseWindow(zone.zone.key + "  " + zone.zone.name);
    const backSignal = "ABE_GroupBackZone_" + String(zoneId);
    signalTable[backSignal] = () => BackToZones();
    context.backButton.Clicked = backSignal;
    context.backButton.Text = "< BACK";

    const frame = base[1][2];
    const grid = Append(frame, "UILayoutGrid");
    const entries = GetZoneEntries(zoneId);
    const domains = GetDomainList(zoneId);
    let directCount = 0;
    for (let i = 0; i < entries.length; i++) if (entries[i].domain === undefined) directCount++;

    grid.Columns = 3;
    grid.Rows = directCount + domains.length + 1;
    grid.Anchors = { left: 0, right: 0, top: 0, bottom: 0 };
    context.nameInputs = [];
    context.nameEntries = [];

    let row = 0;
    for (let i = 0; i < entries.length; i++) {
        if (entries[i].domain !== undefined) continue;
        AddGroupRow(grid, row, entries[i]);
        row++;
    }

    for (let i = 0; i < domains.length; i++) {
        const domain = domains[i];
        const domainEntries = GetDomainEntries(zoneId, domain);
        const button = Append(grid, "Button");
        button.Anchors = "0," + String(row);
        button.Text = "DOMAIN " + String(domain);
        button.PluginComponent = pluginComponent;
        const signalName = "ABE_GroupDomain_" + String(zoneId) + "_" + String(domain);
        signalTable[signalName] = () => OpenDomain(zoneId, domain);
        button.Clicked = signalName;

        const info = Append(grid, "UIObject");
        info.Anchors = "1," + String(row);
        info.Text = String(domainEntries.length) + " GROUPS";

        const enabled = Append(grid, "UIObject");
        enabled.Anchors = "2," + String(row);
        enabled.Text = String(GetEnabledDomainCount(zoneId, domain)) + " ON";
        row++;
    }
    AddActionButtons(grid, row);
}

function CreateDomainWindow(zoneId: number, domain: number): void {
    if (context === null) return;
    const zone = GetZone(zoneId);
    if (zone === null) return;

    const base = MakeBaseWindow(zone.zone.key + "  DOMAIN " + String(domain));
    const backSignal = "ABE_GroupBackDomain_" + String(zoneId) + "_" + String(domain);
    signalTable[backSignal] = () => BackToZone(zoneId);
    context.backButton.Clicked = backSignal;
    context.backButton.Text = "< BACK";

    const frame = base[1][2];
    const grid = Append(frame, "UILayoutGrid");
    const entries = GetDomainEntries(zoneId, domain);
    grid.Columns = 3;
    grid.Rows = entries.length + 1;
    grid.Anchors = { left: 0, right: 0, top: 0, bottom: 0 };
    context.nameInputs = [];
    context.nameEntries = [];

    for (let i = 0; i < entries.length; i++) AddGroupRow(grid, i, entries[i]);
    AddActionButtons(grid, entries.length);
}

export function SetupGroupConfigCallbacks(table: any, component: any): void {
    signalTable = table;
    pluginComponent = component;
    signalTable.ABE_GroupConfigCreate = () => SaveAndBuild();
    signalTable.ABE_GroupConfigCancel = () => CloseAll();
}

export function ShowGroupConfigUI(
    discovery: ABEDiscoveredPatch,
    onConfirm: (config: ABEGroupBuildConfig) => void,
): void {
    if (context !== null) return;
    const display = GetFocusDisplay();
    const screenOverlay = display.ScreenOverlay;
    const config = CreateDefaultGroupBuildConfig(discovery);

    context = {
        parent: screenOverlay,
        window: screenOverlay,
        backButton: screenOverlay,
        discovery,
        config,
        onConfirm,
        nameInputs: [],
        nameEntries: [],
    };

    CreateRootWindow();
}
