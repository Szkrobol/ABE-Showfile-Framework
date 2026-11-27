import {
    ABEZone,
    LoadZones,
    SetZoneName,
    ResetZoneName,
    AddZone,
    RemoveLastZone,
} from "./Zones";

import {
    GetPatchContext,
    FindGroupingFixture,
    GetPatchedFixtureName,
} from "../Fixtures/Patch";

import {
    ABEUIObject,
} from "./UI/Types";

import {
    Append,
} from "./UI/Builder";

import {
    DeleteObject,
} from "./UI/Object";


interface ABEConfigContext {
    display: ABEUIObject;
    parent: ABEUIObject;
    window: ABEUIObject;
    inputs: ABEUIObject[];
    zones: ABEZone[];
}


let configContext:
    ABEConfigContext | null = null;


let signalTable: any = null;
let pluginComponent: any = null;


const CONFIG_WIDTH = 700;
const CONFIG_TITLE_HEIGHT = 60;
const CONFIG_ZONE_ROW_HEIGHT = 45;
const CONFIG_BUTTON_ROW_HEIGHT = 50;


function GetConfigHeight(
    zoneCount: number,
): number {

    return (
        CONFIG_TITLE_HEIGHT +
        (
            zoneCount *
            CONFIG_ZONE_ROW_HEIGHT
        ) +
        CONFIG_BUTTON_ROW_HEIGHT +
        CONFIG_BUTTON_ROW_HEIGHT
    );
}


function GetPatchZoneName(
    zone: ABEZone,
): string | null {

    const context =
        GetPatchContext();

    if (context === null) {
        return null;
    }


    const grouping =
        FindGroupingFixture(
            context.fixtures,
            zone.start,
        );


    if (grouping === null) {
        return null;
    }


    return GetPatchedFixtureName(
        grouping,
    );
}


function GetResetSignalName(
    zone: ABEZone,
): string {

    return (
        "ResetZoneName_" +
        zone.key
    );
}


function ResetZoneUI(
    zone: ABEZone,
): void {

    if (
        configContext === null
    ) {
        return;
    }


    ResetZoneName(
        zone,
    );


    const patchName =
        GetPatchZoneName(
            zone,
        );


    const inputIndex =
        zone.id - 1;


    const input =
        configContext.inputs[
            inputIndex
        ];


    if (
        patchName !== null
    ) {

        input.Content =
            patchName;

        return;
    }


    /*
     * If the grouping does not exist
     * in the patch, fall back to the
     * normal default zone name.
     */

    const zones =
        LoadZones();


    for (
        let i = 0;
        i < zones.length;
        i++
    ) {

        if (
            zones[i].id === zone.id
        ) {

            input.Content =
                zones[i].name;

            return;
        }
    }


    input.Content =
        "ZONE " +
        String(zone.id);
}


export function SetupConfigCallbacks(
    table: any,
    component: any,
): void {

    signalTable = table;
    pluginComponent = component;


    signalTable.SaveConfigUI = () => {
        SaveConfigUI();
    };


    signalTable.CancelConfigUI = () => {
        CloseConfigUI();
    };


    signalTable.CloseConfigUI = () => {
        CloseConfigUI();
    };


    signalTable.AddZone = () => {
        AddZoneUI();
    };


    signalTable.RemoveZone = () => {
        RemoveZoneUI();
    };
}


function CreateConfigWindow():
    ABEConfigContext {

    const display =
        GetFocusDisplay();


    const screenOverlay =
        display.ScreenOverlay;


    const zones =
        LoadZones();


    const baseInput =
        Append(
            screenOverlay,
            "BaseInput",
        );


    baseInput.Name =
        "ABE_CONFIG";


    baseInput.W =
        CONFIG_WIDTH;


    baseInput.H =
        GetConfigHeight(
            zones.length,
        );


    baseInput.Columns = 1;
    baseInput.Rows = 2;


    baseInput[1][1].SizePolicy =
        "Fixed";


    baseInput[1][1].Size =
        String(
            CONFIG_TITLE_HEIGHT,
        );


    baseInput[1][2].SizePolicy =
        "Stretch";


    baseInput.AutoClose =
        "No";


    baseInput.CloseOnEscape =
        "Yes";


    const titleBar =
        Append(
            baseInput,
            "TitleBar",
        );


    titleBar.Columns = 2;
    titleBar.Rows = 1;


    titleBar.Anchors =
        "0,0";


    const titleButton =
        Append(
            titleBar,
            "TitleButton",
        );


    titleButton.Anchors =
        "0,0";


    titleButton.Text =
        "ABE CONFIG";


    const closeButton =
        Append(
            titleBar,
            "CloseButton",
        );


    closeButton.Anchors =
        "1,0";


    closeButton.PluginComponent =
        pluginComponent;


    closeButton.Clicked =
        "CloseConfigUI";


    const dialogFrame =
        Append(
            baseInput,
            "DialogFrame",
        );


    dialogFrame.Anchors = {
        left: 0,
        right: 0,
        top: 1,
        bottom: 1,
    };


    dialogFrame.Columns = 1;
    dialogFrame.Rows = 1;


    dialogFrame[1][1].SizePolicy =
        "Stretch";


    const grid =
        Append(
            dialogFrame,
            "UILayoutGrid",
        );


    /*
     * Columns:
     *
     * 0 = zone
     * 1 = name
     * 2 = reset
     */

    grid.Columns = 3;


    grid.Rows =
        zones.length + 2;


    grid.Anchors = {
        left: 0,
        right: 0,
        top: 0,
        bottom: 0,
    };


    const inputs:
        ABEUIObject[] = [];


    for (
        let i = 0;
        i < zones.length;
        i++
    ) {

        const zone =
            zones[i];


        const label =
            Append(
                grid,
                "UIObject",
            );


        label.Anchors =
            "0," + i;


        label.Text =
            zone.key;


        label.TextAlignmentH =
            "Left";


        label.TextAlignmentV =
            "Centre";


        const input =
            Append(
                grid,
                "LineEdit",
            );


        input.Anchors =
            "1," + i;


        input.Content =
            zone.name;


        input.Name =
            zone.key +
            "_NameInput";


        inputs.push(
            input,
        );


        /*
         * Register a separate callback
         * for every zone.
         */

        const resetSignalName =
            GetResetSignalName(
                zone,
            );


        signalTable[
            resetSignalName
        ] = () => {

            ResetZoneUI(
                zone,
            );
        };


        const resetButton =
            Append(
                grid,
                "Button",
            );


        resetButton.Anchors =
            "2," + i;


        resetButton.Text =
            "PATCH NAME";


        resetButton.PluginComponent =
            pluginComponent;


        resetButton.Clicked =
            resetSignalName;
    }


    const addButtonRow =
        zones.length;


    const addButton =
        Append(
            grid,
            "Button",
        );


    addButton.Anchors =
        "0," +
        addButtonRow;


    addButton.Text =
        "+ ADD ZONE";


    addButton.PluginComponent =
        pluginComponent;


    addButton.Clicked =
        "AddZone";


    const removeButton =
        Append(
            grid,
            "Button",
        );


    removeButton.Anchors =
        "1," +
        addButtonRow;


    removeButton.Text =
        "- REMOVE LAST";


    removeButton.PluginComponent =
        pluginComponent;


    removeButton.Clicked =
        "RemoveZone";


    const saveButtonRow =
        zones.length + 1;


    const saveButton =
        Append(
            grid,
            "Button",
        );


    saveButton.Anchors =
        "0," +
        saveButtonRow;


    saveButton.Text =
        "SAVE";


    saveButton.PluginComponent =
        pluginComponent;


    saveButton.Clicked =
        "SaveConfigUI";


    const cancelButton =
        Append(
            grid,
            "Button",
        );


    cancelButton.Anchors =
        "1," +
        saveButtonRow;


    cancelButton.Text =
        "CANCEL";


    cancelButton.PluginComponent =
        pluginComponent;


    cancelButton.Clicked =
        "CancelConfigUI";


    const context:
        ABEConfigContext = {

        display,

        parent:
            screenOverlay,

        window:
            baseInput,

        inputs,

        zones,
    };


    configContext =
        context;


    return context;
}


export function ShowConfigUI(): void {

    if (
        configContext !== null
    ) {

        return;
    }


    CreateConfigWindow();
}


export function SaveConfigUI(): void {

    if (
        configContext === null
    ) {

        return;
    }


    for (
        let i = 0;
        i < configContext.zones.length;
        i++
    ) {

        const zone =
            configContext.zones[i];


        const input =
            configContext.inputs[i];


        const value =
            input.Content;


        if (
            typeof value === "string" &&
            value.trim().length > 0
        ) {

            SetZoneName(
                zone,
                value,
            );
        }
    }


    const parent =
        configContext.parent;


    const window =
        configContext.window;


    DeleteObject(
        parent,
        window,
    );


    configContext =
        null;
}


export function AddZoneUI(): void {

    if (
        configContext === null
    ) {

        return;
    }


    SaveConfigUI();


    AddZone();


    ShowConfigUI();
}


export function RemoveZoneUI(): void {

    if (
        configContext === null
    ) {

        return;
    }


    SaveConfigUI();


    RemoveLastZone();


    ShowConfigUI();
}


export function CloseConfigUI(): void {

    if (
        configContext === null
    ) {

        return;
    }


    const parent =
        configContext.parent;


    const window =
        configContext.window;


    DeleteObject(
        parent,
        window,
    );


    configContext =
        null;
}