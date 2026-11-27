import { ABEFixture } from "../Fixtures/Types";
import { ReadPresetPool } from "../Core/PoolRead";
import { GROUP_ROLE_ALL, GetZoneGroupNumber } from "../Groups/Numbers";
import { ABEColorDefinition, GetColorDefinitions } from "./Definitions";
import { ABEPresetExecutionResult, ExecutePresetCapturePlan } from "./Builder";
import { ABEPresetCaptureStep } from "./Types";

/*
 * Global Color presets, stage 1 (ported from origin/main, Presets/Color.ts).
 *
 * Every Zone with a color-capable fixture merges its ALL group into the SAME Preset 4.x objects:
 * the first zone stores with /Overwrite (resets the preset), the following zones with /Merge.
 * The colour is a gel from the MA3 gel library, converted by MA3 for each fixture type.
 *
 * Differences from origin/main: execution goes through ExecutePresetCapturePlan (synchronous, like
 * Dimmer) instead of per-zone macros + `Go Macro`; Appearance RGB read-back and its UI are stage 2.
 */

export interface ABEColorCaptureStep extends ABEPresetCaptureStep {
    zoneKey: string;
    presetNumber: number;
}

function Quote(value: string): string {
    let result = "";
    for (let i = 0; i < value.length; i++) {
        const char = value.charAt(i);
        if (char === "\"") result += "\\\"";
        else result += char;
    }
    return result;
}

/* One representative fixture per zone that can take a colour. */
export function GetColorZoneRepresentatives(fixtures: ABEFixture[]): ABEFixture[] {
    const result: ABEFixture[] = [];
    const seen: { [key: string]: boolean } = {};

    for (let i = 0; i < fixtures.length; i++) {
        const fixture = fixtures[i];
        if (!fixture.capabilities.color) continue;
        if (seen[fixture.zone.key]) continue;
        seen[fixture.zone.key] = true;
        result.push(fixture);
    }

    return result;
}

function BuildColorStep(
    definition: ABEColorDefinition,
    fixture: ABEFixture,
    firstZone: boolean,
): ABEColorCaptureStep {
    const zone = fixture.zone;

    return {
        key: "COLOR_" + definition.key + "_" + zone.key,
        name: definition.name,
        zoneKey: zone.key,
        presetNumber: definition.offset,
        selectionCommand: "ClearAll; Group " + String(GetZoneGroupNumber(zone, GROUP_ROLE_ALL)),
        valueCommand: "At Gel \"" + Quote(definition.swatch) + "\".\"" + Quote(definition.gel) + "\"",
        storeCommand:
            "Store Preset 4." + String(definition.offset) +
            " \"" + Quote(definition.name) + "\" " +
            (firstZone ? "/Overwrite" : "/Merge") + " /NoConfirmation",
        clearCommand: "ClearAll",
    };
}

/*
 * `overwrite` false keeps the colours that already exist in the pool untouched (the operator may have tuned them by hand:
 * programmer -> Store /Merge), so only missing ones are created. true (the default) rebuilds every colour from the palette.
 */
export function BuildColorCapturePlan(fixtures: ABEFixture[], overwrite: boolean = true): ABEColorCaptureStep[] {
    const definitions = GetColorDefinitions();
    const zones = GetColorZoneRepresentatives(fixtures);
    const result: ABEColorCaptureStep[] = [];
    const existing: { [no: string]: string } = overwrite ? {} : ReadPresetPool(4);

    for (let d = 0; d < definitions.length; d++) {
        if (!definitions[d].enabled) continue;
        if (existing[String(definitions[d].offset)] !== undefined) continue;
        for (let z = 0; z < zones.length; z++) {
            result.push(BuildColorStep(definitions[d], zones[z], z === 0));
        }
    }

    return result;
}

export function ExecuteColorPresetBuild(fixtures: ABEFixture[], overwrite: boolean = true): ABEPresetExecutionResult {
    const steps = BuildColorCapturePlan(fixtures, overwrite);
    Echo("[ABE] EXECUTE GLOBAL COLOR PRESETS -> " + String(steps.length) + " steps" + (overwrite ? "" : " (existing colours kept)"));
    return ExecutePresetCapturePlan(steps);
}

export function ReportColorPlan(fixtures: ABEFixture[]): void {
    const definitions = GetColorDefinitions();
    const zones = GetColorZoneRepresentatives(fixtures);
    const steps = BuildColorCapturePlan(fixtures);

    Echo("[ABE] =======================================");
    Echo("[ABE] GLOBAL COLOR PRESET PLAN");
    Echo("[ABE] =======================================");
    Echo("[ABE] ZONES WITH COLOR: " + String(zones.length));

    for (let z = 0; z < zones.length; z++) {
        Echo("[ABE]   " + zones[z].zone.key + " -> GROUP " +
            String(GetZoneGroupNumber(zones[z].zone, GROUP_ROLE_ALL)) +
            " (" + zones[z].name + ")");
    }

    for (let d = 0; d < definitions.length; d++) {
        const definition = definitions[d];
        Echo("[ABE]   Preset 4." + String(definition.offset) + " " + definition.name +
            " <- Gel " + definition.swatch + "." + definition.gel);
    }

    for (let i = 0; i < steps.length; i++) {
        Echo("[ABE]   STORE: " + steps[i].storeCommand + "   <- " + steps[i].selectionCommand +
            "; " + String(steps[i].valueCommand));
    }

    Echo("[ABE] COLOR PLAN COMPLETE -> steps=" + String(steps.length));
    Echo("[ABE] =======================================");
}
