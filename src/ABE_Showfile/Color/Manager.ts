import { ABEFixture } from "../Fixtures/Types";
import { ABEColorBuildResult, ABEColorZoneResult } from "./Types";
import { BuildColorMacro, StoreColorMacro, BuildColorZonePlan } from "./Generator";
import { ReadColorZone } from "./Reader";
import { BuildColorAppearances } from "./Appearance";

function ColorFixtures(fixtures: ABEFixture[]): ABEFixture[] {
    const result: ABEFixture[] = [];

    for (let i = 0; i < fixtures.length; i++) {
        if (!fixtures[i].capabilities.color) continue;
        result.push(fixtures[i]);
    }

    return result;
}

export function BuildColorPlan(fixtures: ABEFixture[]): ABEColorBuildResult {
    const zones: ABEColorZoneResult[] = [];
    const colorFixtures = ColorFixtures(fixtures);

    for (let i = 0; i < colorFixtures.length; i++) {
        zones.push(BuildColorZonePlan(colorFixtures[i]));
    }

    return { zones };
}

export function ReportColorPlan(fixtures: ABEFixture[]): void {
    const colorFixtures = ColorFixtures(fixtures);

    Echo("[ABE] =======================================");
    Echo("[ABE] COLOR PRESET PLAN");
    Echo("[ABE] =======================================");

    for (let i = 0; i < colorFixtures.length; i++) {
        const fixture = colorFixtures[i];
        const plan = BuildColorZonePlan(fixture);

        Echo(
            "[ABE] " + fixture.zone.key +
            " " + fixture.zone.name +
            " -> GROUP " + String(plan.selectionGroup) +
            " / MACRO " + String(plan.macroNumber),
        );

        for (let p = 0; p < plan.presets.length; p++) {
            Echo(
                "[ABE]   " + plan.presets[p].definition.name +
                " -> Preset 4." + String(plan.presets[p].presetNumber) +
                " / Gel " + plan.presets[p].definition.swatch +
                "." + plan.presets[p].definition.gel,
            );
        }
    }

    Echo("[ABE] =======================================");
}

export function ExecuteColorPresetBuild(
    fixtures: ABEFixture[],
    readBack: boolean = true,
): ABEColorBuildResult {
    const colorFixtures = ColorFixtures(fixtures);
    const result: ABEColorZoneResult[] = [];

    for (let i = 0; i < colorFixtures.length; i++) {
        const fixture = colorFixtures[i];

        Echo(
            "[ABE] COLOR -> " + fixture.zone.key +
            " " + fixture.name,
        );

        StoreColorMacro(fixture);

        Cmd("Go Macro " + String(BuildColorMacro(fixture).macroNumber));

        let zoneResult = BuildColorZonePlan(fixture);
        if (readBack) {
            zoneResult = ReadColorZone(fixture, zoneResult);
            BuildColorAppearances(fixture, zoneResult);
        }

        result.push(zoneResult);
    }

    return { zones: result };
}
