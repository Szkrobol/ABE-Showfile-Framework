import { ABEDiscoveredPatch } from "../Fixtures/Discovery";
import { ABEFixture } from "../Fixtures/Types";
import { FindChildByName, PRESET_POOL_NAMES, ReadPresetPool, SplitPresetAddress } from "../Core/PoolRead";
import { ReadSelectionAttribute } from "../Core/ProgrammerRead";
import { GetRegistryIds, GetRegistryPayload } from "../Core/Registry";
import { GetColorZoneRepresentatives } from "../Presets/Color";
import { ReadPresetColorRGB } from "../Presets/ColorAppearance";
import { GetDimmerZoneRepresentatives } from "../Presets/Dimmer";

/* Read-only checks used by the verify() of the sections. `executed` of a section result = passed checks. */

export interface ABECheck {
    passed: number;
    failed: number;
    notes: string[];
}

export function NewCheck(): ABECheck {
    return { passed: 0, failed: 0, notes: [] };
}

export function Expect(check: ABECheck, condition: boolean, failureMessage: string): void {
    if (condition) {
        check.passed++;
    } else {
        check.failed++;
        check.notes.push("FAIL: " + failureMessage);
    }
}

export function GetAllFixtures(discovery: ABEDiscoveredPatch): ABEFixture[] {
    const result: ABEFixture[] = [];
    for (let z = 0; z < discovery.zones.length; z++) {
        const fixtures = discovery.zones[z].fixtures;
        for (let f = 0; f < fixtures.length; f++) result.push(fixtures[f]);
    }
    return result;
}

/* Every `numbers` entry must exist in preset pool `poolIndex`; with `names`, the name must match as well. */
export function CheckPoolNumbers(
    check: ABECheck,
    poolIndex: number,
    numbers: number[],
    names?: string[],
): void {
    const pool = ReadPresetPool(poolIndex);
    const label = PRESET_POOL_NAMES[String(poolIndex)];

    for (let i = 0; i < numbers.length; i++) {
        const actual = pool[String(numbers[i])];
        Expect(check, actual !== undefined, "Preset " + String(poolIndex) + "." + String(numbers[i]) + " missing in " + label);
        if (actual !== undefined && names !== undefined) {
            Expect(check, actual === names[i],
                "Preset " + String(poolIndex) + "." + String(numbers[i]) + " is '" + actual + "', expected '" + names[i] + "'");
        }
    }
}

/* Store commands of a plan ("Store Preset 5.1004 ...") must all point at existing presets. */
export function CheckPlanInPool(
    check: ABECheck,
    steps: { storeCommand: string | string[] }[],
    getNumber: (command: string | string[]) => string,
): void {
    const pools: { [index: string]: { [no: string]: string } } = {};

    for (let i = 0; i < steps.length; i++) {
        const address = SplitPresetAddress(getNumber(steps[i].storeCommand));
        if (address === null) {
            Expect(check, false, "step " + String(i) + " has no preset address");
            continue;
        }
        const key = String(address.pool);
        if (pools[key] === undefined) pools[key] = ReadPresetPool(address.pool);
        Expect(check, pools[key][String(address.number)] !== undefined,
            "Preset " + String(address.pool) + "." + String(address.number) + " from the plan is missing");
    }
}

/* Registry entries must point at presets that exist, with the same name. */
export function CheckRegistry(check: ABECheck): void {
    const ids = GetRegistryIds();
    const pools: { [index: string]: { [no: string]: string } } = {};

    for (let i = 0; i < ids.length; i++) {
        const fields = GetRegistryPayload(ids[i]).split("|");
        if (fields.length < 9 || fields[1] !== "PRESET") continue;

        const address = SplitPresetAddress(fields[2]);
        if (address === null) {
            Expect(check, false, "registry entry " + ids[i] + " has a malformed number '" + fields[2] + "'");
            continue;
        }

        const key = String(address.pool);
        if (pools[key] === undefined) pools[key] = ReadPresetPool(address.pool);
        const actual = pools[key][String(address.number)];
        Expect(check, actual !== undefined && actual === fields[8],
            "registry " + ids[i] + " -> " + fields[2] + " name '" + fields[8] + "' vs pool '" + String(actual) + "'");
    }
}

/* Recalls Preset 1.1 / 1.6 / 1.11 on the first Dimmer fixture of every zone and reads the programmer. */
export function CheckDimmerRecall(check: ABECheck, discovery: ABEDiscoveredPatch): void {
    const zones = GetDimmerZoneRepresentatives(GetAllFixtures(discovery));
    const probes = [
        { preset: 1, expected: 0 },
        { preset: 6, expected: 50 },
        { preset: 11, expected: 100 },
    ];

    for (let z = 0; z < zones.length; z++) {
        for (let p = 0; p < probes.length; p++) {
            Cmd("ClearAll");
            Cmd("Fixture " + String(zones[z].number));
            Cmd("At Preset 1." + String(probes[p].preset));
            const reading = ReadSelectionAttribute("Dimmer");
            const value = reading.value;
            /* 8-bit channels report 49.8 / 99.6 for 50 / 100 */
            Expect(check, value !== null && Math.abs(Number(value) - probes[p].expected) <= 1,
                zones[z].zone.key + " Preset 1." + String(probes[p].preset) + " gave Dimmer=" + String(value) +
                ", expected " + String(probes[p].expected));
        }
    }

    Cmd("ClearAll");
}

/* Recalls Preset 4.3 (Red) and 4.12 (Blue) per zone and reads ColorRGB (pixel fixtures on their first instance). */
export function CheckColorRecall(check: ABECheck, discovery: ABEDiscoveredPatch): void {
    const zones = GetColorZoneRepresentatives(GetAllFixtures(discovery));

    for (let z = 0; z < zones.length; z++) {
        const red = ReadPresetColorRGB(zones[z], 3);
        Expect(check,
            red.r !== null && red.g !== null && red.b !== null &&
            Number(red.r) >= 99 && Number(red.g) <= 1 && Number(red.b) <= 1,
            zones[z].zone.key + " Preset 4.3 Red gave R=" + String(red.r) + " G=" + String(red.g) + " B=" + String(red.b));

        const blue = ReadPresetColorRGB(zones[z], 12);
        Expect(check,
            blue.r !== null && blue.g !== null && blue.b !== null &&
            Number(blue.b) >= 99 && Number(blue.r) <= 1 && Number(blue.g) <= 1,
            zones[z].zone.key + " Preset 4.12 Blue gave R=" + String(blue.r) + " G=" + String(blue.g) + " B=" + String(blue.b));
    }
}

/* Macro / object existence by pool name under DataPool() (e.g. "Macros", number 1000). */
export function CheckObjectExists(check: ABECheck, poolName: string, number: number, label: string): void {
    const pool: any = FindChildByName(DataPool(), poolName);
    const item: any = pool === null ? null : pool[number];
    Expect(check, item !== null && item !== undefined, label + " (" + poolName + " " + String(number) + ") is missing");
}
