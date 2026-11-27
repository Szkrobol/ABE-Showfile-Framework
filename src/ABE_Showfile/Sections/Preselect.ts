import { ExecutePreselectBuild, VerifyPreselect } from "../Presets/PreselectExec";
import { ApplyPreselIcons } from "../Presets/PreselectIcons";
import { IsParamTrue, SetParamValue } from "./Params";
import { RegisterSection } from "./Registry";
import { ABESection, ABESectionContext, ABESectionResult } from "./Types";

/*
 * PRESELECT (T26b): section `preselect` mirrors the built layouts 10..15 into 110..115 (macro tiles that only store a pick) and builds the
 * control layout 116 (TAKE / COMBINE / CLEAR, impact looks). Run it after the source layouts are built.
 */
function MakePreselectSection(): ABESection {
    const id = "preselect";
    return {
        id,
        title: "PRESELECT: layouty 110-115 i sterowanie 116 (TAKE / COMBINE / looki)",
        category: "Effects",
        dependsOn: ["layout_move_fx", "layout_opt"],
        params: [
            { key: "rebuild", label: "Zbuduj layouty od nowa (nadpisuje ręczne zmiany)", kind: "bool", defaultValue: "0" },
        ],
        plan(_context: ABESectionContext): string[] {
            return ["Odbicie layoutów 10-15 w 110-115 (makra 5000+), sterowanie w 116 (makra 6900+), wygląd 980/981"];
        },
        run(context: ABESectionContext): ABESectionResult {
            const rebuild = IsParamTrue(context.params, "rebuild");
            const result = ExecutePreselectBuild(rebuild);
            if (result.failed === 0) ApplyPreselIcons(result.notes);
            if (rebuild && result.failed === 0) SetParamValue(id, "rebuild", "0");
            return { executed: result.executed, failed: result.failed, notes: result.notes };
        },
        verify(_context: ABESectionContext): ABESectionResult {
            const check = VerifyPreselect();
            return { executed: check.passed, failed: check.failed, notes: check.notes };
        },
    };
}

export function RegisterPreselectSections(): void {
    RegisterSection(MakePreselectSection());
}
