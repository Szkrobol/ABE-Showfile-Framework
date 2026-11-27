import { ABEDiscoveredPatch } from "../Fixtures/Discovery";
import { COL_FX_LAYOUT, DIM_FX_LAYOUT } from "../Presets/FxLayoutConfigs";
import {
    ABEFxLayoutConfig,
    BuildCurrentFxLayoutPlan,
    BuildFxMacros,
    ComputeFxLayoutDiff,
    ExecuteFxLayoutBuild,
} from "../Presets/FxLayout";
import { ReadLayoutElements } from "../Presets/LayoutEngine";
import { IsParamTrue, SetParamValue } from "./Params";
import { ABESection, ABESectionContext, ABESectionResult } from "./Types";
import { RegisterSection } from "./Registry";
import { CheckFxLayout, CheckPosLayout, GetAllFixtures, NewCheck } from "./Checks";
import { BuildCurrentPosLayoutPlan, ComputePosLayoutDiff, ExecutePosLayoutBuild, GetPosKinds, GetPosRows } from "../Presets/PosLayout";
import { LAYOUT_POS_NUMBER } from "../Presets/Numbers";

/*
 * Layouts 11 (DIM FX) and 12 (COL FX): macros BULB / STOP per zone and STOP ALL, then the layout (built when empty, otherwise
 * synchronised with the plan, T20). Rows: Presets/FxLayout.ts; which zones are shown: the matrix columns DIM FX / COL FX (T21).
 */

function MakeSection(id: string, title: string, dependsOn: string, config: ABEFxLayoutConfig): ABESection {
    return {
        id,
        title,
        category: "Effects",
        dependsOn: [dependsOn],
        params: [
            { key: "rebuild", label: "Zbuduj layout od nowa (nadpisuje ręczne zmiany)", kind: "bool", defaultValue: "0" },
        ],
        plan(context: ABESectionContext): string[] {
            const fixtures = GetAllFixtures(context.discovery);
            const plan = BuildCurrentFxLayoutPlan(config, fixtures);
            const lines = ["Layout " + String(config.layoutNumber) + " '" + config.layoutName + "': " + String(plan.length) +
                " elementów; makra (BULB, STOP per strefa, STOP ALL): " + String(BuildFxMacros(config, config.rows(fixtures)).length)];
            const current = ReadLayoutElements(config.layoutNumber);
            if (current !== null && current.length > 1) {
                const diff = ComputeFxLayoutDiff(config, fixtures, current);
                lines.push("Sync: dodać " + String(diff.add.length) + ", przesunąć " + String(diff.move.length) + ", usunąć " + String(diff.remove.length));
            }
            return lines;
        },
        run(context: ABESectionContext): ABESectionResult {
            const rebuild = IsParamTrue(context.params, "rebuild");
            const result = ExecuteFxLayoutBuild(config, GetAllFixtures(context.discovery), rebuild);
            if (rebuild && result.failed === 0) SetParamValue(id, "rebuild", "0");
            return { executed: result.executed, failed: result.failed, notes: result.notes };
        },
        verify(context: ABESectionContext): ABESectionResult {
            const check = NewCheck();
            CheckFxLayout(check, config, context.discovery as ABEDiscoveredPatch);
            return { executed: check.passed, failed: check.failed, notes: check.notes };
        },
    };
}

/* Layout 13 POS: sequences per zone x kind (3-cue height cycle), then the layout. */
function MakePosSection(): ABESection {
    const id = "layout_pos";
    return {
        id,
        title: "Layout POS (13)",
        category: "Position",
        dependsOn: ["position_derived"],
        params: [
            { key: "rebuild", label: "Zbuduj layout od nowa (nadpisuje ręczne zmiany)", kind: "bool", defaultValue: "0" },
        ],
        plan(context: ABESectionContext): string[] {
            const fixtures = GetAllFixtures(context.discovery);
            const plan = BuildCurrentPosLayoutPlan(fixtures);
            const lines = ["Layout " + String(LAYOUT_POS_NUMBER) + " 'POS': " + String(plan.length) + " elementów; sekwencji: " +
                String(GetPosRows(fixtures).length * GetPosKinds().length)];
            const current = ReadLayoutElements(LAYOUT_POS_NUMBER);
            if (current !== null && current.length > 1) {
                const diff = ComputePosLayoutDiff(fixtures, current);
                lines.push("Sync: dodać " + String(diff.add.length) + ", przesunąć " + String(diff.move.length) + ", usunąć " + String(diff.remove.length));
            }
            return lines;
        },
        run(context: ABESectionContext): ABESectionResult {
            const rebuild = IsParamTrue(context.params, "rebuild");
            const result = ExecutePosLayoutBuild(GetAllFixtures(context.discovery), rebuild);
            if (rebuild && result.failed === 0) SetParamValue(id, "rebuild", "0");
            return { executed: result.executed, failed: result.failed, notes: result.notes };
        },
        verify(context: ABESectionContext): ABESectionResult {
            const check = NewCheck();
            CheckPosLayout(check, context.discovery as ABEDiscoveredPatch);
            return { executed: check.passed, failed: check.failed, notes: check.notes };
        },
    };
}

export function RegisterFxLayoutSections(): void {
    RegisterSection(MakePosSection());
    RegisterSection(MakeSection("layout_dim_fx", "Layout DIM FX (11)", "fx_dimmer", DIM_FX_LAYOUT));
    RegisterSection(MakeSection("layout_col_fx", "Layout COL FX (12)", "fx_color", COL_FX_LAYOUT));
}
