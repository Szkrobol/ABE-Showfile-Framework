import { ExecuteRigFxBuild, FindRigGroupInShow, VerifyRigFx } from "../Presets/RigFxExec";
import { GetRigFxCombos } from "../Presets/RigFx";
import { IsParamTrue, SetParamValue } from "./Params";
import { RegisterSection } from "./Registry";
import { ABESection, ABESectionContext, ABESectionResult } from "./Types";

/*
 * ALL-RIG effects (T26c): section `layout_rig_fx` builds the Dim+Move combinations on the hand-made group "RIG Group…", the STOP RIG macro
 * and layout 16. Without that group the section only reports a note (nothing is written).
 */
function MakeRigFxSection(): ABESection {
    const id = "layout_rig_fx";
    return {
        id,
        title: "Efekty ALL RIG: layout 16 (kombinacje Dim + Move na grupie 'RIG Group…')",
        category: "Effects",
        dependsOn: ["fx_move"],
        params: [
            { key: "rebuild", label: "Zbuduj layout od nowa (nadpisuje ręczne zmiany)", kind: "bool", defaultValue: "0" },
        ],
        plan(_context: ABESectionContext): string[] {
            const group = FindRigGroupInShow();
            return [
                "Efektów: " + String(GetRigFxCombos().length) + " (sekwencje 9001+), makro 8001 STOP RIG, layout 16, speed Master 3.3",
                group === null ? "Grupa 'RIG Group…': BRAK (utwórz ręcznie)" : "Grupa: " + String(group.number) + " '" + group.name + "'",
            ];
        },
        run(context: ABESectionContext): ABESectionResult {
            const rebuild = IsParamTrue(context.params, "rebuild");
            const result = ExecuteRigFxBuild(rebuild);
            if (rebuild && result.failed === 0) SetParamValue(id, "rebuild", "0");
            return { executed: result.executed, failed: result.failed, notes: result.notes };
        },
        verify(_context: ABESectionContext): ABESectionResult {
            const check = VerifyRigFx();
            return { executed: check.passed, failed: check.failed, notes: check.notes };
        },
    };
}

export function RegisterRigFxSections(): void {
    RegisterSection(MakeRigFxSection());
}
