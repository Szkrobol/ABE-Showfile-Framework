import { ABEDiscoveredPatch } from "../Fixtures/Discovery";
import { ResolveParams } from "./Params";
import { ABESection, ABESectionContext, ABESectionResult, ABESectionRunRecord } from "./Types";

const sections: ABESection[] = [];

/* Sections must be registered after the sections they depend on (Build All runs them in registration order). */
export function RegisterSection(section: ABESection): void {
    for (let i = 0; i < sections.length; i++) {
        if (sections[i].id === section.id) {
            sections[i] = section;
            return;
        }
    }
    sections.push(section);
}

export function GetSections(): ABESection[] {
    return sections;
}

export function FindSection(id: string): ABESection | null {
    for (let i = 0; i < sections.length; i++) {
        if (sections[i].id === id) return sections[i];
    }
    return null;
}

function BuildContext(section: ABESection, discovery: ABEDiscoveredPatch): ABESectionContext {
    return { discovery, params: ResolveParams(section) };
}

function FailedResult(note: string): ABESectionResult {
    return { executed: 0, failed: 1, notes: [note] };
}

/* try/catch compiles to pcall: no `break`/`continue` inside the try blocks (see docs/BUILD_AND_TEST.md 4.4). */
export function RunSection(id: string, discovery: ABEDiscoveredPatch): ABESectionResult {
    const section = FindSection(id);
    if (section === null) return FailedResult("unknown section '" + id + "'");

    let result: ABESectionResult = FailedResult("section did not return a result");
    try {
        result = section.run(BuildContext(section, discovery));
    } catch (err) {
        result = FailedResult("exception while running '" + id + "'");
    }
    return result;
}

export function VerifySection(id: string, discovery: ABEDiscoveredPatch): ABESectionResult {
    const section = FindSection(id);
    if (section === null) return FailedResult("unknown section '" + id + "'");

    let result: ABESectionResult = FailedResult("section did not return a result");
    try {
        result = section.verify(BuildContext(section, discovery));
    } catch (err) {
        result = FailedResult("exception while verifying '" + id + "'");
    }
    return result;
}

export function PlanSection(id: string, discovery: ABEDiscoveredPatch): string[] {
    const section = FindSection(id);
    if (section === null) return ["unknown section '" + id + "'"];

    let lines: string[] = [];
    try {
        lines = section.plan(BuildContext(section, discovery));
    } catch (err) {
        lines = ["exception while planning '" + id + "'"];
    }
    return lines;
}

/* Runs every section in registration order; a section whose dependency failed or was skipped is skipped. */
export function RunAll(discovery: ABEDiscoveredPatch): ABESectionRunRecord[] {
    const records: ABESectionRunRecord[] = [];
    const bad: { [id: string]: boolean } = {};

    for (let i = 0; i < sections.length; i++) {
        const section = sections[i];

        let blockedBy = "";
        for (let d = 0; d < section.dependsOn.length; d++) {
            if (bad[section.dependsOn[d]]) blockedBy = section.dependsOn[d];
        }

        if (blockedBy !== "") {
            bad[section.id] = true;
            records.push({
                id: section.id,
                skipped: true,
                result: { executed: 0, failed: 0, notes: ["skipped: dependency '" + blockedBy + "' did not succeed"] },
            });
            continue;
        }

        const result = RunSection(section.id, discovery);
        if (result.failed > 0) bad[section.id] = true;
        records.push({ id: section.id, skipped: false, result });
    }

    return records;
}

export function VerifyAll(discovery: ABEDiscoveredPatch): ABESectionRunRecord[] {
    const records: ABESectionRunRecord[] = [];
    for (let i = 0; i < sections.length; i++) {
        records.push({ id: sections[i].id, skipped: false, result: VerifySection(sections[i].id, discovery) });
    }
    return records;
}
