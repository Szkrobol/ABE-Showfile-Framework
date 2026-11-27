import { ReadFadeVar } from "../Core/FadeState";
import { FindChildByName } from "../Core/PoolRead";
import { RunAll } from "./ColorPicker";
import { BuildFxMacroCreationCommands } from "./FxLayout";
import { ResolveCueFade } from "./FadeSettings";
import { ABELayoutSpec, ExecuteLayoutBuild, ReadLayoutElements } from "./LayoutEngine";
import { DiffLayout } from "./LayoutSync";
import { RIG_FX_LAYOUT_NAME, RIG_FX_LAYOUT_NUMBER, RIG_FX_MACRO_STOP, SPEED_MASTER_MOVE } from "./Numbers";
import { ImportFxIcons } from "./FxIcons";
import {
    BuildRigDimSwitchCommands, BuildRigFxAppearanceCommands, BuildRigFxCommands, BuildRigFxLayoutPlan, BuildRigFxStopLines, FindRigGroup,
    GetRigFxCombos, GetRigFxSequenceNumber, RIG_FX_SWITCH_SEQUENCE, RIG_GROUP_PREFIX,
} from "./RigFx";

/* ABE-T26c: the MA3-facing part of the ALL-RIG effects (see Presets/RigFx.ts). Without a group "RIG Group…" nothing is written. */

export const RIG_GROUP_MISSING_NOTE = "Brak grupy '" + RIG_GROUP_PREFIX + "…' w puli Groups: utwórz ją ręcznie (cały rig) i uruchom sekcję ponownie";

function IsOk(result: any): boolean {
    return result !== null && result !== undefined && String(result) === "OK";
}

/* All groups of the pool (sparse numbering: 1..999, nil entries skipped). */
export function ReadGroups(): { number: number; name: string }[] {
    const result: { number: number; name: string }[] = [];
    const pool: any = FindChildByName(DataPool(), "Groups");
    if (pool === null || pool === undefined) return result;
    for (let n = 1; n <= 999; n++) {
        const group: any = pool[n];
        if (group === null || group === undefined) continue;
        result.push({ number: n, name: String(group.name) });
    }
    return result;
}

export function FindRigGroupInShow(): { number: number; name: string; count: number } | null {
    return FindRigGroup(ReadGroups());
}

function MakeSpec(): ABELayoutSpec {
    const elements = BuildRigFxLayoutPlan();
    return { number: RIG_FX_LAYOUT_NUMBER, name: RIG_FX_LAYOUT_NAME, tag: "RIG FX LAYOUT", plan: () => elements, diff: (_f, current) => DiffLayout(elements, current) };
}

export function ExecuteRigFxBuild(rebuild: boolean): { executed: number; failed: number; notes: string[] } {
    const notes: string[] = [];
    let executed = 0;
    let failed = 0;
    const group = FindRigGroupInShow();
    if (group === null) {
        notes.push(RIG_GROUP_MISSING_NOTE);
        return { executed, failed, notes };
    }
    if (group.count > 1) notes.push("Grup '" + RIG_GROUP_PREFIX + "…' jest " + String(group.count) + "; użyto najniższej: " + String(group.number) + " '" + group.name + "'");

    Cmd("Store Master 3." + String(SPEED_MASTER_MOVE));
    const cueFade = ResolveCueFade(RIG_FX_LAYOUT_NUMBER, 0, false, ReadFadeVar);
    for (const combo of GetRigFxCombos()) {
        let ok = true;
        for (const command of BuildRigFxCommands(combo, group.number, cueFade)) {
            if (!IsOk(Cmd(command))) {
                ok = false;
                notes.push("RIG " + combo.name + ": komenda odrzucona -> " + command);
                break;
            }
        }
        if (ok) executed++;
        else failed++;
    }
    Cmd("ClearAll");

    let switchOk = true;
    for (const command of BuildRigDimSwitchCommands(group.number, cueFade)) {
        if (!IsOk(Cmd(command))) {
            switchOk = false;
            notes.push("RIG Dimmer: komenda odrzucona -> " + command);
            break;
        }
    }
    if (switchOk) executed++;
    else failed++;
    Cmd("ClearAll");

    const macroCommands = BuildFxMacroCreationCommands({ number: RIG_FX_MACRO_STOP, name: "STOP RIG", lines: BuildRigFxStopLines() });
    if (RunAll(macroCommands, "makro STOP RIG", notes)) executed++;
    else failed++;

    /* icons: the FX icon library (images 3.921+, appearances 601+/651+) is imported here too; a missing icon file only leaves a colour bar */
    ImportFxIcons(notes);
    for (const command of BuildRigFxAppearanceCommands()) Cmd(command);

    const layout = ExecuteLayoutBuild(MakeSpec(), [], rebuild);
    executed += layout.executed;
    failed += layout.failed;
    for (const n of layout.notes) notes.push(n);
    return { executed, failed, notes };
}

/* Verify: the group exists, the sequences and the STOP macro exist, layout 16 holds all tiles. No group = a note, not a failure. */
export function VerifyRigFx(): { passed: number; failed: number; notes: string[] } {
    const notes: string[] = [];
    let passed = 0;
    let failed = 0;
    const group = FindRigGroupInShow();
    if (group === null) {
        notes.push(RIG_GROUP_MISSING_NOTE);
        return { passed, failed, notes };
    }
    const sequences: any = FindChildByName(DataPool(), "Sequences");
    const macros: any = FindChildByName(DataPool(), "Macros");
    const exists = (pool: any, n: number) => { const o: any = pool !== null && pool !== undefined ? pool[n] : null; return o !== null && o !== undefined; };
    for (const combo of GetRigFxCombos()) {
        if (exists(sequences, GetRigFxSequenceNumber(combo.slot))) passed++;
        else { failed++; notes.push("Brak sekwencji " + String(GetRigFxSequenceNumber(combo.slot)) + " " + combo.name); }
    }
    if (exists(sequences, RIG_FX_SWITCH_SEQUENCE)) passed++;
    else { failed++; notes.push("Brak sekwencji " + String(RIG_FX_SWITCH_SEQUENCE) + " RIG Dimmer"); }
    if (exists(macros, RIG_FX_MACRO_STOP)) passed++;
    else { failed++; notes.push("Brak makra " + String(RIG_FX_MACRO_STOP) + " STOP RIG"); }
    const layout = ReadLayoutElements(RIG_FX_LAYOUT_NUMBER);
    const wanted = BuildRigFxLayoutPlan().length;
    const have = layout === null ? 0 : layout.length;
    if (have >= wanted) passed++;
    else { failed++; notes.push("Layout " + String(RIG_FX_LAYOUT_NUMBER) + ": elementów " + String(have) + "/" + String(wanted)); }
    return { passed, failed, notes };
}
