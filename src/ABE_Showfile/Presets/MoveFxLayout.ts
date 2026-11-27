import { ABEFixture } from "../Fixtures/Types";
import { ABEFxLayoutConfig, ABEFxRow, BuildCurrentFxLayoutPlan, ComputeFxLayoutDiff } from "./FxLayout";
import { ABELayoutElement } from "./LayoutEngine";
import { ABECurrentLayoutElement } from "./LayoutSync";
import { GetMoveFxSequenceNumber, GetMoveFxShapes } from "./MoveFx";
import { GetPosRows } from "./PosLayout";
import { FX_MACRO_KIND_STOP_MOVE, FX_MACRO_STOP_ALL_MOVE, LAYOUT_MOVE_FX_NAME, LAYOUT_MOVE_FX_NUMBER } from "./Numbers";

/*
 * Layout 14 POS FX (MOVE FX): the same pattern as DIM FX / COL FX (Presets/FxLayout.ts):
 *   header: [ALL] ... [STOP ALL]      row per zone with Pan + Tilt: [zone label] [9 effects] [STOP]
 * No dimmer switch and no FX EDIT macro (the editor of the FX layouts is not wired to this family). The zones shown follow the
 * matrix column POS FX (family POSFX, T21). Rows are the rows of the POS layout (zones with Pan and Tilt).
 */

function Slots(): number[] {
    const result: number[] = [];
    const shapes = GetMoveFxShapes();
    for (let s = 0; s < shapes.length; s++) result.push(shapes[s].slot);
    return result;
}

function Keys(): string[] {
    const result: string[] = [];
    const shapes = GetMoveFxShapes();
    for (let s = 0; s < shapes.length; s++) result.push(shapes[s].key);
    return result;
}

export const MOVE_FX_LAYOUT: ABEFxLayoutConfig = {
    layoutNumber: LAYOUT_MOVE_FX_NUMBER,
    layoutName: LAYOUT_MOVE_FX_NAME,
    tag: "POS FX LAYOUT",
    family: "POSFX",
    stopKind: FX_MACRO_KIND_STOP_MOVE,
    stopAllMacro: FX_MACRO_STOP_ALL_MOVE,
    shapes: Slots(),
    keys: Keys(),
    rows: (fixtures: ABEFixture[]): ABEFxRow[] => GetPosRows(fixtures),
    sequence: (zone, shape) => GetMoveFxSequenceNumber(zone, shape),
    /* T27c: until 2026-11-06 MOVE FX sat at zone.start + 600 + slot (clash with BEAM/OPT); stale tiles are removed from layout 14 */
    legacySequence: (zone, shape) => zone.start + 600 + shape,
};

export function BuildMoveFxLayoutPlan(fixtures: ABEFixture[]): ABELayoutElement[] {
    return BuildCurrentFxLayoutPlan(MOVE_FX_LAYOUT, fixtures);
}

export function ComputeMoveFxLayoutDiff(fixtures: ABEFixture[], current: ABECurrentLayoutElement[]) {
    return ComputeFxLayoutDiff(MOVE_FX_LAYOUT, fixtures, current);
}
