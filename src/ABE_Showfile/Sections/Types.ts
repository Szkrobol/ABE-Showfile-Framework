import { ABEDiscoveredPatch } from "../Fixtures/Discovery";

/*
 * A "section" is one buildable part of the showfile (Dimmer presets, Color, Gobo, ...). Sections are the unit the
 * GUI works on: it lists them, edits their parameters, runs one of them or all of them, and verifies the result.
 * New engines (effects, layouts, macros) are added by registering another section.
 */

export type ABEParamKind = "bool" | "int" | "text";

export interface ABEParamDef {
    key: string;
    label: string;
    kind: ABEParamKind;
    /* stored as a string (GlobalVars hold strings); "1"/"0" for bool */
    defaultValue: string;
}

export interface ABESectionResult {
    executed: number;
    failed: number;
    notes: string[];
}

export interface ABESectionContext {
    discovery: ABEDiscoveredPatch;
    params: { [key: string]: string };
}

export interface ABESection {
    id: string;
    title: string;
    category: string;
    /* ids that must have run (and not failed) before this one in Build All */
    dependsOn: string[];
    params: ABEParamDef[];
    /* human-readable preview of what run() would do (nothing is written) */
    plan(context: ABESectionContext): string[];
    /* writes to the showfile */
    run(context: ABESectionContext): ABESectionResult;
    /* read-only check; executed = checks passed, failed = checks failed */
    verify(context: ABESectionContext): ABESectionResult;
}

export interface ABESectionRunRecord {
    id: string;
    skipped: boolean;
    result: ABESectionResult;
}
