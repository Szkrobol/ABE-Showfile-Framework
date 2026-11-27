import { ABEDiscoveredPatch } from "../Fixtures/Discovery";
import { GetLayoutElementCount, ReadLayoutElements } from "../Presets/LayoutEngine";
import { GetOptSequenceNumber } from "../Presets/BeamLayout";
import { BuildCurrentOptLayoutPlan, ComputeCurrentOptLayoutDiff, ExecuteOptLayoutBuild, GetOptRows } from "../Presets/BeamLayoutExec";
import { LAYOUT_OPT_NUMBER } from "../Presets/Numbers";
import { CheckObjectExists, Expect, GetAllFixtures, NewCheck } from "./Checks";
import { IsParamTrue, SetParamValue } from "./Params";
import { RegisterSection } from "./Registry";
import { ABESection, ABESectionContext, ABESectionResult } from "./Types";

/*
 * Layout 15 BEAM/OPT (T24): one single-cue sequence per zone and optics preset (Gobo 3.x, Beam 5.x, Zoom 6.x are zone-local),
 * then the layout (built when empty, otherwise synchronised). Rows: Presets/BeamLayout.ts; zones: matrix column BEAM/OPT (T21).
 */
function MakeOptSection(): ABESection {
    const id = "layout_opt";
    return {
        id,
        title: "Layout BEAM/OPT (15)",
        category: "Beam",
        dependsOn: ["gobo", "beam", "zoom"],
        params: [
            { key: "rebuild", label: "Zbuduj layout od nowa (nadpisuje ręczne zmiany)", kind: "bool", defaultValue: "0" },
        ],
        plan(context: ABESectionContext): string[] {
            const fixtures = GetAllFixtures(context.discovery);
            const rows = GetOptRows(fixtures);
            let sequences = 0;
            for (const row of rows) sequences += row.entries.length;
            const lines = ["Layout " + String(LAYOUT_OPT_NUMBER) + " 'BEAM OPT': " + String(BuildCurrentOptLayoutPlan(fixtures).length) + " elementów; sekwencji: " + String(sequences)];
            const current = ReadLayoutElements(LAYOUT_OPT_NUMBER);
            if (current !== null && current.length > 1) {
                const diff = ComputeCurrentOptLayoutDiff(fixtures, current);
                lines.push("Sync: dodać " + String(diff.add.length) + ", przesunąć " + String(diff.move.length) + ", usunąć " + String(diff.remove.length));
            }
            return lines;
        },
        run(context: ABESectionContext): ABESectionResult {
            const rebuild = IsParamTrue(context.params, "rebuild");
            const result = ExecuteOptLayoutBuild(GetAllFixtures(context.discovery), rebuild);
            if (rebuild && result.failed === 0) SetParamValue(id, "rebuild", "0");
            return { executed: result.executed, failed: result.failed, notes: result.notes };
        },
        verify(context: ABESectionContext): ABESectionResult {
            const check = NewCheck();
            const fixtures = GetAllFixtures(context.discovery as ABEDiscoveredPatch);
            const plan = BuildCurrentOptLayoutPlan(fixtures);
            const count = GetLayoutElementCount(LAYOUT_OPT_NUMBER);
            Expect(check, count !== null, "Layout " + String(LAYOUT_OPT_NUMBER) + " is missing");
            if (count !== null) {
                if (plan.length > 0) Expect(check, count > 1, "Layout " + String(LAYOUT_OPT_NUMBER) + " is empty (" + String(count) + " elements)");
                if (count !== plan.length) check.notes.push("INFO: layout " + String(LAYOUT_OPT_NUMBER) + " ma " + String(count) + " elementów, plan zakłada " + String(plan.length));
            }
            for (const row of GetOptRows(fixtures)) {
                for (let s = 0; s < row.entries.length; s++) {
                    CheckObjectExists(check, "Sequences", GetOptSequenceNumber(row.zone, s + 1), "Sekwencja OPT " + row.zone.key + " " + row.entries[s].label);
                }
            }
            return { executed: check.passed, failed: check.failed, notes: check.notes };
        },
    };
}

export function RegisterBeamLayoutSections(): void {
    RegisterSection(MakeOptSection());
}
