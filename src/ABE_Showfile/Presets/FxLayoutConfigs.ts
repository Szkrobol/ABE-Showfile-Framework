import { GetZoneGridGroups } from "../Groups/GridGroups";
import { ABEFixture } from "../Fixtures/Types";
import { GetColorEffectSequenceNumber, GetColorEffectShapes } from "./ColorEffects";
import { GetColorPickerRepresentatives } from "./ColorPicker";
import { GetDimmerZoneRepresentatives } from "./Dimmer";
import { GetDimmerEffectShapes, GetEffectSequenceNumber } from "./EffectRecipes";
import { ABEFxLayoutConfig, ABEFxRow } from "./FxLayout";
import {
    FX_EDIT_LEGACY_BASE_COL,
    FX_EDIT_LEGACY_BASE_DIM,
    FX_EDIT_MACRO_COL,
    FX_EDIT_MACRO_DIM,
    FX_MACRO_KIND_STOP_COL,
    FX_MACRO_KIND_STOP_DIM,
    FX_MACRO_STOP_ALL_COL,
    FX_MACRO_STOP_ALL_DIM,
    LAYOUT_COL_FX_NAME,
    LAYOUT_COL_FX_NUMBER,
    LAYOUT_DIM_FX_NAME,
    LAYOUT_DIM_FX_NUMBER,
} from "./Numbers";

/* Layout 11 (DIM FX) and 12 (COL FX): the effect sequences already exist (Presets/EffectRecipes.ts, Presets/ColorEffects.ts). */

function Slots(shapes: { slot: number }[]): number[] {
    const result: number[] = [];
    for (let s = 0; s < shapes.length; s++) result.push(shapes[s].slot);
    return result;
}

function Keys(shapes: { key: string }[]): string[] {
    const result: string[] = [];
    for (let s = 0; s < shapes.length; s++) result.push(shapes[s].key);
    return result;
}

function RowsOf(representatives: ABEFixture[]): ABEFxRow[] {
    const rows: ABEFxRow[] = [];
    for (let i = 0; i < representatives.length; i++) {
        const groups = GetZoneGridGroups(representatives[i].zone, representatives[i]);
        if (groups.length > 0) rows.push({ zone: representatives[i].zone, groups });
    }
    return rows;
}

export const DIM_FX_LAYOUT: ABEFxLayoutConfig = {
    layoutNumber: LAYOUT_DIM_FX_NUMBER,
    layoutName: LAYOUT_DIM_FX_NAME,
    tag: "DIM FX LAYOUT",
    family: "DIMFX",
    dimSwitch: true,
    editMacro: FX_EDIT_MACRO_DIM,
    legacyEditBase: FX_EDIT_LEGACY_BASE_DIM,
    stopKind: FX_MACRO_KIND_STOP_DIM,
    stopAllMacro: FX_MACRO_STOP_ALL_DIM,
    shapes: Slots(GetDimmerEffectShapes()),
    keys: Keys(GetDimmerEffectShapes()),
    rows: (fixtures: ABEFixture[]) => RowsOf(GetDimmerZoneRepresentatives(fixtures)),
    sequence: (zone, shape) => GetEffectSequenceNumber(zone.start, shape),
};

export const COL_FX_LAYOUT: ABEFxLayoutConfig = {
    layoutNumber: LAYOUT_COL_FX_NUMBER,
    layoutName: LAYOUT_COL_FX_NAME,
    tag: "COL FX LAYOUT",
    family: "COLFX",
    editMacro: FX_EDIT_MACRO_COL,
    legacyEditBase: FX_EDIT_LEGACY_BASE_COL,
    stopKind: FX_MACRO_KIND_STOP_COL,
    stopAllMacro: FX_MACRO_STOP_ALL_COL,
    shapes: Slots(GetColorEffectShapes(0)),
    keys: Keys(GetColorEffectShapes(0)),
    rows: (fixtures: ABEFixture[]) => RowsOf(GetColorPickerRepresentatives(fixtures)),
    sequence: (zone, shape) => GetColorEffectSequenceNumber(zone.start, shape),
};
