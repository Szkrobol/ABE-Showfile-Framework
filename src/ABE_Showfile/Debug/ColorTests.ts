import { ABEDiscoveredPatch } from "../Fixtures/Discovery";
import { ABEFixture } from "../Fixtures/Types";
import { ExecuteColorPresetBuild, GetColorZoneRepresentatives, ReportColorPlan } from "../Presets/Color";
import { GROUP_ROLE_ALL, GetZoneGroupNumber } from "../Groups/Numbers";
import { ReadSelectionAttribute } from "./ProgrammerRead";
import { ExecuteColorAppearanceBuild } from "../Presets/ColorAppearance";
import { RegisterGlobalColorPresets } from "../Presets/Registration";

export { RegisterGlobalColorPresets };

function GetAllFixtures(discovery: ABEDiscoveredPatch): ABEFixture[] {
    const result: ABEFixture[] = [];
    for (let z = 0; z < discovery.zones.length; z++) {
        const fixtures = discovery.zones[z].fixtures;
        for (let f = 0; f < fixtures.length; f++) result.push(fixtures[f]);
    }
    return result;
}

/* ABE_Debug=34: WRITES Appearance 101..118 (read back from the presets) and assigns them to Preset 4.1..4.18. */
export function TestColorAppearanceBuildExecute(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] COLOR APPEARANCE BUILD EXECUTE");
    Echo("[ABE] =======================================");
    const result = ExecuteColorAppearanceBuild(GetAllFixtures(discovery));
    Echo("[ABE] =======================================");
    Echo("[ABE] COLOR APPEARANCE COMPLETE -> applied=" + String(result.applied) + " unavailable=" + String(result.unavailable));
    Echo("[ABE] =======================================");
}

/*
 * ABE_Debug=38: read-only recall check of the global Color presets (programmer only, nothing is stored).
 * For every zone with colour: ClearAll; Group <ALL>; At Preset 4.<n>; read ColorRGB_R/G/B (scanning the
 * selection, so pixel fixtures are read on their instances).
 */
export function TestColorRecall(discovery: ABEDiscoveredPatch): void {
    const zones = GetColorZoneRepresentatives(GetAllFixtures(discovery));
    const probes = [
        { preset: 3, label: "Red", expect: "R=100 G=0 B=0" },
        { preset: 12, label: "Blue", expect: "R=0 G=0 B=100" },
    ];

    Echo("[ABE] =======================================");
    Echo("[ABE] GLOBAL COLOR RECALL TEST (programmer only)");
    Echo("[ABE] =======================================");

    for (let z = 0; z < zones.length; z++) {
        const fixture = zones[z];
        const group = GetZoneGroupNumber(fixture.zone, GROUP_ROLE_ALL);

        for (let p = 0; p < probes.length; p++) {
            Cmd("ClearAll");
            Cmd("Group " + String(group));
            Cmd("At Preset 4." + String(probes[p].preset));

            let r = ReadSelectionAttribute("ColorRGB_R");
            let g = ReadSelectionAttribute("ColorRGB_G");
            let b = ReadSelectionAttribute("ColorRGB_B");
            let via = "Group " + String(group);

            /*
             * Multi-instance fixtures keep ColorRGB_* on their instances, which the ALL group (main objects) does
             * not select. Retry on the first instance: `Fixture <number>.1`.
             */
            /* Instance paths seen in the raw hierarchy: N.1 (cell), N.1.1 (leaf under a module), N.2.1. */
            const instancePaths = ["1", "1.1", "2.1"];
            for (let i = 0; r.value === null && i < instancePaths.length; i++) {
                Cmd("ClearAll");
                Cmd("Fixture " + String(fixture.number) + "." + instancePaths[i]);
                Cmd("At Preset 4." + String(probes[p].preset));
                r = ReadSelectionAttribute("ColorRGB_R");
                g = ReadSelectionAttribute("ColorRGB_G");
                b = ReadSelectionAttribute("ColorRGB_B");
                via = "Fixture " + String(fixture.number) + "." + instancePaths[i];
            }

            Echo("[ABE] COLORRECALL " + fixture.zone.key + " " + fixture.name +
                " Preset 4." + String(probes[p].preset) + " " + probes[p].label + " via " + via +
                " -> R=" + String(r.value) + " G=" + String(g.value) + " B=" + String(b.value) +
                " (expected " + probes[p].expect + ") scanned=" + String(r.scanned) +
                " note=" + r.note + "/" + g.note + "/" + b.note);
        }
    }

    Cmd("ClearAll");
    Echo("[ABE] COLOR RECALL TEST COMPLETE");
    Echo("[ABE] =======================================");
}

/* ABE_Debug=32: read-only plan of the global Color presets (nothing is written). */
export function TestColorPlan(discovery: ABEDiscoveredPatch): void {
    ReportColorPlan(GetAllFixtures(discovery));
    Echo("[ABE] NOTHING WAS WRITTEN TO THE SHOWFILE");
}

/* ABE_Debug=33: WRITES Preset 4.1..4.18 (/Overwrite first zone, /Merge the rest). */
export function TestColorBuildExecute(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] GLOBAL COLOR BUILD EXECUTE");
    Echo("[ABE] =======================================");
    Cmd("ClearAll");
    const result = ExecuteColorPresetBuild(GetAllFixtures(discovery));
    RegisterGlobalColorPresets();
    Cmd("ClearAll");
    Echo("[ABE] =======================================");
    Echo("[ABE] COLOR BUILD COMPLETE -> created=" + String(result.executed) + " failed=" + String(result.failed));
    Echo("[ABE] REGISTRY UPDATED");
    Echo("[ABE] =======================================");
}
