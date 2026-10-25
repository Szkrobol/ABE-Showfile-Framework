import { ABEDiscoveredPatch } from "../Fixtures/Discovery";
import { UnregisterObjectsByNumberPrefix } from "../Core/Registry";
import { BuildEffectRecipePlan, ExecuteEffectRecipeBuild, GetEffectGroups } from "../Presets/EffectRecipes";
import { ABESection, ABESectionContext, ABESectionResult } from "./Types";
import { RegisterSection } from "./Registry";
import { CheckEffectRecipes, GetAllFixtures, NewCheck } from "./Checks";

/*
 * Effects (T14) as phaser recipes: one sequence per zone and Dimmer shape, a recipe line = group + built-in Shape +
 * Dimmer OFF -> FULL steps + phase spread + speed. Facts and limits: docs/GRANDMA3_REFERENCE.md section 10.6.
 */

/* The retired universal pool 21 "FX Generic" registered its shapes as 21.x. */
const RETIRED_EFFECT_POOL_PREFIX = "21.";

function Result(executed: number, failed: number, notes: string[]): ABESectionResult {
    return { executed, failed, notes };
}

function FromCheck(check: { passed: number; failed: number; notes: string[] }): ABESectionResult {
    return { executed: check.passed, failed: check.failed, notes: check.notes };
}

function RecipePlanLines(discovery: ABEDiscoveredPatch): string[] {
    const plan = BuildEffectRecipePlan(GetAllFixtures(discovery));
    const lines: string[] = ["Efekty phaser recipe (Cue 1): " + String(plan.length)];
    for (let i = 0; i < plan.length; i++) {
        lines.push("Sequence " + String(plan[i].sequence) + " '" + plan[i].name + "' <- Group " + GetEffectGroups(plan[i]).join(" + ") +
            ", Shape " + String(plan[i].shape.shape) + " " + plan[i].shape.name +
            ", kroki " + String(plan[i].shape.steps.length) + ", faza " + String(plan[i].phaseFrom) + ".." + String(plan[i].phaseTo));
    }
    return lines;
}

const fxDimmerSection: ABESection = {
    id: "fx_dimmer",
    title: "Efekty Dimmer per strefa (phaser recipes)",
    category: "Effects",
    dependsOn: ["groups", "dimmer"],
    params: [],
    plan(context: ABESectionContext): string[] {
        return RecipePlanLines(context.discovery);
    },
    run(context: ABESectionContext): ABESectionResult {
        const notes: string[] = [];
        const retired = UnregisterObjectsByNumberPrefix(RETIRED_EFFECT_POOL_PREFIX);
        if (retired > 0) notes.push("Wycofano z rejestru " + String(retired) + " wpisów puli 21 (FX Generic)");
        const result = ExecuteEffectRecipeBuild(GetAllFixtures(context.discovery));
        for (let i = 0; i < result.notes.length; i++) notes.push(result.notes[i]);
        return Result(result.executed, result.failed, notes);
    },
    verify(context: ABESectionContext): ABESectionResult {
        const check = NewCheck();
        CheckEffectRecipes(check, context.discovery);
        return FromCheck(check);
    },
};

/* Called at the end of RegisterBuiltinSections (after groups and dimmer, which the effects use). */
export function RegisterEffectSections(): void {
    RegisterSection(fxDimmerSection);
}
