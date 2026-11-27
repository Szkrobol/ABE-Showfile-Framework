import { ABEDiscoveredPatch } from "../Fixtures/Discovery";
import { GetEffectGroups } from "../Presets/EffectRecipes";
import { ABEFxLayoutConfig, BuildFxMacros, ExecuteFxLayoutBuild } from "../Presets/FxLayout";
import { ReadLayoutElements } from "../Presets/LayoutEngine";
import { BuildMoveFxPlan, ExecuteMoveFxBuild } from "../Presets/MoveFx";
import { BuildMoveFxLayoutPlan, ComputeMoveFxLayoutDiff, MOVE_FX_LAYOUT } from "../Presets/MoveFxLayout";
import { CheckEffectRecipePlan, CheckFxLayout, GetAllFixtures, NewCheck } from "./Checks";
import { IsParamTrue, SetParamValue } from "./Params";
import { RegisterSection } from "./Registry";
import { ABESection, ABESectionContext, ABESectionResult } from "./Types";

/*
 * MOVE FX (T25): section `fx_move` writes the Pan/Tilt effect sequences (phaser recipes, Presets/MoveFx.ts), section `layout_move_fx`
 * the macros (STOP per zone, STOP ALL), icons and layout 14 'POS FX' (built when empty, otherwise synchronised; T20).
 */

const fxMoveSection: ABESection = {
    id: "fx_move",
    title: "Efekty ruchu Pan/Tilt per strefa (phaser recipes, MOVE FX)",
    category: "Effects",
    dependsOn: ["groups", "position_derived"],
    params: [],
    plan(context: ABESectionContext): string[] {
        const plan = BuildMoveFxPlan(GetAllFixtures(context.discovery));
        const lines: string[] = ["Efekty ruchu (phaser recipe, Cue 1): " + String(plan.length)];
        for (let i = 0; i < plan.length; i++) {
            lines.push("Sequence " + String(plan[i].sequence) + " '" + plan[i].name + "' <- Group " + GetEffectGroups(plan[i]).join(" + ") +
                ", Shape " + String(plan[i].shape.shape) + " " + plan[i].shape.name +
                ", kroki Preset " + plan[i].shape.steps.map((s) => String(s.pool) + "." + String(s.number)).join(" -> ") +
                ", faza " + String(plan[i].phaseFrom) + ".." + String(plan[i].phaseTo));
        }
        return lines;
    },
    run(context: ABESectionContext): ABESectionResult {
        const result = ExecuteMoveFxBuild(GetAllFixtures(context.discovery));
        return { executed: result.executed, failed: result.failed, notes: result.notes };
    },
    verify(context: ABESectionContext): ABESectionResult {
        const check = NewCheck();
        CheckEffectRecipePlan(check, BuildMoveFxPlan(GetAllFixtures(context.discovery)));
        return { executed: check.passed, failed: check.failed, notes: check.notes };
    },
};

function MakeMoveLayoutSection(config: ABEFxLayoutConfig): ABESection {
    const id = "layout_move_fx";
    return {
        id,
        title: "Layout POS FX / MOVE FX (14)",
        category: "Effects",
        dependsOn: ["fx_move"],
        params: [
            { key: "rebuild", label: "Zbuduj layout od nowa (nadpisuje ręczne zmiany)", kind: "bool", defaultValue: "0" },
        ],
        plan(context: ABESectionContext): string[] {
            const fixtures = GetAllFixtures(context.discovery);
            const plan = BuildMoveFxLayoutPlan(fixtures);
            const lines = ["Layout " + String(config.layoutNumber) + " '" + config.layoutName + "': " + String(plan.length) +
                " elementów; makra (STOP per strefa, STOP ALL): " + String(BuildFxMacros(config, config.rows(fixtures)).length)];
            const current = ReadLayoutElements(config.layoutNumber);
            if (current !== null && current.length > 1) {
                const diff = ComputeMoveFxLayoutDiff(fixtures, current);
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

export function RegisterMoveFxSections(): void {
    RegisterSection(fxMoveSection);
    RegisterSection(MakeMoveLayoutSection(MOVE_FX_LAYOUT));
}
