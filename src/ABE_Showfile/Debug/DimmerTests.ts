import { ABEDiscoveredPatch } from "../Fixtures/Discovery";
import { ABEFixture } from "../Fixtures/Types";
import {
    BuildGlobalDimmerCapturePlan,
    GetDimmerZoneRepresentatives,
    GetGlobalDimmerDefinitions,
} from "../Presets/Dimmer";
import { ExecuteGlobalDimmerPresetBuild } from "../Presets/Manager";
import { GetGlobalDimmerPresetNumber } from "../Presets/Numbers";
import { RegisterGlobalDimmerPresets } from "../Presets/Registration";

export { RegisterGlobalDimmerPresets };

function GetAllFixtures(discovery: ABEDiscoveredPatch): ABEFixture[] {
    const result: ABEFixture[] = [];
    for (let z = 0; z < discovery.zones.length; z++) {
        const fixtures = discovery.zones[z].fixtures;
        for (let f = 0; f < fixtures.length; f++) result.push(fixtures[f]);
    }
    return result;
}

/* ABE_Debug=2: read-only plan of the global Dimmer presets (nothing is written). */
export function TestGlobalDimmerPlan(discovery: ABEDiscoveredPatch): void {
    const fixtures = GetAllFixtures(discovery);
    const zones = GetDimmerZoneRepresentatives(fixtures);
    const definitions = GetGlobalDimmerDefinitions();
    const steps = BuildGlobalDimmerCapturePlan(fixtures);

    Echo("[ABE] ================================");
    Echo("[ABE] GLOBAL DIMMER PRESET PLAN");
    Echo("[ABE] ================================");
    Echo("[ABE] ZONES WITH DIMMER: " + String(zones.length));
    for (let z = 0; z < zones.length; z++) {
        Echo("[ABE]   " + zones[z].zone.key + " (fixture " + String(zones[z].number) + " " + zones[z].name + ")");
    }
    for (let d = 0; d < definitions.length; d++) {
        Echo("[ABE]   Preset 1." + String(GetGlobalDimmerPresetNumber(definitions[d].offset)) +
            " " + definitions[d].name + " -> At " + String(definitions[d].level));
    }
    for (let i = 0; i < steps.length; i++) {
        Echo("[ABE]   STORE: " + steps[i].storeCommand + "   <- " + steps[i].selectionCommand);
    }
    Echo("[ABE] PLAN COMPLETE -> steps=" + String(steps.length));
    Echo("[ABE] NOTHING WAS WRITTEN TO THE SHOWFILE");
    Echo("[ABE] ================================");
}

/* ABE_Debug=35: WRITES Preset 1.1..1.11 (/Overwrite first zone, /Merge the rest). */
export function TestGlobalDimmerBuildExecute(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] GLOBAL DIMMER BUILD EXECUTE");
    Echo("[ABE] =======================================");
    Cmd("ClearAll");
    const result = ExecuteGlobalDimmerPresetBuild(GetAllFixtures(discovery));
    RegisterGlobalDimmerPresets();
    Cmd("ClearAll");
    Echo("[ABE] =======================================");
    Echo("[ABE] DIMMER BUILD COMPLETE -> created=" + String(result.executed) + " failed=" + String(result.failed));
    Echo("[ABE] REGISTRY UPDATED");
    Echo("[ABE] =======================================");
}

/*
 * Reads the programmer Dimmer of the FIRST SELECTED fixture. Same sequence the working Color readback used
 * (verified on the console in the history of this repo): SelectionFirst -> GetAttributeIndex ->
 * GetUIChannelIndex(selected, attribute) -> GetProgPhaser(ui, false)[0].absolute (MA3 percent 0..100).
 */
function ReadProgrammerDimmer(): string {
    try {
        /*
         * SelectionFirst returns LuaMultiReturn<[any, number, number, number]>: it MUST be destructured, a plain
         * assignment is compiled by TSTL into a wrapping table and every later call receives that table.
         */
        const [selected] = SelectionFirst(true);
        if (selected === null || selected === undefined) return "no-selection";

        const attributeIndex: any = GetAttributeIndex("Dimmer");
        if (attributeIndex === null || attributeIndex === undefined) return "no-attribute-index";

        const uiIndex: any = GetUIChannelIndex(selected, attributeIndex);
        if (uiIndex === null || uiIndex === undefined) return "no-ui-channel";

        const phaser: any = GetProgPhaser(uiIndex, false);
        if (phaser === null || phaser === undefined) return "phaser=nil";

        /*
         * Verified 2026-10-12: the value is at Lua index 1 of the table GetProgPhaser returns (`phaser[1]`;
         * `phaser[0]` is nil). The element is typed `any`, so TSTL does not shift the literal index.
         */
        const first: any = phaser[1];
        if (first === null || first === undefined) return "phaser[1]=nil";

        return String(first.absolute);
    } catch (err) {
        return "read-error";
    }
}

function Describe(value: any): string {
    if (value === null || value === undefined) return "nil";
    return String(value);
}

function Attempt(label: string, action: () => any): string {
    try {
        return label + "=" + Describe(action());
    } catch (err) {
        return label + "=ERR";
    }
}

function DescribePhaser(phaser: any): string {
    if (phaser === null || phaser === undefined) return "nil";
    const parts: string[] = [];
    for (let i = 0; i <= 2; i++) {
        let item: any = null;
        try { item = phaser[i]; } catch (err) { item = null; }
        if (item === null || item === undefined) continue;
        let absolute: any = null;
        try { absolute = item.absolute; } catch (err) { absolute = "ERR"; }
        parts.push("[" + String(i) + "].absolute=" + Describe(absolute));
    }
    return parts.length > 0 ? parts.join(" ") : "empty";
}

function ProbeAttribute(attributeName: string, selectionLabel: string): void {
    const sel: any[] = [];
    sel.push(Attempt("SelectionFirst(true)", () => SelectionFirst(true)));
    sel.push(Attempt("SelectionFirst(false)", () => SelectionFirst(false)));
    sel.push(Attempt("SelectionFirst()", () => SelectionFirst()));
    Echo("[ABE] PROBE " + selectionLabel + " " + attributeName + " :: " + sel.join(" ; "));

    const attributeIndex: any = (() => { try { return GetAttributeIndex(attributeName); } catch (err) { return null; } })();
    Echo("[ABE] PROBE   GetAttributeIndex(" + attributeName + ")=" + Describe(attributeIndex));
    if (attributeIndex === null || attributeIndex === undefined) return;

    const candidates: { label: string; value: any }[] = [];
    try { const [first] = SelectionFirst(true); candidates.push({ label: "SelectionFirst(true)", value: first }); } catch (err) {}
    try { const [first] = SelectionFirst(false); candidates.push({ label: "SelectionFirst(false)", value: first }); } catch (err) {}

    for (let c = 0; c < candidates.length; c++) {
        const candidate = candidates[c];
        if (candidate.value === null || candidate.value === undefined) continue;

        let ui: any = null;
        try { ui = GetUIChannelIndex(candidate.value, attributeIndex); } catch (err) { ui = null; }
        Echo("[ABE] PROBE   " + candidate.label + "=" + Describe(candidate.value) + " -> GetUIChannelIndex=" + Describe(ui));
        if (ui === null || ui === undefined) continue;

        let phaserFalse: any = null;
        let phaserTrue: any = null;
        let phaserValue: any = null;
        try { phaserFalse = GetProgPhaser(ui, false); } catch (err) { phaserFalse = null; }
        try { phaserTrue = GetProgPhaser(ui, true); } catch (err) { phaserTrue = null; }
        try { phaserValue = GetProgPhaserValue(ui); } catch (err) { phaserValue = null; }
        Echo("[ABE] PROBE     GetProgPhaser(ui,false)=" + DescribePhaser(phaserFalse) +
            " | (ui,true)=" + DescribePhaser(phaserTrue) +
            " | GetProgPhaserValue(ui)=" + Describe(phaserValue));
    }
}

/*
 * ABE_Debug=37: read-only probe of the programmer read-back API (nothing is stored).
 * For one fixture per zone: select it two ways, set Dimmer 50 (and a gel for colour fixtures), then print what
 * SelectionFirst / GetAttributeIndex / GetUIChannelIndex / GetProgPhaser return. Used to find the working sequence.
 */
export function TestProgrammerReadProbe(discovery: ABEDiscoveredPatch): void {
    const zones = GetDimmerZoneRepresentatives(GetAllFixtures(discovery));

    Echo("[ABE] =======================================");
    Echo("[ABE] PROGRAMMER READ PROBE (programmer only)");
    Echo("[ABE] =======================================");

    for (let z = 0; z < zones.length; z++) {
        const fixture = zones[z];
        const selections = [
            { label: "Fixture " + String(fixture.number), command: "Fixture " + String(fixture.number) },
            { label: "Group " + String(fixture.zone.start), command: "Group " + String(fixture.zone.start) },
        ];

        for (let s = 0; s < selections.length; s++) {
            Cmd("ClearAll");
            Cmd(selections[s].command);
            Cmd("At 50");
            Echo("[ABE] PROBE ---- " + fixture.zone.key + " " + selections[s].label + " At 50");
            ProbeAttribute("Dimmer", selections[s].label);

            if (fixture.capabilities.color) {
                Cmd("At Gel \"MA\".\"Red\"");
                ProbeAttribute("ColorRGB_R", selections[s].label);
            }
        }
    }

    Cmd("ClearAll");
    Echo("[ABE] PROBE COMPLETE");
    Echo("[ABE] =======================================");
}

/*
 * ABE_Debug=36: read-only universality check. For the first Dimmer fixture of each zone:
 * ClearAll; Fixture n; At Preset 1.<n>; read Dimmer from the programmer; ClearAll.
 * Only the programmer is touched (nothing is stored).
 */
export function TestGlobalDimmerRecall(discovery: ABEDiscoveredPatch): void {
    const zones = GetDimmerZoneRepresentatives(GetAllFixtures(discovery));
    const probes = [
        { preset: 1, expect: "0" },
        { preset: 6, expect: "50" },
        { preset: 11, expect: "100" },
    ];

    Echo("[ABE] =======================================");
    Echo("[ABE] GLOBAL DIMMER RECALL TEST (programmer only)");
    Echo("[ABE] =======================================");

    for (let z = 0; z < zones.length; z++) {
        const fixture = zones[z];
        for (let p = 0; p < probes.length; p++) {
            Cmd("ClearAll");
            Cmd("Fixture " + String(fixture.number));
            Cmd("At Preset 1." + String(probes[p].preset));
            Echo("[ABE] RECALL " + fixture.zone.key + " fixture " + String(fixture.number) +
                " Preset 1." + String(probes[p].preset) +
                " -> Dimmer=" + ReadProgrammerDimmer() +
                " (expected " + probes[p].expect + ")");
        }
    }

    Cmd("ClearAll");
    Echo("[ABE] RECALL TEST COMPLETE");
    Echo("[ABE] =======================================");
}
