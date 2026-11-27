import { FindChildByName } from "../Core/PoolRead";
import { ABEZone } from "../Core/Zones";
import { ReadFadeVar } from "../Core/FadeState";
import { ResolveCueFade } from "./FadeSettings";
import { ABEFixture } from "../Fixtures/Types";
import { GetZoneGridGroups, GetZoneLinearGroups } from "../Groups/GridGroups";
import { GetColorZoneRepresentatives } from "./Color";
import { ABEColorDefinition, GetColorDefinitions } from "./Definitions";
import {
    APPEARANCE_COLOR_ALL_BASE,
    APPEARANCE_COLOR_BASE,
    APPEARANCE_COLOR_FX_BASE,
    APPEARANCE_COLOR_INACTIVE_BASE,
    APPEARANCE_COLOR_SELECTED_BASE,
    COLOR_PICKER_DEFAULT_COLOR,
    COLOR_PICKER_DEFAULT_FX_COLOR,
    COLOR_PICKER_FADE_SECONDS,
    COLOR_PICKER_LAYOUT_NUMBER,
    COLOR_PICKER_MACRO_ALL_COLOR,
    COLOR_PICKER_MACRO_ALL_COLOR_HIGH,
    COLOR_PICKER_MACRO_ALL_FX,
    COLOR_PICKER_MACRO_FX_OFFSET,
    COLOR_PICKER_MAX_ZONE_ID,
    COLOR_PICKER_SEQUENCE_OFFSET,
    COLOR_PICKER_SLOT_COLOR,
    COLOR_PICKER_SLOT_FX,
    GetColorPickerAllColorMacroNumber,
} from "./Numbers";
import { MAX_PALETTE_COLORS } from "./Palette";

/*
 * Color picker, after the old TSZ Color Picker. Every zone has two Color presets: the "selected" colour and the FX colour
 * (4.<id*100+1>, 4.<id*100+2>); colour effects use them as their steps (Presets/ColorEffects.ts). A click on a colour copies
 * the global colour 4.<n> into them (`Copy Preset ... /Overwrite` + Label + Assign Appearance).
 *   - Selected colour: one SEQUENCE per zone and colour (zone.start + 400 + n): a standard recipe on the zone's GRID group
 *     with the global colour, so the colour lights and crossfades (CueFade) between colours; its cue command does the copy.
 *     PreferCueAppearance shows the circle (200 + n) while the sequence is off and the circle with a star (300 + n) while it
 *     is on; the next colour overrides it and switches it off (OffWhenOverridden). On a layout the button is the sequence.
 *   - All zones at once: macro 50 + n = `Go Sequence` of that colour in every zone.
 *   - FX colour (global): macro 70 + n copies the colour into every zone's FX preset and swaps the appearances of the FX
 *     macros itself (all circles, this one the FX circle 400 + n). "All zones" buttons show the arrow (500 + n).
 * Facts to confirm on MA3 2.5.1.1 are in docs/GRANDMA3_REFERENCE.md section 10.7 (the old plugin is MA3 1.8).
 */

export type ABEColorPickerSlot = "COLOR" | "FX";

export interface ABEColorPickerMacro {
    number: number;
    name: string;
    appearance: number;
    lines: string[];
}

export interface ABEColorSequencePlan {
    sequence: number;
    name: string;
    zoneKey: string;
    /* GRID group(s) of the zone, one recipe line each, and their LINEAR counterparts (the operator may switch a line) */
    groups: number[];
    alternateGroups: number[];
    /* number of the global colour (Preset 4.<colour>) */
    colour: number;
    command: string;
    activeAppearance: number;
    inactiveAppearance: number;
}

export function IsColorPickerZone(zone: ABEZone): boolean {
    return zone.id >= 1 && zone.id <= COLOR_PICKER_MAX_ZONE_ID;
}

/* One representative fixture per zone that gets picker presets: it has a colour and fits the 4.<id*100+slot> numbering. */
export function GetColorPickerRepresentatives(fixtures: ABEFixture[]): ABEFixture[] {
    const result: ABEFixture[] = [];
    const representatives = GetColorZoneRepresentatives(fixtures);
    for (let i = 0; i < representatives.length; i++) {
        if (IsColorPickerZone(representatives[i].zone)) result.push(representatives[i]);
    }
    return result;
}

export function GetColorPickerZones(fixtures: ABEFixture[]): ABEZone[] {
    const zones: ABEZone[] = [];
    const representatives = GetColorPickerRepresentatives(fixtures);
    for (let i = 0; i < representatives.length; i++) zones.push(representatives[i].zone);
    return zones;
}

function SlotNumber(slot: ABEColorPickerSlot): number {
    return slot === "COLOR" ? COLOR_PICKER_SLOT_COLOR : COLOR_PICKER_SLOT_FX;
}

/* Number inside the Color pool (4.<n>) of the zone's preset. */
export function GetColorPickerPresetNumber(zone: ABEZone, slot: ABEColorPickerSlot): number {
    return zone.id * 100 + SlotNumber(slot);
}

export function GetColorPickerPresetName(zone: ABEZone, slot: ABEColorPickerSlot): string {
    return zone.name + (slot === "COLOR" ? " Color" : " FX Color");
}

/*
 * Macro numbers. `zone` null = every zone at once (the only per-colour macros now: all-zones colour 50 + n (150 + n above 20
 * colours), global FX 70 + n). They never depend on the palette size, see GetColorPickerAllColorMacroNumber.
 * The per-zone numbers (100 * id + n, +20 for FX) belong to the first version and are only used to remove its macros.
 */
export function GetColorPickerMacroNumber(zone: ABEZone | null, slot: ABEColorPickerSlot, colorOffset: number): number {
    if (zone === null) {
        return slot === "COLOR" ? GetColorPickerAllColorMacroNumber(colorOffset) : COLOR_PICKER_MACRO_ALL_FX + colorOffset;
    }
    return zone.id * 100 + (slot === "COLOR" ? 0 : COLOR_PICKER_MACRO_FX_OFFSET) + colorOffset;
}

export function GetColorSequenceNumber(zone: ABEZone, colorOffset: number): number {
    return zone.start + COLOR_PICKER_SEQUENCE_OFFSET + colorOffset;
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

/* The commands a click runs for one zone: copy the colour, keep the label, show the colour's appearance. */
export function BuildColorPickerClickCommands(zone: ABEZone, slot: ABEColorPickerSlot, colorOffset: number): string[] {
    const target = "Preset 4." + String(GetColorPickerPresetNumber(zone, slot));
    return [
        "Copy Preset 4." + String(colorOffset) + " At " + target + " /Overwrite /NoConfirm",
        "Label " + target + " \"" + Quote(GetColorPickerPresetName(zone, slot)) + "\"",
        "Assign Appearance " + String(APPEARANCE_COLOR_BASE + colorOffset) + " At " + target,
    ];
}

/* The colour a zone starts with; a short palette clamps it to its last colour. */
export function GetColorPickerDefaultColor(slot: ABEColorPickerSlot): number {
    const wanted = slot === "COLOR" ? COLOR_PICKER_DEFAULT_COLOR : COLOR_PICKER_DEFAULT_FX_COLOR;
    const count = GetColorDefinitions().length;
    return wanted > count ? count : wanted;
}

function QuoteSingle(command: string): string {
    let result = "'";
    for (let i = 0; i < command.length; i++) result += command.charAt(i) === "'" ? "''" : command.charAt(i);
    return result + "'";
}

/* ----- selected colour: one sequence per zone and colour ----- */

export function BuildColorSequencePlans(fixtures: ABEFixture[]): ABEColorSequencePlan[] {
    const result: ABEColorSequencePlan[] = [];
    const representatives = GetColorPickerRepresentatives(fixtures);
    const definitions = GetColorDefinitions();

    for (let z = 0; z < representatives.length; z++) {
        const zone = representatives[z].zone;
        const groups = GetZoneGridGroups(zone, representatives[z]);
        if (groups.length === 0) continue;
        const alternate = GetZoneLinearGroups(zone, representatives[z]);

        for (let d = 0; d < definitions.length; d++) {
            if (!definitions[d].enabled) continue;
            const offset = definitions[d].offset;
            result.push({
                sequence: GetColorSequenceNumber(zone, offset),
                name: zone.key + " COL " + definitions[d].name,
                zoneKey: zone.key,
                groups,
                alternateGroups: alternate,
                colour: offset,
                command: BuildColorPickerClickCommands(zone, "COLOR", offset).join("; "),
                activeAppearance: APPEARANCE_COLOR_SELECTED_BASE + offset,
                inactiveAppearance: APPEARANCE_COLOR_INACTIVE_BASE + offset,
            });
        }
    }

    return result;
}

export function GetColorSequenceLinePath(sequence: number, line: number): string {
    return "Sequence " + String(sequence) + " Cue 1 Part 1." + String(line);
}

/* cueFade: seconds for cue 1 (T26: layout fade / colour-wheel zone = 0); default keeps the historical 1 s */
export function BuildColorSequenceCommands(plan: ABEColorSequencePlan, cueFade: number | null = COLOR_PICKER_FADE_SECONDS): string[] {
    const sequence = "Sequence " + String(plan.sequence);
    const commands: string[] = ["ClearAll"];

    /* Standard recipe, one line per group, the global colour as its value (verified single-line form, docs 10.6). */
    for (let g = 1; g <= plan.groups.length; g++) {
        const line = GetColorSequenceLinePath(plan.sequence, g);
        commands.push("Store " + line + " /Overwrite /NoConfirm");
        commands.push("Assign Group " + String(plan.groups[g - 1]) + " At " + line);
        commands.push("Assign Preset 4." + String(plan.colour) + " At " + line);
    }

    commands.push("Set " + sequence + " Property \"PreferCueAppearance\" \"Yes\"");
    commands.push("Set " + sequence + " Property \"Priority\" \"Lowest\"");
    commands.push("Set " + sequence + " Property \"OffWhenOverridden\" \"Yes\"");
    commands.push("Assign Appearance " + String(plan.inactiveAppearance) + " At " + sequence);
    commands.push("Assign Appearance " + String(plan.activeAppearance) + " At " + sequence + " Cue 1");
    commands.push("Set " + sequence + " Cue 1 Property \"Command\" " + QuoteSingle(plan.command));
    if (cueFade !== null) commands.push("Set " + sequence + " Cue 1 Property \"CueFade\" \"" + String(cueFade) + "\"");
    commands.push("Label " + sequence + " \"" + Quote(plan.name) + "\"");
    commands.push("Cook " + sequence + " /Overwrite /NoConfirm");
    commands.push("ClearAll");
    return commands;
}

/* ----- all zones at once and the global FX colour: macros ----- */

function MacroName(slot: ABEColorPickerSlot, definition: ABEColorDefinition): string {
    return "ALL " + (slot === "COLOR" ? "COL " : "FX ") + definition.name;
}

function EnabledDefinitions(): ABEColorDefinition[] {
    const result: ABEColorDefinition[] = [];
    const definitions = GetColorDefinitions();
    for (let d = 0; d < definitions.length; d++) {
        if (definitions[d].enabled) result.push(definitions[d]);
    }
    return result;
}

export function BuildColorPickerMacros(zones: ABEZone[]): ABEColorPickerMacro[] {
    const result: ABEColorPickerMacro[] = [];
    const definitions = EnabledDefinitions();
    if (definitions.length === 0 || zones.length === 0) return result;

    /* all zones: Go of every zone's sequence of the colour (the sequences carry the on/off appearance, the macro is static) */
    for (let d = 0; d < definitions.length; d++) {
        const sequences: string[] = [];
        for (let z = 0; z < zones.length; z++) sequences.push(String(GetColorSequenceNumber(zones[z], definitions[d].offset)));
        result.push({
            number: GetColorPickerMacroNumber(null, "COLOR", definitions[d].offset),
            name: MacroName("COLOR", definitions[d]),
            appearance: APPEARANCE_COLOR_ALL_BASE + definitions[d].offset,
            lines: ["Go Sequence " + sequences.join(" + ")],
        });
    }

    /* global FX colour: copy into every zone, then dim all FX macros and light this one (as the old plugin did) */
    const first = definitions[0].offset;
    const last = definitions[definitions.length - 1].offset;
    const resetLine = "Assign Appearance " + String(APPEARANCE_COLOR_INACTIVE_BASE + first) + " Thru " + String(APPEARANCE_COLOR_INACTIVE_BASE + last) +
        " At Macro " + String(GetColorPickerMacroNumber(null, "FX", first)) + " Thru " + String(GetColorPickerMacroNumber(null, "FX", last));
    for (let d = 0; d < definitions.length; d++) {
        let lines: string[] = [];
        for (let z = 0; z < zones.length; z++) lines = lines.concat(BuildColorPickerClickCommands(zones[z], "FX", definitions[d].offset));
        lines.push(resetLine);
        lines.push("Assign Appearance " + String(APPEARANCE_COLOR_FX_BASE + definitions[d].offset) + " At Macro " +
            String(GetColorPickerMacroNumber(null, "FX", definitions[d].offset)));
        result.push({
            number: GetColorPickerMacroNumber(null, "FX", definitions[d].offset),
            name: MacroName("FX", definitions[d]),
            appearance: APPEARANCE_COLOR_INACTIVE_BASE + definitions[d].offset,
            lines,
        });
    }

    return result;
}

/* Same macro syntax as PositionMacro.ts (verified on MA3 2.5.1.1), plus the macro's own appearance. */
export function BuildColorPickerMacroCreationCommands(macro: ABEColorPickerMacro): string[] {
    const commands: string[] = [];
    const base = "Macro " + String(macro.number);
    commands.push("Store " + base + " /Overwrite");
    commands.push("Label " + base + " \"" + Quote(macro.name) + "\"");
    for (let i = 0; i < macro.lines.length; i++) {
        const line = String(i + 1);
        commands.push("Store " + base + "." + line);
        commands.push("Set " + base + "." + line + " Property \"Command\" " + QuoteSingle(macro.lines[i]));
    }
    commands.push("Assign Appearance " + String(macro.appearance) + " At " + base);
    return commands;
}

/* Initial content of a zone's presets: the default colours, through the same commands a click runs. */
export function BuildColorPickerInitCommands(zone: ABEZone): string[] {
    const commands: string[] = [];
    const slots: ABEColorPickerSlot[] = ["COLOR", "FX"];
    for (let s = 0; s < slots.length; s++) {
        const click = BuildColorPickerClickCommands(zone, slots[s], GetColorPickerDefaultColor(slots[s]));
        for (let c = 0; c < click.length; c++) commands.push(click[c]);
    }
    return commands;
}

/*
 * The first version had macros per zone (100*id + n for the selected colour, +20 for FX); sequences and the global FX macros
 * replaced them. They are removed, but only while they still carry ABE's own name ("Z01 COL Red", "Z01 FX Red"): a macro
 * the operator reused stays.
 */
function RemoveLegacyZoneMacros(zones: ABEZone[]): number {
    const pool: any = FindChildByName(DataPool(), "Macros");
    if (pool === null || pool === undefined) return 0;
    const definitions = GetColorDefinitions();
    const slots: ABEColorPickerSlot[] = ["COLOR", "FX"];
    let removed = 0;

    for (let z = 0; z < zones.length; z++) {
        for (let s = 0; s < slots.length; s++) {
            for (let d = 0; d < definitions.length; d++) {
                const number = GetColorPickerMacroNumber(zones[z], slots[s], definitions[d].offset);
                const item: any = pool[number];
                if (item === null || item === undefined) continue;
                if (String(item.name).indexOf(zones[z].key + (slots[s] === "COLOR" ? " COL " : " FX ")) !== 0) continue;
                Cmd("Delete Macro " + String(number) + " /NoConfirm");
                removed++;
            }
        }
    }

    return removed;
}

/*
 * Macros of colours that left the palette (it got smaller). Numbers are fixed per colour, so nothing moves when the size
 * changes. Only ABE's own names ("ALL COL ...", "ALL FX ...") in the picker's number ranges are removed.
 */
function RemoveStalePickerMacros(current: ABEColorPickerMacro[]): number {
    const pool: any = FindChildByName(DataPool(), "Macros");
    if (pool === null || pool === undefined) return 0;
    const wanted: { [number: string]: boolean } = {};
    for (let i = 0; i < current.length; i++) wanted[String(current[i].number)] = true;

    let removed = 0;
    const last = COLOR_PICKER_MACRO_ALL_COLOR_HIGH + MAX_PALETTE_COLORS;
    for (let number = COLOR_PICKER_MACRO_ALL_COLOR + 1; number <= last; number++) {
        if (wanted[String(number)] === true) continue;
        const item: any = pool[number];
        if (item === null || item === undefined) continue;
        const name = String(item.name);
        if (name.indexOf("ALL COL ") !== 0 && name.indexOf("ALL FX ") !== 0) continue;
        Cmd("Delete Macro " + String(number) + " /NoConfirm");
        removed++;
    }
    return removed;
}

/* Sequence numbers of the colours above the current palette size (36 at most), per zone: candidates for removal. */
export function GetStalePickerSequenceNumbers(zone: ABEZone, paletteSize: number): number[] {
    const result: number[] = [];
    for (let offset = paletteSize + 1; offset <= MAX_PALETTE_COLORS; offset++) result.push(GetColorSequenceNumber(zone, offset));
    return result;
}

/* Colour sequences left over from a larger palette. Only ABE's own names ("<zone key> COL ...") are removed. */
function RemoveStalePickerSequences(zones: ABEZone[]): number {
    const pool: any = FindChildByName(DataPool(), "Sequences");
    if (pool === null || pool === undefined) return 0;

    let removed = 0;
    for (let z = 0; z < zones.length; z++) {
        const numbers = GetStalePickerSequenceNumbers(zones[z], GetColorDefinitions().length);
        for (let i = 0; i < numbers.length; i++) {
            const item: any = pool[numbers[i]];
            if (item === null || item === undefined) continue;
            if (String(item.name).indexOf(zones[z].key + " COL ") !== 0) continue;
            Cmd("Delete Sequence " + String(numbers[i]) + " /NoConfirm");
            removed++;
        }
    }
    return removed;
}

function IsOk(result: any): boolean {
    return result !== null && result !== undefined && String(result) === "OK";
}

/* Runs the commands in order; the first one MA3 does not answer "OK" to stops the list (noted under `label`). */
export function RunAll(commands: string[], label: string, notes: string[]): boolean {
    for (let i = 0; i < commands.length; i++) {
        if (!IsOk(Cmd(commands[i]))) {
            notes.push(label + ": komenda odrzucona -> " + commands[i]);
            return false;
        }
    }
    return true;
}

/* Writes the zones' presets, the colour sequences and the macros (idempotent: Overwrite). A rejected command stops that object only. */
export function ExecuteColorPickerBuild(fixtures: ABEFixture[]): { executed: number; failed: number; notes: string[] } {
    const zones = GetColorPickerZones(fixtures);
    const notes: string[] = [];
    let executed = 0;
    let failed = 0;

    /* The global colours (section "color") and their appearances (section "color_appearance") must exist first. */
    Echo("[ABE] COLOR PICKER -> " + String(zones.length) + " zones");
    for (let z = 0; z < zones.length; z++) {
        if (RunAll(BuildColorPickerInitCommands(zones[z]), "presety " + zones[z].key, notes)) executed++;
        else failed++;
    }

    const sequences = BuildColorSequencePlans(fixtures);
    for (let s = 0; s < sequences.length; s++) {
        const zoneId = Number(sequences[s].zoneKey.substring(1));
        const cueFade = ResolveCueFade(COLOR_PICKER_LAYOUT_NUMBER, zoneId, true, ReadFadeVar, COLOR_PICKER_FADE_SECONDS);
        if (RunAll(BuildColorSequenceCommands(sequences[s], cueFade), "sekwencja " + String(sequences[s].sequence) + " " + sequences[s].name, notes)) executed++;
        else failed++;
    }

    const removed = RemoveLegacyZoneMacros(zones);
    if (removed > 0) notes.push("usunięto " + String(removed) + " dawnych makr per strefa (zastąpiły je sekwencje i globalny FX)");

    /*
     * `Store Macro N /Overwrite` keeps lines beyond the new ones, so the lines of an existing macro are cleared first. The macro
     * itself must NOT be deleted: a layout button that points at it disappears from the layout with it.
     */
    const macroPool: any = FindChildByName(DataPool(), "Macros");
    const macros = BuildColorPickerMacros(zones);
    for (let m = 0; m < macros.length; m++) {
        const existing: any = macroPool === null || macroPool === undefined ? null : macroPool[macros[m].number];
        if (existing !== null && existing !== undefined) Cmd("Delete Macro " + String(macros[m].number) + ".1 Thru /NoConfirm");
        if (RunAll(BuildColorPickerMacroCreationCommands(macros[m]), "makro " + String(macros[m].number) + " " + macros[m].name, notes)) executed++;
        else failed++;
    }

    const stale = RemoveStalePickerMacros(macros);
    if (stale > 0) notes.push("usunięto " + String(stale) + " makr po innym rozmiarze palety");

    const staleSequences = RemoveStalePickerSequences(zones);
    if (staleSequences > 0) notes.push("usunięto " + String(staleSequences) + " sekwencji po innym rozmiarze palety");

    /* The default FX colour is what the zones' FX presets hold now, so its button starts lit. */
    const defaultFx = GetColorPickerDefaultColor("FX");
    Cmd("Assign Appearance " + String(APPEARANCE_COLOR_FX_BASE + defaultFx) + " At Macro " + String(GetColorPickerMacroNumber(null, "FX", defaultFx)));

    Cmd("ClearAll");
    return { executed, failed, notes };
}
