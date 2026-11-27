import { ReadFadeVar } from "../Core/FadeState";
import { ABEFixture } from "../Fixtures/Types";
import { GROUP_ROLE_MASTER, GetZoneGroupNumber } from "../Groups/Numbers";
import { BuildBeamCapturePlan } from "./Beam";
import {
    ABEOptEntry,
    ABEOptRow,
    ABEOptSource,
    BuildOptAppearanceCommands,
    BuildOptEntries,
    BuildOptIconImportCommand,
    BuildOptLayoutPlan,
    BuildOptOffMacroCommands,
    BuildOptOverflowNote,
    BuildOptSequenceCommands,
    ComputeOptLayoutDiff,
    CountOptOverflow,
    GetOptIconImageNumber,
    GetOptIconOffAppearance,
    GetOptIconOnAppearance,
    GetOptIcons,
    SelectOptRows,
} from "./BeamLayout";
import { FileExists, GetImageLibraryPath } from "./ColorImages";
import { RunAll } from "./ColorPicker";
import { ResolveCueFade } from "./FadeSettings";
import { BuildFocusCapturePlan } from "./Focus";
import { BuildGoboPresetPlan } from "./Gobo";
import { ABELayoutElement, ABELayoutSpec, ExecuteLayoutBuild } from "./LayoutEngine";
import { ABECurrentLayoutElement } from "./LayoutSync";
import { LAYOUT_OPT_NAME, LAYOUT_OPT_NUMBER } from "./Numbers";
import { GetPresetNumberFromStoreCommand } from "./Registration";

/*
 * MA3 side of layout 15 BEAM/OPT (T24): reads the presets that the Gobo / Beam / Zoom sections stored (same plans, so the same
 * numbers), builds the sequences, the icon appearances and the layout. Pure logic: Presets/BeamLayout.ts.
 */

/* "5.1004" -> { pool: 5, preset: 1004 } (null when the command is not a Store Preset). */
function ParsePresetRef(storeCommand: string | string[]): { pool: number; preset: number } | null {
    const ref = GetPresetNumberFromStoreCommand(storeCommand);
    const dot = ref.indexOf(".");
    if (dot < 0) return null;
    const pool = Number(ref.substring(0, dot));
    const preset = Number(ref.substring(dot + 1));
    return pool === pool && preset === preset ? { pool, preset } : null;
}

function HasValue(command: string | string[] | undefined): boolean {
    if (command === undefined) return false;
    return Array.isArray(command) ? command.length > 0 && command[0].length > 0 : command.length > 0;
}

/* The three plans of the zone's first fixture; steps without a value command are placeholders and get no button. */
export function CollectOptEntries(fixture: ABEFixture): ABEOptEntry[] {
    return CollectOptSources(fixture).entries;
}

function CollectOptSources(fixture: ABEFixture): { entries: ABEOptEntry[]; dropped: number } {
    const gobo: ABEOptSource[] = [];
    const beam: ABEOptSource[] = [];
    const zoom: ABEOptSource[] = [];

    const goboSteps = BuildGoboPresetPlan(fixture);
    for (let i = 0; i < goboSteps.length; i++) {
        if (goboSteps[i].category !== "GOBO" || goboSteps[i].valueCommand.length === 0) continue;
        gobo.push({ pool: 3, preset: goboSteps[i].presetNumber, key: "GOBO_" + String(i + 1), label: goboSteps[i].name });
    }

    const beamSteps = BuildBeamCapturePlan(fixture);
    for (let i = 0; i < beamSteps.length; i++) {
        const ref = ParsePresetRef(beamSteps[i].storeCommand);
        if (ref === null || !HasValue(beamSteps[i].valueCommand)) continue;
        beam.push({ pool: ref.pool, preset: ref.preset, key: beamSteps[i].key, label: beamSteps[i].name });
    }

    const focusSteps = BuildFocusCapturePlan(fixture);
    for (let i = 0; i < focusSteps.length; i++) {
        const ref = ParsePresetRef(focusSteps[i].storeCommand);
        if (ref === null || focusSteps[i].key.indexOf("ZOOM_") !== 0 || !HasValue(focusSteps[i].valueCommand)) continue;
        zoom.push({ pool: ref.pool, preset: ref.preset, key: focusSteps[i].key, label: focusSteps[i].name });
    }

    return { entries: BuildOptEntries(gobo, beam, zoom), dropped: CountOptOverflow(gobo, beam, zoom) };
}

/* One row per zone (its first fixture is the representative, like the preset sections) that has at least one optics preset. */
export function GetOptRows(fixtures: ABEFixture[]): ABEOptRow[] {
    const rows: ABEOptRow[] = [];
    const seen: { [key: string]: boolean } = {};
    for (let i = 0; i < fixtures.length; i++) {
        const fixture = fixtures[i];
        if (seen[fixture.zone.key]) continue;
        seen[fixture.zone.key] = true;
        const collected = CollectOptSources(fixture);
        if (collected.entries.length > 0) {
            rows.push({ zone: fixture.zone, group: GetZoneGroupNumber(fixture.zone, GROUP_ROLE_MASTER), entries: collected.entries, dropped: collected.dropped });
        }
    }
    return rows;
}

export function BuildCurrentOptLayoutPlan(fixtures: ABEFixture[]): ABELayoutElement[] {
    return BuildOptLayoutPlan(SelectOptRows(GetOptRows(fixtures)));
}

export function ComputeCurrentOptLayoutDiff(fixtures: ABEFixture[], current: ABECurrentLayoutElement[]) {
    return ComputeOptLayoutDiff(GetOptRows(fixtures), current);
}

export function MakeOptLayoutSpec(): ABELayoutSpec {
    return {
        number: LAYOUT_OPT_NUMBER,
        name: LAYOUT_OPT_NAME,
        tag: "OPT LAYOUT",
        plan: (fixtures: any[]) => BuildCurrentOptLayoutPlan(fixtures),
        diff: (fixtures: any[], current: ABECurrentLayoutElement[]) => ComputeCurrentOptLayoutDiff(fixtures, current),
    };
}

export function ExecuteOptSequences(rows: ABEOptRow[]): { executed: number; failed: number; notes: string[] } {
    const notes: string[] = [];
    let executed = 0;
    let failed = 0;
    for (const row of rows) {
        for (let s = 0; s < row.entries.length; s++) {
            const label = "OPT " + row.zone.key + " " + row.entries[s].label;
            const cueFade = ResolveCueFade(LAYOUT_OPT_NUMBER, row.zone.id, false, ReadFadeVar);
            if (RunAll(BuildOptSequenceCommands(row.zone, row.group, row.entries[s], s + 1, cueFade), label, notes)) executed++;
            else failed++;
        }
    }
    return { executed, failed, notes };
}

function StoreIconAppearance(number: number, name: string, imageNumber: number, hasImage: boolean, rgb: number[]): void {
    Cmd("Store Appearance " + String(number) + " /Overwrite");
    Cmd("Label Appearance " + String(number) + " \"" + name + "\"");
    Cmd("Set Appearance " + String(number) + " 'ImageMode' 'Bar'");
    if (hasImage) Cmd("Assign Image 3." + String(imageNumber) + " At Appearance " + String(number));
    Cmd("Set Appearance " + String(number) + " 'ImageR' '" + String(rgb[0]) + "'");
    Cmd("Set Appearance " + String(number) + " 'ImageG' '" + String(rgb[1]) + "'");
    Cmd("Set Appearance " + String(number) + " 'ImageB' '" + String(rgb[2]) + "'");
    Cmd("Set Appearance " + String(number) + " 'ImageAlpha' '255'");
}

/* Imports the icons (a missing file leaves a plain colour bar and a note) and assigns the appearances to the sequences that have an icon. */
export function ExecuteOptAppearances(rows: ABEOptRow[]): string[] {
    const notes: string[] = [];
    const icons = GetOptIcons();
    const library = GetImageLibraryPath();
    Cmd("UpdateContent Image 'Images'");
    for (let i = 0; i < icons.length; i++) {
        const icon = icons[i];
        let available = false;
        if (FileExists(library + "/" + icon.file + ".png") === false) {
            notes.push("brak pliku ikony " + icon.file + ".png w " + library + " (przycisk OPT zostanie paskiem koloru)");
        } else {
            Cmd("Delete Image 3." + String(GetOptIconImageNumber(icon.key)) + " /NoConfirm");
            const result: any = Cmd(BuildOptIconImportCommand(icon, library));
            if (result !== null && result !== undefined && String(result) === "OK") available = true;
            else notes.push("import ikony " + icon.file + " odrzucony");
        }
        StoreIconAppearance(GetOptIconOffAppearance(icon.key), "ABE OPT " + icon.key + " off", GetOptIconImageNumber(icon.key), available, [90, 90, 90]);
        StoreIconAppearance(GetOptIconOnAppearance(icon.key), "ABE OPT " + icon.key + " on", GetOptIconImageNumber(icon.key), available, [255, 255, 255]);
    }

    let missing = 0;
    for (const row of rows) {
        for (let s = 0; s < row.entries.length; s++) {
            const commands = BuildOptAppearanceCommands(row.zone, row.entries[s], s + 1);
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
    if (missing > 0) notes.push(String(missing) + " sekwencji OPT bez wygladu");
    Cmd("ClearAll");
    return notes;
}

/* Sequences first (the layout points at them), then icons, then the layout (built when empty, otherwise synchronised; 'rebuild' replaces it). */
export function ExecuteOptLayoutBuild(fixtures: ABEFixture[], rebuild: boolean): { executed: number; failed: number; notes: string[] } {
    const rows = SelectOptRows(GetOptRows(fixtures));
    const sequences = ExecuteOptSequences(rows);
    for (const row of rows) {
        if (row.dropped !== undefined && row.dropped > 0) sequences.notes.push(BuildOptOverflowNote(row.zone, row.dropped));
        /* optics off (T24): macro per zone, before the layout points at it */
        if (RunAll(BuildOptOffMacroCommands(row.zone, row.entries.length), "makro OPT OFF " + row.zone.key, sequences.notes)) sequences.executed++;
        else sequences.failed++;
    }
    Cmd("ClearAll");
    sequences.notes = sequences.notes.concat(ExecuteOptAppearances(rows));
    const layout = ExecuteLayoutBuild(MakeOptLayoutSpec(), fixtures, rebuild);
    return {
        executed: sequences.executed + layout.executed,
        failed: sequences.failed + layout.failed,
        notes: sequences.notes.concat(layout.notes),
    };
}
