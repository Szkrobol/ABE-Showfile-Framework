import { ReadFamilyVar } from "../Core/FamilyState";
import { FindChildByName } from "../Core/PoolRead";
import { ABEColorPickerMacro, BuildColorPickerMacroCreationCommands, RunAll } from "./ColorPicker";
import { ABELayoutElement, ABELayoutSpec, ExecuteLayoutBuild, LayoutLabel, LayoutTile, ReadLayoutElements } from "./LayoutEngine";
import { DiffLayout } from "./LayoutSync";
import {
    PRESEL_APPEARANCE_OFF, PRESEL_APPEARANCE_ON, PRESEL_FIRST_SOURCE_LAYOUT, PRESEL_LAST_SOURCE_LAYOUT, PRESEL_LAYOUT_CONTROL,
    PRESEL_LAYOUT_OFFSET, PRESEL_MACRO_CONTROL_BASE,
} from "./Numbers";
import {
    ABEPickFade, BuildClearVarCommands, CapturePicks, BuildCombineCommands, BuildLookRecallCommands, BuildTakeCommands, BuildTileLines, FormatLookExport,
    FormatPreview, LookVarName, ParseLook, ParseLookExport, PickFadeSeconds, PRESEL_LOOK_SLOTS, ReadPicks, SerializeLook, ZoneFromSequenceName,
} from "./Preselect";
import { FADE_LAYOUTS } from "./FadeSettings";
import { ABEPreselectPlan, BuildPreselectPlan, PreselGroups } from "./PreselectLayout";

/*
 * ABE-T26b: the MA3-facing part of PRESELECT. Build = appearances, tile macros, mirror layouts 110..115 and the control layout 116.
 * Actions (TAKE / COMBINE / CLEAR / looks) are run by the plugin: a control macro sets the global var ABE_Preselect (+ ABE_PreselArg) and calls
 * the plugin; Main reads it before anything else (plugin.ts) and clears it again.
 */

export const PRESEL_ACTION_VAR = "ABE_Preselect";
export const PRESEL_ARG_VAR = "ABE_PreselArg";

function SequenceName(sequence: number): string {
    try {
        const pool: any = FindChildByName(DataPool(), "Sequences");
        const object: any = pool !== null && pool !== undefined ? pool[sequence] : null;
        if (object !== null && object !== undefined) return String(object.name);
    } catch (err) { /* name stays empty */ }
    return "";
}

function SequenceExists(sequence: number): boolean {
    try {
        const pool: any = FindChildByName(DataPool(), "Sequences");
        const object: any = pool !== null && pool !== undefined ? pool[sequence] : null;
        return object !== null && object !== undefined;
    } catch (err) { /* treated as missing */ }
    return false;
}

function ReadPlan(sourceLayout: number): ABEPreselectPlan | null {
    const source = ReadLayoutElements(sourceLayout);
    if (source === null || source.length <= 1) return null;
    return BuildPreselectPlan(sourceLayout, source, SequenceName, PRESEL_FIRST_SOURCE_LAYOUT);
}

function ReadAllPlans(): { layout: number; plan: ABEPreselectPlan }[] {
    const result: { layout: number; plan: ABEPreselectPlan }[] = [];
    for (let layout = PRESEL_FIRST_SOURCE_LAYOUT; layout <= PRESEL_LAST_SOURCE_LAYOUT; layout++) {
        const plan = ReadPlan(layout);
        if (plan !== null && plan.tiles.length > 0) result.push({ layout, plan });
    }
    return result;
}

function PlanSummary(plans: { layout: number; plan: ABEPreselectPlan }[]): { layout: number; groups: string[] }[] {
    return plans.map((p) => ({ layout: p.layout, groups: PreselGroups(p.plan.tiles) }));
}

function SequencesByLayout(plans: { layout: number; plan: ABEPreselectPlan }[]): { [layout: number]: number[] } {
    const result: { [layout: number]: number[] } = {};
    for (const p of plans) result[p.layout] = p.plan.tiles.map((t) => t.sequence);
    return result;
}

/* Page-1 executors that have a fader (probe 47: GetExecutor(n) is nil for empty slots, GetFader({}) is 0..100). Read only. */
function ReadMasters(): { index: number; value: number }[] {
    const result: { index: number; value: number }[] = [];
    try {
        const getExecutor: any = (_G as any).GetExecutor;
        if (getExecutor === undefined || getExecutor === null) return result;
        for (let n = 1; n <= 400; n++) {
            const executor: any = getExecutor(n);
            if (executor === null || executor === undefined) continue;
            const fader = String(executor.Get(executor, "FADER"));
            if (fader === "" || fader === "None" || fader === "nil") continue;
            const value = Number(executor.GetFader(executor, {}));
            if (value === value) result.push({ index: n, value });
        }
    } catch (err) { /* masters stay what was read so far */ }
    return result;
}

/* [HIPOTEZA/TEST] a sequence with a current cue is running; cue number is x1000 */
function ReadActiveSequences(sequences: number[]): { sequence: number; cueNo: number }[] {
    const result: { sequence: number; cueNo: number }[] = [];
    try {
        const pool: any = FindChildByName(DataPool(), "Sequences");
        for (const sequence of sequences) {
            const object: any = pool[sequence];
            if (object === null || object === undefined) continue;
            const cue: any = object.CurrentCue;
            if (cue === null || cue === undefined) continue;
            const cueNo = Number(cue.no);
            if (cueNo === cueNo) result.push({ sequence, cueNo });
        }
    } catch (err) { /* nothing captured */ }
    return result;
}

function MastersEnabled(): boolean {
    return ReadFamilyVar("ABE_PreselMasters") !== "0";
}

/* T29: TAKE/COMBINE/LOOK write the layout's CueFade before the Goto (FadeSettings; unset = nothing written). Off switch: ABE_PreselFade=0. */
function FadeOfPick(): ABEPickFade | undefined {
    if (ReadFamilyVar("ABE_PreselFade") === "0") return undefined;
    return (pick) => {
        let colour = false;
        for (const info of FADE_LAYOUTS) if (info.layout === pick.layout) colour = info.colour;
        return PickFadeSeconds(pick, colour, ZoneFromSequenceName(SequenceName(pick.sequence)), ReadFamilyVar);
    };
}

/* T29: looks to a file. [TEST] `io` is not verified in the MA3 plugin sandbox, so every access is guarded; the log line (Echo) always works. */
const LOOK_FILE = "C:/ProgramData/ABE_MA3_Bridge/presel_looks.txt";

function WriteLooksFile(lines: string[]): string {
    try {
        const io: any = (_G as any).io;
        if (io === undefined || io === null) return "brak io";
        const file: any = io.open(LOOK_FILE, "w");
        if (file === null || file === undefined) return "nie można otworzyć pliku";
        file.write(file, lines.join("\n") + "\n");
        file.close(file);
        return "zapisano " + LOOK_FILE;
    } catch (err) { return "błąd pliku: " + String(err); }
}

function ReadLooksFile(): string | null {
    try {
        const io: any = (_G as any).io;
        if (io === undefined || io === null) return null;
        const file: any = io.open(LOOK_FILE, "r");
        if (file === null || file === undefined) return null;
        const text = file.read(file, "a");
        file.close(file);
        return text === null || text === undefined ? null : String(text);
    } catch (err) { return null; }
}

function StoreAppearance(number: number, name: string, r: number, g: number, b: number): string[] {
    return [
        "Store Appearance " + String(number) + " /Overwrite",
        "Label Appearance " + String(number) + " \"" + name + "\"",
        "Set Appearance " + String(number) + " 'ImageMode' 'Bar'",
        "Set Appearance " + String(number) + " 'ImageR' '" + String(r) + "'",
        "Set Appearance " + String(number) + " 'ImageG' '" + String(g) + "'",
        "Set Appearance " + String(number) + " 'ImageB' '" + String(b) + "'",
        "Set Appearance " + String(number) + " 'ImageAlpha' '255'",
    ];
}

function ControlMacros(): { macro: ABEColorPickerMacro; row: number; column: number }[] {
    const make = (number: number, name: string, action: string, arg: string, row: number, column: number) => ({
        macro: {
            number, name, appearance: PRESEL_APPEARANCE_OFF,
            lines: ["SetGlobalVar \"" + PRESEL_ARG_VAR + "\" \"" + arg + "\"", "SetGlobalVar \"" + PRESEL_ACTION_VAR + "\" \"" + action + "\"", "Call Plugin 1"],
        },
        row, column,
    });
    const list = [
        make(PRESEL_MACRO_CONTROL_BASE + 1, "TAKE", "take", "0", 1, 0),
        make(PRESEL_MACRO_CONTROL_BASE + 2, "COMBINE", "combine", "0", 1, 1),
        make(PRESEL_MACRO_CONTROL_BASE + 3, "CLEAR", "clear", "0", 1, 2),
        make(PRESEL_MACRO_CONTROL_BASE + 4, "CAPTURE", "capture", "0", 1, 3),
        make(PRESEL_MACRO_CONTROL_BASE + 5, "PREVIEW", "preview", "0", 1, 4),
        make(PRESEL_MACRO_CONTROL_BASE + 6, "EXPORT LOOKS", "look_export", "0", 1, 5),
        make(PRESEL_MACRO_CONTROL_BASE + 7, "IMPORT LOOKS", "look_import", "0", 1, 6),
    ];
    for (let n = 1; n <= PRESEL_LOOK_SLOTS; n++) {
        list.push(make(PRESEL_MACRO_CONTROL_BASE + 10 + n, "SAVE " + String(n), "look_save", String(n), 2, n - 1));
        list.push(make(PRESEL_MACRO_CONTROL_BASE + 20 + n, "LOOK " + String(n) + " TAKE", "look_take", String(n), 3, n - 1));
        list.push(make(PRESEL_MACRO_CONTROL_BASE + 30 + n, "LOOK " + String(n) + " ADD", "look_combine", String(n), 4, n - 1));
    }
    return list;
}

function ControlPlan(): ABELayoutElement[] {
    const elements: ABELayoutElement[] = [LayoutLabel("PRESELECT", 0), LayoutLabel("GO", 1), LayoutLabel("LOOK SAVE", 2), LayoutLabel("LOOK TAKE", 3), LayoutLabel("LOOK ADD", 4)];
    for (const item of ControlMacros()) elements.push(LayoutTile("MACRO", item.macro.number, item.column, item.row, true));
    return elements;
}

function MakeSpec(number: number, name: string, elements: ABELayoutElement[]): ABELayoutSpec {
    return { number, name, tag: "PRESELECT LAYOUT " + String(number), plan: () => elements, diff: (_f, current) => DiffLayout(elements, current) };
}

export function ExecutePreselectBuild(rebuild: boolean): { executed: number; failed: number; notes: string[] } {
    const notes: string[] = [];
    let executed = 0;
    let failed = 0;

    if (!RunAll(StoreAppearance(PRESEL_APPEARANCE_OFF, "PRESEL OFF", 90, 0, 0).concat(StoreAppearance(PRESEL_APPEARANCE_ON, "PRESEL ON", 255, 0, 0)), "preselect appearances", notes)) {
        return { executed, failed: 1, notes };
    }

    const plans = ReadAllPlans();
    if (plans.length === 0) notes.push("Brak zbudowanych layoutów 10-15: nic do odbicia");
    /* review #3: tile macros are recreated in the OFF look, so stale picks (renumbered sequences) must go too */
    for (const command of BuildClearVarCommands(PlanSummary(plans))) Cmd(command);
    for (const p of plans) {
        const commands: string[] = [];
        for (const tile of p.plan.tiles) {
            const siblings = p.plan.tiles.filter((t) => t.group === tile.group).map((t) => ({ macro: t.macro, offAppearance: PRESEL_APPEARANCE_OFF }));
            const macro: ABEColorPickerMacro = {
                number: tile.macro, name: tile.name, appearance: PRESEL_APPEARANCE_OFF,
                lines: BuildTileLines(p.layout, tile.group, tile.sequence, 1, tile.macro, PRESEL_APPEARANCE_ON, siblings),
            };
            for (const line of BuildColorPickerMacroCreationCommands(macro)) commands.push(line);
        }
        if (!RunAll(commands, "preselect macros layout " + String(p.layout), notes)) { failed++; continue; }
        const result = ExecuteLayoutBuild(MakeSpec(p.layout + PRESEL_LAYOUT_OFFSET, "PRESEL " + String(p.layout), p.plan.elements), [], rebuild);
        executed += result.executed;
        failed += result.failed;
        for (const n of result.notes) notes.push(n);
    }

    const control = ControlMacros();
    const controlCommands: string[] = [];
    for (const item of control) for (const line of BuildColorPickerMacroCreationCommands(item.macro)) controlCommands.push(line);
    if (!RunAll(controlCommands, "preselect control macros", notes)) failed++;
    else {
        const result = ExecuteLayoutBuild(MakeSpec(PRESEL_LAYOUT_CONTROL, "PRESELECT", ControlPlan()), [], rebuild);
        executed += result.executed;
        failed += result.failed;
        for (const n of result.notes) notes.push(n);
    }
    return { executed, failed, notes };
}

/* Verify: every tile macro and the control macros exist, the mirror layouts hold as many tiles as the sources have sequences. */
export function VerifyPreselect(): { passed: number; failed: number; notes: string[] } {
    const notes: string[] = [];
    let passed = 0;
    let failed = 0;
    const macros: any = FindChildByName(DataPool(), "Macros");
    const exists = (n: number) => { const o: any = macros !== null && macros !== undefined ? macros[n] : null; return o !== null && o !== undefined; };
    for (const p of ReadAllPlans()) {
        let missing = 0;
        for (const tile of p.plan.tiles) if (!exists(tile.macro)) missing++;
        const mirror = ReadLayoutElements(p.layout + PRESEL_LAYOUT_OFFSET);
        const tilesOnLayout = mirror === null ? 0 : mirror.filter((e) => e.kind === "MACRO").length;
        if (missing === 0 && tilesOnLayout === p.plan.tiles.length) passed++;
        else { failed++; notes.push("Layout " + String(p.layout + PRESEL_LAYOUT_OFFSET) + ": brak makr=" + String(missing) + ", kafelków=" + String(tilesOnLayout) + "/" + String(p.plan.tiles.length)); }
    }
    for (const item of ControlMacros()) { if (exists(item.macro.number)) passed++; else { failed++; notes.push("Brak makra " + String(item.macro.number) + " " + item.macro.name); } }
    return { passed, failed, notes };
}

function ResetTileAppearances(plans: { layout: number; plan: ABEPreselectPlan }[]): void {
    for (const p of plans) {
        if (p.plan.tiles.length === 0) continue;
        const first = p.plan.tiles[0].macro;
        const last = p.plan.tiles[p.plan.tiles.length - 1].macro;
        Cmd("Assign Appearance " + String(PRESEL_APPEARANCE_OFF) + " At Macro " + String(first) + " Thru " + String(last));
    }
}

/* The action behind a control macro (called from Main when ABE_Preselect is set). Returns the log line. */
export function RunPreselectAction(action: string, arg: number): string {
    const plans = ReadAllPlans();
    const layouts = PlanSummary(plans);
    const bySequences = SequencesByLayout(plans);
    /* review #3: a pick pointing at a sequence that no longer exists is dropped (no Goto/Off on a missing sequence) */
    const picks = ReadPicks(layouts, ReadFamilyVar).filter((pick) => SequenceExists(pick.sequence));
    if (arg !== arg) arg = 0; /* review #9: empty ABE_PreselArg gives NaN */

    if (action === "take" || action === "combine") {
        const fadeOf = FadeOfPick();
        const commands = action === "take" ? BuildTakeCommands(picks, bySequences, fadeOf) : BuildCombineCommands(picks, fadeOf);
        for (const command of commands) Cmd(command);
        return action + ": " + String(commands.length) + " komend, wyborów=" + String(picks.length);
    }
    if (action === "clear") {
        for (const command of BuildClearVarCommands(layouts)) Cmd(command);
        ResetTileAppearances(plans);
        return "clear: wybory wyzerowane";
    }
    if (action === "look_save") {
        if (!(arg >= 1 && arg <= PRESEL_LOOK_SLOTS)) return "look_save: zły slot " + String(arg);
        const masters = MastersEnabled() ? ReadMasters() : [];
        SetVar(GlobalVars(), LookVarName(arg), SerializeLook(picks, masters));
        return "look_save: slot " + String(arg) + " <- " + String(picks.length) + " wyborów, masterów=" + String(masters.length);
    }
    if (action === "preview") {
        const text = FormatPreview(picks);
        SetVar(GlobalVars(), "ABE_PreselPreview", text);
        Echo("[ABE] PRESELECT PREVIEW " + text);
        return "preview: " + String(picks.length) + " wyborów";
    }
    if (action === "look_export") {
        const lines: string[] = [];
        for (let slot = 1; slot <= PRESEL_LOOK_SLOTS; slot++) {
            const raw = ReadFamilyVar(LookVarName(slot));
            if (raw !== null && raw !== "") lines.push(FormatLookExport(slot, raw));
        }
        for (const line of lines) Echo("[ABE] LOOKEXPORT " + line);
        return "look_export: " + String(lines.length) + " slotów; " + WriteLooksFile(lines);
    }
    if (action === "look_import") {
        const text = ReadLooksFile();
        if (text === null) return "look_import: brak pliku lub brak io (import ręczny: SetGlobalVar \"ABE_PreselLook_<n>\" \"<tekst z LOOKEXPORT>\")";
        const entries = ParseLookExport(text);
        for (const entry of entries) SetVar(GlobalVars(), LookVarName(entry.slot), entry.raw);
        return "look_import: " + String(entries.length) + " slotów z pliku";
    }
    if (action === "capture") {
        /* the real state (sequences with a current cue) becomes the picks; tiles are lit accordingly; arg 1..8 also saves the look */
        const summary = plans.map((p) => ({ layout: p.layout, tiles: p.plan.tiles.map((t) => ({ sequence: t.sequence, group: t.group })) }));
        const allSequences: number[] = [];
        for (const p of plans) for (const t of p.plan.tiles) allSequences.push(t.sequence);
        const captured = CapturePicks(summary, ReadActiveSequences(allSequences));
        for (const command of BuildClearVarCommands(layouts)) Cmd(command);
        ResetTileAppearances(plans);
        for (const pick of captured) {
            const plan = plans.filter((p) => p.layout === pick.layout)[0];
            if (plan === undefined) continue;
            const tile = plan.plan.tiles.filter((t) => t.sequence === pick.sequence)[0];
            if (tile === undefined) continue;
            const siblings = plan.plan.tiles.filter((t) => t.group === tile.group).map((t) => ({ macro: t.macro, offAppearance: PRESEL_APPEARANCE_OFF }));
            for (const line of BuildTileLines(pick.layout, pick.group, pick.sequence, pick.cue, tile.macro, PRESEL_APPEARANCE_ON, siblings)) Cmd(line);
        }
        if (arg >= 1 && arg <= PRESEL_LOOK_SLOTS) {
            const masters = MastersEnabled() ? ReadMasters() : [];
            SetVar(GlobalVars(), LookVarName(arg), SerializeLook(captured, masters));
        }
        return "capture: " + String(captured.length) + " wyborów z działających sekwencji" + (arg >= 1 ? ", slot " + String(arg) : "");
    }
    if (action === "look_take" || action === "look_combine") {
        if (!(arg >= 1 && arg <= PRESEL_LOOK_SLOTS)) return action + ": zły slot " + String(arg);
        const raw = ReadFamilyVar(LookVarName(arg));
        const commands = BuildLookRecallCommands(raw, action === "look_take", bySequences, MastersEnabled(), FadeOfPick());
        for (const command of commands) Cmd(command);
        return action + ": slot " + String(arg) + ", " + String(commands.length) + " komend, wyborów w looku=" + String(ParseLook(raw).picks.length);
    }
    return "nieznana akcja " + action;
}
