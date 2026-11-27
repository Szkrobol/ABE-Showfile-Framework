import { ReadFamilyVar } from "../Core/FamilyState";
import { ReadFadeVar } from "../Core/FadeState";
import { BuildCueFadeCommands, ResolveCueFade } from "./FadeSettings";
import { ABEZone } from "../Core/Zones";
import { ABEFixture } from "../Fixtures/Types";
import { GetZoneGridGroups } from "../Groups/GridGroups";
import { RunAll } from "./ColorPicker";
import { ABELayoutElement, ABELayoutSpec, ExecuteLayoutBuild, LayoutLabel, LayoutTile } from "./LayoutEngine";
import { FilterZonesByFamily } from "./LayoutFamilies";
import { GetPosIconCueAppearance, GetPosIconHeights, GetPosIconOffAppearance, ImportPosIcons } from "./FxIcons";
import { ABECurrentLayoutElement, DiffLayout } from "./LayoutSync";
import { LAYOUT_POS_NAME, LAYOUT_POS_NUMBER, POS_SEQUENCE_OFFSET } from "./Numbers";

/*
 * Layout 13 POS (T23): one row per zone with Pan/Tilt, one button per position KIND instead of 22 presets.
 *   [zone label] [STRAIGHT] [FAN IN] [FAN OUT] [CENTER] [X] [3 FAN] [BACKLIGHT] [BACKLIGHT 2] [SPECIAL 1] [SPECIAL 2]
 * The first six kinds are ONE sequence with three cues LOW / MID / HIGH (cue = zone GRID group + global Position preset 2.n);
 * Go+ steps LOW -> MID -> HIGH -> LOW [FAKT: the sequence wraps, probe 2026-11-05], `Goto Sequence N Cue c` picks a height directly.
 * The last four are single-cue sequences. The positions are mutually exclusive per zone (OffWhenOverridden), like the colour picker.
 * Presets 2.1..2.22 are global (Presets/Position.ts); this layout only points at them.
 */

export interface ABEPosKind {
    key: string;
    label: string;
    /* Position presets (pool 2) of the cues, in cue order */
    presets: number[];
}

export function GetPosKinds(): ABEPosKind[] {
    return [
        { key: "STRAIGHT", label: "STRAIGHT", presets: [1, 2, 3] },
        { key: "FAN_IN", label: "FAN IN", presets: [4, 5, 6] },
        { key: "FAN_OUT", label: "FAN OUT", presets: [7, 8, 9] },
        { key: "CENTER", label: "CENTER", presets: [10, 11, 12] },
        { key: "X", label: "X", presets: [13, 14, 15] },
        { key: "FAN_3", label: "3 FAN", presets: [16, 17, 18] },
        { key: "BACKLIGHT", label: "BACKLIGHT", presets: [19] },
        { key: "BACKLIGHT_2", label: "BACKLIGHT 2", presets: [20] },
        { key: "SPECIAL_1", label: "SPECIAL 1", presets: [21] },
        { key: "SPECIAL_2", label: "SPECIAL 2", presets: [22] },
    ];
}

export const POS_HEIGHT_LABELS = ["LOW", "MID", "HIGH"];

/* slot 1..10 = column order of GetPosKinds() */
export function GetPosSequenceNumber(zone: ABEZone, slot: number): number {
    return zone.start + POS_SEQUENCE_OFFSET + slot;
}

export interface ABEPosRow {
    zone: ABEZone;
    groups: number[];
}

/* One representative per zone that has Pan and Tilt; the zone's GRID group(s) are the recipe selection. */
export function GetPosRows(fixtures: ABEFixture[]): ABEPosRow[] {
    const rows: ABEPosRow[] = [];
    const seen: { [key: string]: boolean } = {};
    for (let i = 0; i < fixtures.length; i++) {
        const fixture = fixtures[i];
        if (!fixture.capabilities.pan || !fixture.capabilities.tilt) continue;
        if (seen[fixture.zone.key]) continue;
        seen[fixture.zone.key] = true;
        const groups = GetZoneGridGroups(fixture.zone, fixture);
        if (groups.length > 0) rows.push({ zone: fixture.zone, groups });
    }
    return rows;
}

export function SelectPosRows(rows: ABEPosRow[]): ABEPosRow[] {
    const zones = FilterZonesByFamily(rows.map((row) => row.zone), "POS", ReadFamilyVar);
    return rows.filter((row) => zones.indexOf(row.zone) >= 0);
}

export function BuildPosLayoutPlan(rows: ABEPosRow[]): ABELayoutElement[] {
    const result: ABELayoutElement[] = [];
    if (rows.length === 0) return result;
    const kinds = GetPosKinds();
    result.push(LayoutLabel("ALL", 0));
    for (let r = 0; r < rows.length; r++) {
        const zone = rows[r].zone;
        result.push(LayoutLabel(zone.name, r + 1));
        for (let k = 0; k < kinds.length; k++) {
            /* the icon (ExecutePosAppearances) says what the button is; the sequence name stays in the pool */
            result.push(LayoutTile("SEQUENCE", GetPosSequenceNumber(zone, k + 1), k, r + 1, false));
        }
    }
    return result;
}

/* Buttons of zones the matrix switched off: removed from the layout wherever they sit. */
export function BuildPosLayoutRetired(all: ABEPosRow[], selected: ABEPosRow[]): ABELayoutElement[] {
    const result: ABELayoutElement[] = [];
    const kinds = GetPosKinds();
    for (const row of all) {
        if (selected.indexOf(row) >= 0) continue;
        for (let k = 0; k < kinds.length; k++) result.push(LayoutTile("SEQUENCE", GetPosSequenceNumber(row.zone, k + 1), 0, 0));
    }
    return result;
}

/* Recipe of one kind: for every cue (height) one line per group, `Store ... Part 1.<line>` + Assign Group + Assign Preset 2.<n>. */
export function BuildPosSequenceCommands(zone: ABEZone, groups: number[], kind: ABEPosKind, slot: number, cueFade: number | null = null): string[] {
    const sequence = "Sequence " + String(GetPosSequenceNumber(zone, slot));
    const commands: string[] = ["ClearAll"];
    for (let c = 0; c < kind.presets.length; c++) {
        for (let g = 0; g < groups.length; g++) {
            const line = sequence + " Cue " + String(c + 1) + " Part 1." + String(g + 1);
            commands.push("Store " + line + " /Overwrite /NoConfirm");
            commands.push("Assign Group " + String(groups[g]) + " At " + line);
            commands.push("Assign Preset 2." + String(kind.presets[c]) + " At " + line);
        }
        const cueName = kind.presets.length === 1 ? kind.label : POS_HEIGHT_LABELS[c];
        commands.push("Label " + sequence + " Cue " + String(c + 1) + " \"" + cueName + "\"");
    }
    commands.push("Set " + sequence + " Property \"PreferCueAppearance\" \"Yes\"");
    commands.push("Set " + sequence + " Property \"Priority\" \"Lowest\"");
    commands.push("Set " + sequence + " Property \"OffWhenOverridden\" \"Yes\"");
    /* T26: layout fade on every cue (null = untouched) */
    const fadeCommands = BuildCueFadeCommands(GetPosSequenceNumber(zone, slot), kind.presets.length, cueFade);
    for (let f = 0; f < fadeCommands.length; f++) commands.push(fadeCommands[f]);
    commands.push("Label " + sequence + " \"" + zone.key + " POS " + kind.label + "\"");
    commands.push("Cook " + sequence + " /Overwrite /NoConfirm");
    commands.push("ClearAll");
    return commands;
}

export function ExecutePosSequences(fixtures: ABEFixture[]): { executed: number; failed: number; notes: string[] } {
    const notes: string[] = [];
    let executed = 0;
    let failed = 0;
    const kinds = GetPosKinds();
    for (const row of GetPosRows(fixtures)) {
        for (let k = 0; k < kinds.length; k++) {
            const label = "POS " + row.zone.key + " " + kinds[k].label;
            const cueFade = ResolveCueFade(LAYOUT_POS_NUMBER, row.zone.id, false, ReadFadeVar);
            if (RunAll(BuildPosSequenceCommands(row.zone, row.groups, kinds[k], k + 1, cueFade), label, notes)) executed++;
            else failed++;
        }
    }
    return { executed, failed, notes };
}

export function BuildCurrentPosLayoutPlan(fixtures: ABEFixture[]): ABELayoutElement[] {
    return BuildPosLayoutPlan(SelectPosRows(GetPosRows(fixtures)));
}

export function ComputePosLayoutDiff(fixtures: ABEFixture[], current: ABECurrentLayoutElement[]) {
    const all = GetPosRows(fixtures);
    const selected = SelectPosRows(all);
    return DiffLayout(BuildPosLayoutPlan(selected), current, BuildPosLayoutRetired(all, selected));
}

export function MakePosLayoutSpec(): ABELayoutSpec {
    return {
        number: LAYOUT_POS_NUMBER,
        name: LAYOUT_POS_NAME,
        tag: "POS LAYOUT",
        plan: (fixtures: any[]) => BuildCurrentPosLayoutPlan(fixtures),
        diff: (fixtures: any[], current: ABECurrentLayoutElement[]) => ComputePosLayoutDiff(fixtures, current),
    };
}

/*
 * Icons: imports them and gives every sequence the dim icon (off) and every cue its own tint (LOW / MID / HIGH), shown while the
 * cue runs (PreferCueAppearance is set by the sequence recipe). A missing sequence is only noted.
 */
export function ExecutePosAppearances(fixtures: ABEFixture[]): string[] {
    const notes: string[] = [];
    ImportPosIcons(notes);
    const kinds = GetPosKinds();
    let missing = 0;
    for (const row of GetPosRows(fixtures)) {
        for (let k = 0; k < kinds.length; k++) {
            const slot = k + 1;
            const sequence = "Sequence " + String(GetPosSequenceNumber(row.zone, slot));
            const commands: string[] = ["Assign Appearance " + String(GetPosIconOffAppearance(slot)) + " At " + sequence];
            for (let h = 1; h <= GetPosIconHeights(slot); h++) {
                commands.push("Assign Appearance " + String(GetPosIconCueAppearance(slot, h)) + " At " + sequence + " Cue " + String(h));
            }
            for (const command of commands) {
                const result: any = Cmd(command);
                if (result === null || result === undefined || String(result) !== "OK") {
                    if (missing === 0) notes.push("pierwsza odrzucona: " + command + " -> " + String(result));
                    missing++;
                    break;
                }
            }
        }
    }
    if (missing > 0) notes.push(String(missing) + " sekwencji POS bez wygladu");
    Cmd("ClearAll");
    return notes;
}

/* Sequences first (the layout points at them), then the layout itself (built when empty, otherwise synchronised; 'rebuild' replaces it). */
export function ExecutePosLayoutBuild(fixtures: ABEFixture[], rebuild: boolean): { executed: number; failed: number; notes: string[] } {
    const sequences = ExecutePosSequences(fixtures);
    sequences.notes = sequences.notes.concat(ExecutePosAppearances(fixtures));
    const layout = ExecuteLayoutBuild(MakePosLayoutSpec(), fixtures, rebuild);
    return {
        executed: sequences.executed + layout.executed,
        failed: sequences.failed + layout.failed,
        notes: sequences.notes.concat(layout.notes),
    };
}
