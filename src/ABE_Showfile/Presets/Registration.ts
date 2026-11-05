import { ABEDiscoveredPatch } from "../Fixtures/Discovery";
import { BuildRegistryId, RegisterObject, UnregisterObjectsByNumbers } from "../Core/Registry";
import { GetStalePaletteRegistryNumbers } from "./Palette";
import { BuildBeamCapturePlan } from "./Beam";
import { BuildGoboPresetPlan, BuildGoboRotationPresetPlan } from "./Gobo";
import { GetColorDefinitions } from "./Definitions";
import { GetGlobalDimmerDefinitions } from "./Dimmer";
import { GetGlobalDimmerPresetNumber } from "./Numbers";

/*
 * Registry registration of generated presets (moved here from Debug/ so that production code - the sections -
 * does not depend on Debug/). Registry version 4: see Core/Registry.ts.
 */

/** "Store Preset 5.1004 \"name\" ..." -> "5.1004" (empty string when the command has no Store Preset). */
export function GetPresetNumberFromStoreCommand(command: string | string[]): string {
    const value = Array.isArray(command) ? (command.length > 0 ? command[0] : "") : command;
    const marker = "Store Preset ";
    const start = value.indexOf(marker);
    if (start < 0) return "";
    const valueStart = start + marker.length;
    const valueEnd = value.indexOf(" \"", valueStart);
    if (valueEnd < 0) return "";
    return value.substring(valueStart, valueEnd).trim();
}

export function RegisterBeamPresetPlan(discovery: ABEDiscoveredPatch): void {
    for (let z = 0; z < discovery.zones.length; z++) {
        const zone = discovery.zones[z];
        if (zone.fixtures.length === 0) continue;
        const fixture = zone.fixtures[0];
        const steps = BuildBeamCapturePlan(fixture);
        for (let i = 0; i < steps.length; i++) {
            const step = steps[i];
            const id = BuildRegistryId(zone.zone.key, fixture.name, "MASTER", "PRESET", step.key);
            const attribute = step.key.indexOf("ZOOM") === 0 ? fixture.capabilities.zoomAttribute :
                step.key.indexOf("FROST") === 0 ? fixture.capabilities.frostAttribute :
                fixture.capabilities.prismAttribute;
            RegisterObject({
                id,
                type: "PRESET",
                number: GetPresetNumberFromStoreCommand(step.storeCommand),
                zone: zone.zone.key,
                fixtureType: fixture.name,
                group: "MASTER",
                attribute: attribute !== null ? attribute : "",
                logicalIndex: i,
                name: step.name,
            });
        }
    }
}

export function RegisterGoboPresetPlan(discovery: ABEDiscoveredPatch): void {
    for (let z = 0; z < discovery.zones.length; z++) {
        const zone = discovery.zones[z];
        if (zone.fixtures.length === 0) continue;
        const fixture = zone.fixtures[0];
        const steps = BuildGoboPresetPlan(fixture);
        for (let i = 0; i < steps.length; i++) {
            const step = steps[i];
            const key = "GOBO_" + step.attribute + "_" + String(step.index);
            RegisterObject({
                id: BuildRegistryId(zone.zone.key, fixture.name, "MASTER", "PRESET", key),
                type: "PRESET",
                number: GetPresetNumberFromStoreCommand(step.storeCommand),
                zone: zone.zone.key,
                fixtureType: fixture.name,
                group: "MASTER",
                attribute: step.attribute,
                logicalIndex: i,
                name: step.name,
            });
        }
    }
}

export function RegisterGoboRotationPresetPlan(discovery: ABEDiscoveredPatch): void {
    for (let z = 0; z < discovery.zones.length; z++) {
        const zone = discovery.zones[z].zone;
        if (discovery.zones[z].fixtures.length === 0) continue;
        const fixture = discovery.zones[z].fixtures[0];
        const steps = BuildGoboRotationPresetPlan(fixture);
        for (let i = 0; i < steps.length; i++) {
            const step = steps[i];
            const key = "GOBO_ROT_" + step.attribute + "_" + String(step.index);
            RegisterObject({
                id: BuildRegistryId(zone.key, fixture.name, "MASTER", "PRESET", key),
                type: "PRESET",
                number: GetPresetNumberFromStoreCommand(step.storeCommand),
                zone: zone.key,
                fixtureType: fixture.name,
                group: "MASTER",
                attribute: step.attribute,
                logicalIndex: i,
                name: step.name,
            });
        }
    }
}

/* Registers the 11 global Dimmer presets (1.1 .. 1.11). */
export function RegisterGlobalDimmerPresets(): void {
    const definitions = GetGlobalDimmerDefinitions();
    for (let i = 0; i < definitions.length; i++) {
        const definition = definitions[i];
        RegisterObject({
            id: BuildRegistryId("GLOBAL", "ALL", "ALL", "PRESET", definition.key),
            type: "PRESET",
            number: "1." + String(GetGlobalDimmerPresetNumber(definition.offset)),
            zone: "GLOBAL",
            fixtureType: "ALL",
            group: "ALL",
            attribute: "Dimmer",
            logicalIndex: i,
            name: definition.name,
        });
    }
}

/* Registers the 18 global Color presets (4.1 .. 4.18). */
export function RegisterGlobalColorPresets(): void {
    const definitions = GetColorDefinitions();
    for (let i = 0; i < definitions.length; i++) {
        const definition = definitions[i];
        if (!definition.enabled) continue;
        RegisterObject({
            id: BuildRegistryId("GLOBAL", "ALL", "ALL", "PRESET", "COLOR_" + definition.key),
            type: "PRESET",
            number: "4." + String(definition.offset),
            zone: "GLOBAL",
            fixtureType: "ALL",
            group: "ALL",
            attribute: "Color",
            logicalIndex: i,
            name: definition.name,
        });
    }
    /* A smaller palette leaves registry entries of the dropped colours (4.N+1..4.36); they would fail Verify All. */
    const stale = UnregisterObjectsByNumbers(GetStalePaletteRegistryNumbers(definitions.length));
    if (stale > 0) Echo("[ABE] COLOR registry: usunięto " + String(stale) + " wpisów po większej palecie");
}
