import { ABEDiscoveredPatch } from "../Fixtures/Discovery";
import { ABEFixture } from "../Fixtures/Types";
import { FindChildByName, GetPresetPool, PRESET_POOL_NAMES, ReadPresetPool, SplitPresetAddress } from "../Core/PoolRead";
import { GetSelectionUiChannels, ReadSelectionAttribute, ReadSelectionPhysicalAll } from "../Core/ProgrammerRead";
import { GROUP_ROLE_MASTER, GetZoneGroupNumber } from "../Groups/Numbers";
import { PAN_REFERENCE_MISSING_NOTE, ReadZonePanReference } from "../Presets/PanReference";
import { ClassifyFanEnds } from "../Presets/PanFan";
import { APPEARANCE_COLOR_BASE, COLOR_PICKER_LAYOUT_NUMBER, PRESET_POSITION_FAN_IN_LOW, PRESET_POSITION_FAN_OUT_LOW } from "../Presets/Numbers";
import { ABEEffectRecipePlan, BuildEffectRecipePlan, GetEffectGroups, GetEffectRecipeLinePath, LeadingNumber } from "../Presets/EffectRecipes";
import { GetRegistryIds, GetRegistryPayload } from "../Core/Registry";
import { GetColorZoneRepresentatives } from "../Presets/Color";
import { GetColorDefinitions } from "../Presets/Definitions";
import { ReadPresetColorRGB } from "../Presets/ColorAppearance";
import {
    ABEColorPickerSlot,
    BuildColorPickerMacros,
    BuildColorSequencePlans,
    GetColorPickerPresetName,
    GetColorPickerPresetNumber,
    GetColorPickerZones,
    GetColorSequenceLinePath,
} from "../Presets/ColorPicker";
import { GetDimmerZoneRepresentatives } from "../Presets/Dimmer";
import { BuildCurrentColorLayoutPlan, GetColorLayoutElementCount } from "../Presets/ColorLayout";
import { ABEFxLayoutConfig, BuildCurrentFxLayoutPlan, BuildFxMacros } from "../Presets/FxLayout";
import { GetLayoutElementCount } from "../Presets/LayoutEngine";
import { BuildCurrentPosLayoutPlan, GetPosKinds, GetPosRows, GetPosSequenceNumber } from "../Presets/PosLayout";
import { LAYOUT_POS_NUMBER } from "../Presets/Numbers";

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

/*
 * Recalls FAN IN LOW / FAN OUT LOW on each zone master and reads Pan in degrees. The ends of the fan must be exactly the
 * operator's two references (2.23 / 2.24) and FAN OUT must be the reverse of FAN IN. The direction against the selection
 * order is NOT asserted (in some zones the fan runs the other way round - the operator mirrors max/min per zone): a
 * reversed fan is only reported. Zones without references are only reported, they do not fail.
 */
export function CheckPanFan(check: ABECheck, discovery: ABEDiscoveredPatch): void {
    const tolerance = 0.5;
    for (let z = 0; z < discovery.zones.length; z++) {
        const zone = discovery.zones[z];
        if (zone.fixtures.length < 2) continue;
        const key = zone.zone.key;
        const pan = ReadZonePanReference(zone.zone);
        if (pan === null) {
            check.notes.push("INFO: " + PAN_REFERENCE_MISSING_NOTE + key);
            continue;
        }

        const presets = [
            { preset: PRESET_POSITION_FAN_IN_LOW, name: "FAN IN LOW" },
            { preset: PRESET_POSITION_FAN_OUT_LOW, name: "FAN OUT LOW" },
        ];
        const readings: number[][] = [];
        for (let p = 0; p < presets.length; p++) {
            Cmd("ClearAll");
            Cmd("Group " + String(GetZoneGroupNumber(zone.zone, GROUP_ROLE_MASTER)));
            Cmd("At Preset 2." + String(presets[p].preset));
            const values = ReadSelectionPhysicalAll("Pan");
            readings.push(values);
            Expect(check, values.length >= 2, key + " " + presets[p].name + ": Pan read for " + String(values.length) + " fixtures");
            if (values.length < 2) continue;

            const ends = ClassifyFanEnds(values, pan.max, pan.min, tolerance);
            Expect(check, ends !== "mismatch",
                key + " " + presets[p].name + ": ends Pan=" + String(values[0]) + " / " + String(values[values.length - 1]) +
                ", expected " + String(pan.max) + " / " + String(pan.min));
            if (p === 0 && ends === "reversed") {
                check.notes.push("INFO: " + key + " FAN IN LOW biegnie odwrotnie do kolejności selekcji (pierwsza fixtura " +
                    String(values[0]) + ", referencja max " + String(pan.max) + ")");
            }
        }

        if (readings[0].length >= 2 && readings[1].length >= 2) {
            const inFirst = readings[0][0];
            const inLast = readings[0][readings[0].length - 1];
            const outFirst = readings[1][0];
            const outLast = readings[1][readings[1].length - 1];
            Expect(check, Math.abs(outFirst - inLast) <= tolerance && Math.abs(outLast - inFirst) <= tolerance,
                key + ": FAN OUT is not the reverse of FAN IN (" + String(outFirst) + "/" + String(outLast) + " vs " + String(inFirst) + "/" + String(inLast) + ")");
        }
    }
    Cmd("ClearAll");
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

/* Preset number of the palette colour with this key ("RED"), or 0 when the palette has none. */
function FindColorPresetNumber(key: string): number {
    const definitions = GetColorDefinitions();
    for (let d = 0; d < definitions.length; d++) {
        if (definitions[d].key === key) return definitions[d].offset;
    }
    return 0;
}

/*
 * Recalls the palette's Red and Blue per zone and reads ColorRGB (pixel fixtures on their first instance). Skipped for a
 * colour the palette does not have. The other channels may be up to 20 so a slightly hand-tuned Red/Blue still passes.
 */
export function CheckColorRecall(check: ABECheck, discovery: ABEDiscoveredPatch): void {
    const zones = GetColorZoneRepresentatives(GetAllFixtures(discovery));
    const redNumber = FindColorPresetNumber("RED");
    const blueNumber = FindColorPresetNumber("BLUE");

    for (let z = 0; z < zones.length; z++) {
        if (redNumber > 0) {
            const red = ReadPresetColorRGB(zones[z], redNumber);
            Expect(check,
                red.r !== null && red.g !== null && red.b !== null &&
                Number(red.r) >= 99 && Number(red.g) <= 20 && Number(red.b) <= 20,
                zones[z].zone.key + " Preset 4." + String(redNumber) + " Red gave R=" + String(red.r) + " G=" + String(red.g) + " B=" + String(red.b));
        }

        if (blueNumber > 0) {
            const blue = ReadPresetColorRGB(zones[z], blueNumber);
            Expect(check,
                blue.r !== null && blue.g !== null && blue.b !== null &&
                Number(blue.b) >= 99 && Number(blue.r) <= 20 && Number(blue.g) <= 20,
                zones[z].zone.key + " Preset 4." + String(blueNumber) + " Blue gave R=" + String(blue.r) + " G=" + String(blue.g) + " B=" + String(blue.b));
        }
    }
}

/* First run of digits in a text such as "112 'ABE Blue'" or "Appearance 112" (null when there is none). */
function FirstInteger(text: string): number | null {
    let start = -1;
    for (let i = 0; i < text.length; i++) {
        const c = text.charAt(i);
        const isDigit = c >= "0" && c <= "9";
        if (isDigit && start < 0) start = i;
        if (!isDigit && start >= 0) return Number(text.substring(start, i));
    }
    return start >= 0 ? Number(text.substring(start)) : null;
}

/*
 * Color picker: each zone's COLOR / FX presets exist under their numbers and names, recall to a complete RGB on the zone
 * (the content copied from a global colour), every colour sequence is built, and every macro exists.
 */
export function CheckColorPicker(check: ABECheck, discovery: ABEDiscoveredPatch): void {
    const fixtures = GetAllFixtures(discovery);
    const zones = GetColorPickerZones(fixtures);
    const representatives = GetColorZoneRepresentatives(fixtures);
    const pool = ReadPresetPool(4);
    const slots: ABEColorPickerSlot[] = ["COLOR", "FX"];

    for (let z = 0; z < zones.length; z++) {
        for (let s = 0; s < slots.length; s++) {
            const number = GetColorPickerPresetNumber(zones[z], slots[s]);
            const name = GetColorPickerPresetName(zones[z], slots[s]);
            const actual = pool[String(number)];
            Expect(check, actual !== undefined, "Preset 4." + String(number) + " (" + name + ") is missing");
            if (actual === undefined) continue;
            Expect(check, actual === name, "Preset 4." + String(number) + " is '" + actual + "', expected '" + name + "'");

            for (let r = 0; r < representatives.length; r++) {
                if (representatives[r].zone.key !== zones[z].key) continue;
                const rgb = ReadPresetColorRGB(representatives[r], number);
                const complete = rgb.r !== null && rgb.g !== null && rgb.b !== null;
                Expect(check, complete,
                    zones[z].key + " Preset 4." + String(number) + " gave no complete RGB (R=" + String(rgb.r) + " G=" + String(rgb.g) + " B=" + String(rgb.b) + ")");
                if (!complete) continue;

                /* The appearance names the global colour that was copied ("112 'ABE Blue'" -> 4.12); the content must match it. */
                const handle: any = GetPresetPool(4)[number];
                const appearance = FirstInteger(handle === null || handle === undefined ? "" : ReadTextProperty(handle, "APPEARANCE"));
                if (appearance === null) {
                    check.notes.push("INFO: " + zones[z].key + " Preset 4." + String(number) + " has no readable appearance, content not compared");
                    continue;
                }
                const source = ReadPresetColorRGB(representatives[r], appearance - APPEARANCE_COLOR_BASE);
                Expect(check,
                    source.r !== null && source.g !== null && source.b !== null &&
                    Math.abs(Number(rgb.r) - Number(source.r)) <= 1 && Math.abs(Number(rgb.g) - Number(source.g)) <= 1 &&
                    Math.abs(Number(rgb.b) - Number(source.b)) <= 1,
                    zones[z].key + " Preset 4." + String(number) + " RGB " + String(rgb.r) + "/" + String(rgb.g) + "/" + String(rgb.b) +
                    " differs from the global colour 4." + String(appearance - APPEARANCE_COLOR_BASE) + " named by its appearance");
            }
        }
    }

    CheckColorSequences(check, discovery);

    const macros = BuildColorPickerMacros(zones);
    for (let m = 0; m < macros.length; m++) CheckObjectExists(check, "Macros", macros[m].number, macros[m].name);
}

function NumberOrZero(value: any): number {
    if (value === null || value === undefined) return 0;
    return Number(value);
}

/* Reads a text property of an object handle ("" when it cannot be read). */
function ReadTextProperty(handle: any, name: string): string {
    try {
        const raw: any = handle.Get(handle, name);
        if (raw === null || raw === undefined) return "";
        return String(raw);
    } catch (err) {
        return "";
    }
}

/*
 * Effect sequences are phaser recipes: each planned sequence must exist under its number and name, and its recipe line
 * ("Sequence N Cue 1 Part 0.1") must carry the planned group, Shape, speed and phase range. The line is read with
 * ObjectList (same address shape as the bridge's obj_dump) and its properties SELECTION / SHAPE / SPEEDFROMX / PHASETOX.
 */
export function CheckEffectRecipes(check: ABECheck, discovery: ABEDiscoveredPatch): void {
    CheckEffectRecipePlan(check, BuildEffectRecipePlan(GetAllFixtures(discovery)));
}

/* One recipe line per group of the item (several groups = domain GRID groups), each with the planned group. */
export function CheckEffectRecipePlan(check: ABECheck, plan: ABEEffectRecipePlan[]): void {
    const pool: any = FindChildByName(DataPool(), "Sequences");
    for (let i = 0; i < plan.length; i++) {
        const item = plan[i];
        const sequence: any = pool === null || pool === undefined ? null : pool[item.sequence];
        const exists = sequence !== null && sequence !== undefined;
        Expect(check, exists, "Sequence " + String(item.sequence) + " (" + item.name + ") is missing");
        if (!exists) continue;
        Expect(check, String(sequence.name) === item.name,
            "Sequence " + String(item.sequence) + " is '" + String(sequence.name) + "', expected '" + item.name + "'");

        const groups = GetEffectGroups(item);
        for (let g = 1; g <= groups.length; g++) {
            const path = GetEffectRecipeLinePath(item.sequence, g);
            const line = ReadRecipeLine(path);
            const hasLine = line !== null && line !== undefined;
            Expect(check, hasLine, item.name + ": brak linii receptury " + path);
            if (!hasLine) continue;

            /* Get returns object addresses here: "Group 1000", "Shape 1" (verified 2026-10-25). */
            const selection = ReadTextProperty(line, "SELECTION").trim();
            Expect(check, IsGridOrLinear(selection, groups[g - 1], item.alternateGroups === undefined ? undefined : item.alternateGroups[g - 1]),
                item.name + " (linia " + String(g) + "): selekcja '" + selection + "', oczekiwano 'Group " + String(groups[g - 1]) +
                "' (GRID) lub jej odpowiednika LINEAR");

            const shape = ReadTextProperty(line, "SHAPE").trim();
            Expect(check, shape === "Shape " + String(item.shape.shape),
                item.name + ": kształt '" + shape + "', oczekiwano 'Shape " + String(item.shape.shape) + " (" + item.shape.name + ")'");

            const speed = LeadingNumber(ReadTextProperty(line, "SPEEDFROMX"));
            Expect(check, speed !== null && Math.abs(speed - item.speed) <= 0.01,
                item.name + ": SpeedFromX=" + String(speed) + ", oczekiwano " + String(item.speed));

            const phaseTo = LeadingNumber(ReadTextProperty(line, "PHASETOX"));
            Expect(check, phaseTo !== null && Math.abs(phaseTo - item.phaseTo) <= 0.01,
                item.name + ": PhaseToX=" + String(phaseTo) + ", oczekiwano " + String(item.phaseTo));
        }
    }
}

/* A recipe line holds its GRID group or, after the operator's switch, the LINEAR counterpart. */
function IsGridOrLinear(selection: string, grid: number, linear: number | undefined): boolean {
    if (selection === "Group " + String(grid)) return true;
    return linear !== undefined && selection === "Group " + String(linear);
}

/* The recipe line object at an address such as "Sequence 1201 Cue 1 Part 0.1" (null when it does not exist). */
function ReadRecipeLine(path: string): any {
    try {
        const list: any = ObjectList(path);
        return list === null || list === undefined ? null : list[1];
    } catch (err) {
        return null;
    }
}

/* Colour sequences of the picker: exist under their number and name; each recipe line has the planned group and the colour. */
export function CheckColorSequences(check: ABECheck, discovery: ABEDiscoveredPatch): void {
    const plan = BuildColorSequencePlans(GetAllFixtures(discovery));
    const pool: any = FindChildByName(DataPool(), "Sequences");
    for (let i = 0; i < plan.length; i++) {
        const item = plan[i];
        const sequence: any = pool === null || pool === undefined ? null : pool[item.sequence];
        const exists = sequence !== null && sequence !== undefined;
        Expect(check, exists, "Sequence " + String(item.sequence) + " (" + item.name + ") is missing");
        if (!exists) continue;
        Expect(check, String(sequence.name) === item.name,
            "Sequence " + String(item.sequence) + " is '" + String(sequence.name) + "', expected '" + item.name + "'");

        for (let g = 1; g <= item.groups.length; g++) {
            const path = GetColorSequenceLinePath(item.sequence, g);
            const line = ReadRecipeLine(path);
            const hasLine = line !== null && line !== undefined;
            Expect(check, hasLine, item.name + ": brak linii receptury " + path);
            if (!hasLine) continue;

            const selection = ReadTextProperty(line, "SELECTION").trim();
            Expect(check, IsGridOrLinear(selection, item.groups[g - 1], item.alternateGroups[g - 1]),
                item.name + " (linia " + String(g) + "): selekcja '" + selection + "', oczekiwano 'Group " + String(item.groups[g - 1]) +
                "' (GRID) lub jej odpowiednika LINEAR");

            const preset = ReadTextProperty(line, "PRESET");
            Expect(check, preset.indexOf("4." + String(item.colour)) >= 0 || FirstInteger(preset) === item.colour,
                item.name + " (linia " + String(g) + "): preset '" + preset + "', oczekiwano 4." + String(item.colour));
        }
    }
}

/*
 * Colour layout: it exists and is not empty. The element count is only reported against the plan: the operator arranges the
 * layout by hand (removing or adding buttons is legitimate), so a different count is a note, not a failure.
 */
export function CheckColorLayout(check: ABECheck, discovery: ABEDiscoveredPatch): void {
    const plan = BuildCurrentColorLayoutPlan(GetAllFixtures(discovery));
    const count = GetColorLayoutElementCount();
    Expect(check, count !== null, "Layout " + String(COLOR_PICKER_LAYOUT_NUMBER) + " is missing");
    if (count === null) return;
    Expect(check, count > 1, "Layout " + String(COLOR_PICKER_LAYOUT_NUMBER) + " is empty (" + String(count) + " elements)");
    if (count !== plan.length) {
        check.notes.push("INFO: layout " + String(COLOR_PICKER_LAYOUT_NUMBER) + " ma " + String(count) + " elementów, plan zakłada " + String(plan.length));
    }
}

/* An FX layout (11 / 12): exists, is not empty (when any zone is shown) and its buttons point at existing objects. */
export function CheckFxLayout(check: ABECheck, config: ABEFxLayoutConfig, discovery: ABEDiscoveredPatch): void {
    const fixtures = GetAllFixtures(discovery);
    const plan = BuildCurrentFxLayoutPlan(config, fixtures);
    const count = GetLayoutElementCount(config.layoutNumber);
    Expect(check, count !== null, "Layout " + String(config.layoutNumber) + " is missing");
    if (count === null) return;
    if (plan.length > 0) Expect(check, count > 1, "Layout " + String(config.layoutNumber) + " is empty (" + String(count) + " elements)");
    if (count !== plan.length) {
        check.notes.push("INFO: layout " + String(config.layoutNumber) + " ma " + String(count) + " elementów, plan zakłada " + String(plan.length));
    }
    const macros = BuildFxMacros(config, config.rows(fixtures));
    for (let m = 0; m < macros.length; m++) CheckObjectExists(check, "Macros", macros[m].number, "Makro FX '" + macros[m].name + "'");
}

/* Layout 13 POS: layout present and non-empty, every zone x kind sequence exists. */
export function CheckPosLayout(check: ABECheck, discovery: ABEDiscoveredPatch): void {
    const fixtures = GetAllFixtures(discovery);
    const plan = BuildCurrentPosLayoutPlan(fixtures);
    const count = GetLayoutElementCount(LAYOUT_POS_NUMBER);
    Expect(check, count !== null, "Layout " + String(LAYOUT_POS_NUMBER) + " is missing");
    if (count !== null) {
        if (plan.length > 0) Expect(check, count > 1, "Layout " + String(LAYOUT_POS_NUMBER) + " is empty (" + String(count) + " elements)");
        if (count !== plan.length) {
            check.notes.push("INFO: layout " + String(LAYOUT_POS_NUMBER) + " ma " + String(count) + " elementów, plan zakłada " + String(plan.length));
        }
    }
    const kinds = GetPosKinds();
    const rows = GetPosRows(fixtures);
    for (let r = 0; r < rows.length; r++) {
        for (let k = 0; k < kinds.length; k++) {
            CheckObjectExists(check, "Sequences", GetPosSequenceNumber(rows[r].zone, k + 1), "Sekwencja POS " + rows[r].zone.key + " " + kinds[k].label);
        }
    }
}

/* Macro / object existence by pool name under DataPool() (e.g. "Macros", number 1000). */
export function CheckObjectExists(check: ABECheck, poolName: string, number: number, label: string): void {
    const pool: any = FindChildByName(DataPool(), poolName);
    const item: any = pool === null ? null : pool[number];
    Expect(check, item !== null && item !== undefined, label + " (" + poolName + " " + String(number) + ") is missing");
}
