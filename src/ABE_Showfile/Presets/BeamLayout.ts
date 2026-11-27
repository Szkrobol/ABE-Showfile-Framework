import { ReadFamilyVar } from "../Core/FamilyState";
import { ABEZone } from "../Core/Zones";
import { ABELayoutElement, LayoutLabel, LayoutTile } from "./LayoutEngine";
import { FilterZonesByFamily } from "./LayoutFamilies";
import { BuildCueFadeCommands } from "./FadeSettings";
import { ABECurrentLayoutElement, DiffLayout } from "./LayoutSync";
import { OPT_APPEARANCE_OFF_BASE, OPT_APPEARANCE_ON_BASE, OPT_IMAGE_BASE, OPT_MAX_SLOTS, OPT_SEQUENCE_OFFSET } from "./Numbers";

/*
 * Layout 15 BEAM/OPT (T24), pure logic (no MA3 calls; the MA3 side is Presets/BeamLayoutExec.ts).
 *
 * Unlike Position / Colour / Dimmer, the optics presets are ZONE-LOCAL [FAKT: Gobo.ts Store Preset 3.<zone.start + i>,
 * Beam.ts 5.<zone.start + offset>, Focus.ts 6.<zone.start + offset>]: their number and count come from the fixture type
 * (channel sets of the wheels), so there is no fixed column per kind. A row is therefore built from the presets that exist for
 * the zone: [zone label] [one button per preset, in pool order Gobo -> Beam -> Zoom].
 * A button is a single-cue sequence (zone.start + 600 + slot): cue = zone master group + the preset (like the POS singles).
 * Placeholder presets (empty value command: Iris, prism rotation, Focus, gobo rotation) are not given a button.
 */

export type ABEOptKind = "GOBO" | "PRISM" | "FROST" | "BEAM" | "ZOOM";

export interface ABEOptEntry {
    kind: ABEOptKind;
    /* preset pool of the preset: 3 Gobo, 5 Beam, 6 Focus / Zoom */
    pool: number;
    /* preset number inside the pool (zone.start + offset) */
    preset: number;
    key: string;
    label: string;
}

export interface ABEOptRow {
    zone: ABEZone;
    /* the zone's master group (the one the presets were captured with) */
    group: number;
    entries: ABEOptEntry[];
    /* presets above the 99-slot limit (not given a button); undefined = none */
    dropped?: number;
}

function Lower(value: string): string {
    return value.toLowerCase();
}

/* Beam step key (Beam.ts: "BEAM_<ATTRIBUTE>_<n>", prism wheel keys contain PRISM) -> kind. */
export function ClassifyBeamKey(key: string): ABEOptKind {
    const upper = key.toUpperCase();
    if (upper.indexOf("PRISM") >= 0) return "PRISM";
    if (upper.indexOf("FROST") >= 0) return "FROST";
    return "BEAM";
}

/*
 * Entries of one zone from the (already filtered: placeholders out) capture steps of the three modules. `steps` carry the preset
 * number as written in their store command (pool.number) so the layout points at exactly what the build stores.
 */
export interface ABEOptSource {
    pool: number;
    preset: number;
    key: string;
    label: string;
}

export function BuildOptEntries(gobo: ABEOptSource[], beam: ABEOptSource[], zoom: ABEOptSource[]): ABEOptEntry[] {
    const result: ABEOptEntry[] = [];
    for (const s of gobo) result.push({ kind: "GOBO", pool: s.pool, preset: s.preset, key: s.key, label: s.label });
    for (const s of beam) result.push({ kind: ClassifyBeamKey(s.key), pool: s.pool, preset: s.preset, key: s.key, label: s.label });
    for (const s of zoom) result.push({ kind: "ZOOM", pool: s.pool, preset: s.preset, key: s.key, label: s.label });
    return result.slice(0, OPT_MAX_SLOTS);
}

/* slot 1..99 = position in the row */
export function GetOptSequenceNumber(zone: ABEZone, slot: number): number {
    return zone.start + OPT_SEQUENCE_OFFSET + slot;
}

/* ------------------------------------------------------------------ icons */

export interface ABEOptIcon {
    key: string;
    /* library file without ".png" / ".png.xml" (existing tsz_* files only; docs/ICONS.md) */
    file: string;
}

/* The order is the number order: image 3.<OPT_IMAGE_BASE + 1 + index>, appearances OFF/ON_BASE + 1 + index. */
export function GetOptIcons(): ABEOptIcon[] {
    return [
        { key: "ZOOM_NARROW", file: "tsz_zoom_narrow_inactive" },
        { key: "ZOOM_MID", file: "tsz_zoom_mid_inactive" },
        { key: "ZOOM_WIDE", file: "tsz_zoom_wide_inactive" },
        { key: "PRISM", file: "tsz_prism_inactive" },
        { key: "FROST", file: "tsz_frost_inactive" },
        { key: "FROST_LIGHT", file: "tsz_frost_light_inactive" },
        { key: "FROST_MEDIUM", file: "tsz_frost_medium_inactive" },
        /* gobo icons (T24): the only gobo files in the MA3 library are tsz_gobo11/12/13/21/22/23 ("G" + wheel + slot digit) */
        { key: "GOBO_11", file: "tsz_gobo11_inactive" },
        { key: "GOBO_12", file: "tsz_gobo12_inactive" },
        { key: "GOBO_13", file: "tsz_gobo13_inactive" },
        { key: "GOBO_21", file: "tsz_gobo21_inactive" },
        { key: "GOBO_22", file: "tsz_gobo22_inactive" },
        { key: "GOBO_23", file: "tsz_gobo23_inactive" },
    ];
}

/* Key of the icon of a gobo whose name carries no known number: the button keeps its text on top of it. */
export const OPT_GOBO_DEFAULT_KEY = "GOBO_11";

/*
 * Gobo name -> icon key: the name must contain "gobo" followed (spaces allowed) by 11, 12, 13, 21, 22 or 23 (wheel + slot, as the
 * library files are named). Anything else -> null (the caller falls back to OPT_GOBO_DEFAULT_KEY).
 * [HIPOTEZA] fixture channel-set names follow this pattern; otherwise the default icon is used. [TEST] on the console.
 */
export function GetGoboIconKey(label: string): string | null {
    const text = Lower(label);
    const at = text.indexOf("gobo");
    if (at < 0) return null;
    let i = at + 4;
    while (i < text.length && text.charAt(i) === " ") i++;
    const digits = text.substring(i, i + 2);
    const known = ["11", "12", "13", "21", "22", "23"];
    for (const code of known) {
        if (digits === code) return "GOBO_" + code;
    }
    return null;
}

/* The default (unmatched gobo) icon is a stand-in: its button also shows the name. */
export function OptIconShowsName(entry: ABEOptEntry): boolean {
    const key = GetOptIconKey(entry);
    return key === null || (entry.kind === "GOBO" && GetGoboIconKey(entry.label) === null);
}

/*
 * Icon key of an entry, or null (= placeholder: the button shows the sequence name). Gobos: by name (GetGoboIconKey), otherwise the
 * default gobo icon.
 */
export function GetOptIconKey(entry: ABEOptEntry): string | null {
    const label = Lower(entry.label);
    if (entry.kind === "GOBO") {
        const goboKey = GetGoboIconKey(entry.label);
        return goboKey !== null ? goboKey : OPT_GOBO_DEFAULT_KEY;
    }
    if (entry.kind === "ZOOM") {
        if (label.indexOf("narrow") >= 0) return "ZOOM_NARROW";
        if (label.indexOf("wide") >= 0) return "ZOOM_WIDE";
        if (label.indexOf("mid") >= 0) return "ZOOM_MID";
        return null;
    }
    if (entry.kind === "PRISM") return "PRISM";
    if (entry.kind === "FROST") {
        if (label.indexOf("light") >= 0) return "FROST_LIGHT";
        if (label.indexOf("medium") >= 0) return "FROST_MEDIUM";
        return "FROST";
    }
    return null;
}

function IconIndex(key: string): number {
    const icons = GetOptIcons();
    for (let i = 0; i < icons.length; i++) {
        if (icons[i].key === key) return i;
    }
    return 0;
}

export function GetOptIconImageNumber(key: string): number {
    return OPT_IMAGE_BASE + 1 + IconIndex(key);
}

export function GetOptIconOffAppearance(key: string): number {
    return OPT_APPEARANCE_OFF_BASE + 1 + IconIndex(key);
}

export function GetOptIconOnAppearance(key: string): number {
    return OPT_APPEARANCE_ON_BASE + 1 + IconIndex(key);
}

export function BuildOptIconImportCommand(icon: ABEOptIcon, libraryPath: string): string {
    return "Import Image \"Images\"." + String(GetOptIconImageNumber(icon.key)) + " /File \"" + icon.file + ".png.xml\" /Path \"" + libraryPath + "\" /nc";
}

/* ------------------------------------------------------------------- plan */

export function SelectOptRows(rows: ABEOptRow[]): ABEOptRow[] {
    const zones = FilterZonesByFamily(rows.map((row) => row.zone), "OPT", ReadFamilyVar);
    return rows.filter((row) => zones.indexOf(row.zone) >= 0 && row.entries.length > 0);
}

export function BuildOptLayoutPlan(rows: ABEOptRow[]): ABELayoutElement[] {
    const result: ABELayoutElement[] = [];
    if (rows.length === 0) return result;
    result.push(LayoutLabel("BEAM / OPT", 0));
    for (let r = 0; r < rows.length; r++) {
        const row = rows[r];
        result.push(LayoutLabel(row.zone.name, r + 1));
        for (let s = 0; s < row.entries.length; s++) {
            /* a button with an icon shows no text; without one (gobos, unknown) the sequence name stays visible */
            result.push(LayoutTile("SEQUENCE", GetOptSequenceNumber(row.zone, s + 1), s, r + 1, OptIconShowsName(row.entries[s])));
        }
        /* optics off (T24): last button of the row */
        result.push(LayoutTile("MACRO", GetOptOffMacroNumber(row.zone), row.entries.length, r + 1, true));
    }
    return result;
}

/* ------------------------------------------------------------ optics off */

/* Macro "optics off" of a zone: 8100 + zone id (8100..8199; free block, see Numbers.ts macro map). */
export const OPT_OFF_MACRO_BASE = 8100;

export function GetOptOffMacroNumber(zone: ABEZone): number {
    return OPT_OFF_MACRO_BASE + zone.id;
}

/* One "Off Sequence" line per slot (single-sequence form, the same as Preselect uses). */
export function BuildOptOffMacroLines(zone: ABEZone, count: number): string[] {
    const lines: string[] = [];
    for (let slot = 1; slot <= count && slot <= OPT_MAX_SLOTS; slot++) lines.push("Off Sequence " + String(GetOptSequenceNumber(zone, slot)));
    return lines;
}

export function BuildOptOffMacroCommands(zone: ABEZone, count: number): string[] {
    const base = "Macro " + String(GetOptOffMacroNumber(zone));
    const commands: string[] = ["Store " + base + " /Overwrite", "Label " + base + " \"" + zone.key + " OPT OFF\""];
    const lines = BuildOptOffMacroLines(zone, count);
    for (let i = 0; i < lines.length; i++) {
        commands.push("Store " + base + "." + String(i + 1));
        commands.push("Set " + base + "." + String(i + 1) + " Property \"Command\" '" + lines[i] + "'");
    }
    return commands;
}

/* ------------------------------------------------------------ 99 limit */

/* Number of presets that did not fit into the 99 slots of a row. */
export function CountOptOverflow(gobo: ABEOptSource[], beam: ABEOptSource[], zoom: ABEOptSource[]): number {
    const total = gobo.length + beam.length + zoom.length;
    return total > OPT_MAX_SLOTS ? total - OPT_MAX_SLOTS : 0;
}

export function BuildOptOverflowNote(zone: ABEZone, dropped: number): string {
    return zone.key + " OPT: " + String(dropped) + " presetow ponad limit " + String(OPT_MAX_SLOTS) + " kafelkow - bez przycisku";
}

/*
 * Buttons the plan no longer wants: every slot of zones the matrix switched off (or that have no optics presets now) and the
 * unused slots above the entries of the shown zones (the preset list got shorter). Removed wherever they sit.
 */
export function BuildOptLayoutRetired(all: ABEOptRow[], selected: ABEOptRow[]): ABELayoutElement[] {
    const result: ABELayoutElement[] = [];
    for (const row of all) {
        const first = selected.indexOf(row) >= 0 ? row.entries.length + 1 : 1;
        for (let slot = first; slot <= OPT_MAX_SLOTS; slot++) result.push(LayoutTile("SEQUENCE", GetOptSequenceNumber(row.zone, slot), 0, 0));
        if (selected.indexOf(row) < 0) result.push(LayoutTile("MACRO", GetOptOffMacroNumber(row.zone), 0, 0));
    }
    return result;
}

export function ComputeOptLayoutDiff(all: ABEOptRow[], current: ABECurrentLayoutElement[]) {
    const selected = SelectOptRows(all);
    return DiffLayout(BuildOptLayoutPlan(selected), current, BuildOptLayoutRetired(all, selected));
}

/* ------------------------------------------------------------- sequences */

/* Single cue: `Store ... Part 1.1`, zone master group + the zone-local preset; mutually exclusive via OffWhenOverridden. */
export function BuildOptSequenceCommands(zone: ABEZone, group: number, entry: ABEOptEntry, slot: number, cueFade: number | null = null): string[] {
    const sequence = "Sequence " + String(GetOptSequenceNumber(zone, slot));
    const line = sequence + " Cue 1 Part 1.1";
    return [
        "ClearAll",
        "Store " + line + " /Overwrite /NoConfirm",
        "Assign Group " + String(group) + " At " + line,
        "Assign Preset " + String(entry.pool) + "." + String(entry.preset) + " At " + line,
        "Label " + sequence + " Cue 1 \"" + entry.label + "\"",
        "Set " + sequence + " Property \"PreferCueAppearance\" \"Yes\"",
        "Set " + sequence + " Property \"Priority\" \"Lowest\"",
        "Set " + sequence + " Property \"OffWhenOverridden\" \"Yes\"",
        /* T26: layout fade on the cue (null = untouched) */
        ...BuildCueFadeCommands(GetOptSequenceNumber(zone, slot), 1, cueFade),
        "Label " + sequence + " \"" + zone.key + " OPT " + entry.label + "\"",
        "Cook " + sequence + " /Overwrite /NoConfirm",
        "ClearAll",
    ];
}

/* Appearance commands of one sequence (off look on the sequence, on look on the cue); empty when the entry has no icon. */
export function BuildOptAppearanceCommands(zone: ABEZone, entry: ABEOptEntry, slot: number): string[] {
    const key = GetOptIconKey(entry);
    if (key === null) return [];
    const sequence = "Sequence " + String(GetOptSequenceNumber(zone, slot));
    return [
        "Assign Appearance " + String(GetOptIconOffAppearance(key)) + " At " + sequence,
        "Assign Appearance " + String(GetOptIconOnAppearance(key)) + " At " + sequence + " Cue 1",
    ];
}
