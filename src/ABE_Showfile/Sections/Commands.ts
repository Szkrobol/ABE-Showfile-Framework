import { ABEDiscoveredPatch } from "../Fixtures/Discovery";
import { GetSections, PlanSection, RunAll, RunSection, VerifyAll, VerifySection } from "./Registry";
import { NewCheck, CheckRegistry } from "./Checks";
import { ABESectionResult, ABESectionRunRecord } from "./Types";

/* Entry points of the section layer used by the plugin dispatcher (ABE_Debug 40..43) and, later, by the GUI. */

const SECTION_VAR = "ABE_Section";

function Summarize(prefix: string, records: ABESectionRunRecord[]): { executed: number; failed: number } {
    let executed = 0;
    let failed = 0;
    for (let i = 0; i < records.length; i++) {
        const record = records[i];
        executed += record.result.executed;
        failed += record.result.failed;
        Echo("[ABE] " + prefix + " " + record.id + (record.skipped ? " SKIPPED" : "") +
            " -> executed=" + String(record.result.executed) + " failed=" + String(record.result.failed));
        for (let n = 0; n < record.result.notes.length; n++) {
            Echo("[ABE]   " + record.result.notes[n]);
        }
    }
    return { executed, failed };
}

/* ABE_Debug=40: runs every section in dependency order (writes to the showfile). */
export function BuildAllCommand(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] BUILD ALL");
    Echo("[ABE] =======================================");
    const records = RunAll(discovery);
    const total = Summarize("BUILD", records);
    Echo("[ABE] BUILD ALL COMPLETE -> sections=" + String(records.length) +
        " executed=" + String(total.executed) + " failed=" + String(total.failed));
}

/* ABE_Debug=41: read-only verification of every section plus the registry; one VERIFY line. */
export function VerifyAllCommand(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] VERIFY ALL");
    Echo("[ABE] =======================================");
    const records = VerifyAll(discovery);
    const total = Summarize("VERIFY", records);

    const registry = NewCheck();
    CheckRegistry(registry);
    Echo("[ABE] VERIFY registry -> passed=" + String(registry.passed) + " failed=" + String(registry.failed));
    for (let n = 0; n < registry.notes.length; n++) Echo("[ABE]   " + registry.notes[n]);

    const failed = total.failed + registry.failed;
    const passed = total.executed + registry.passed;
    Echo("[ABE] VERIFY: " + (failed === 0 ? "PASS" : "FAIL") +
        " passed=" + String(passed) + " failed=" + String(failed));
}

/* ABE_Debug=42: lists the registered sections (id | title | category | dependsOn | params). */
export function ListSectionsCommand(): void {
    const sections = GetSections();
    Echo("[ABE] SECTIONS=" + String(sections.length));
    for (let i = 0; i < sections.length; i++) {
        const section = sections[i];
        const params: string[] = [];
        for (let p = 0; p < section.params.length; p++) {
            params.push(section.params[p].key + ":" + section.params[p].kind);
        }
        Echo("[ABE] SECTION " + section.id + " | " + section.title + " | " + section.category +
            " | deps=" + section.dependsOn.join(",") + " | params=" + params.join(","));
    }
}

function ReadSectionVar(): string {
    try {
        const value: any = GetVar(GlobalVars(), SECTION_VAR);
        if (value !== null && value !== undefined) return String(value);
    } catch (err) {}
    return "";
}

/* ABE_Debug=43: runs the section named in the global var ABE_Section; "<id>:plan" / "<id>:verify" are read-only. */
export function RunSectionCommand(discovery: ABEDiscoveredPatch): void {
    const spec = ReadSectionVar();
    if (spec === "") {
        Echo("[ABE] SECTION RUN -> set global var " + SECTION_VAR + " to a section id (see ABE_Debug=42)");
        return;
    }

    let id = spec;
    let action = "run";
    const colon = spec.indexOf(":");
    if (colon > 0) {
        id = spec.substring(0, colon);
        action = spec.substring(colon + 1);
    }

    let result: ABESectionResult;
    if (action === "plan") {
        const lines = PlanSection(id, discovery);
        for (let i = 0; i < lines.length; i++) Echo("[ABE] PLAN " + id + ": " + lines[i]);
        return;
    } else if (action === "verify") {
        result = VerifySection(id, discovery);
    } else {
        result = RunSection(id, discovery);
    }

    Echo("[ABE] SECTION " + id + " " + action + " -> executed=" + String(result.executed) +
        " failed=" + String(result.failed));
    for (let n = 0; n < result.notes.length; n++) Echo("[ABE]   " + result.notes[n]);
}
