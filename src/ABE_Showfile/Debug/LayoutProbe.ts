import { FindChildByName } from "../Core/PoolRead";
import { COLOR_PICKER_LAYOUT_NUMBER } from "../Presets/Numbers";

function DumpElement(layout: any, k: number): void {
    const element: any = layout[k];
    if (element === null || element === undefined) { Echo("[ABE] LAYOUTPROBE [" + String(k) + "] nil"); return; }
    try {
        Echo("[ABE] LAYOUTPROBE [" + String(k) + "] name=" + String(element.name) + " class=" + String(element.GetClass(element)));
        element.Dump(element);
    } catch (err) {
        Echo("[ABE] LAYOUTPROBE [" + String(k) + "] failed: " + String(err));
    }
}

/*
 * ABE_Debug=44: READ-ONLY probe of the elements of the COLOR PICKER layout (T20 step 0). Nothing is written.
 * Dumps a few elements (first, a tile of each kind, last) so we learn how an element exposes its object and position.
 */
export function ProbeLayoutElements(): void {
    const pool: any = FindChildByName(DataPool(), "Layouts");
    if (pool === null || pool === undefined) { Echo("[ABE] LAYOUTPROBE no Layouts pool"); return; }
    const layout: any = pool[COLOR_PICKER_LAYOUT_NUMBER];
    if (layout === null || layout === undefined) { Echo("[ABE] LAYOUTPROBE layout " + String(COLOR_PICKER_LAYOUT_NUMBER) + " missing"); return; }
    let count = 0;
    try { count = Number(layout.Count(layout)); } catch (err) { Echo("[ABE] LAYOUTPROBE Count failed: " + String(err)); }
    Echo("[ABE] LAYOUTPROBE layout=" + String(COLOR_PICKER_LAYOUT_NUMBER) + " count=" + String(count));
    const indices: number[] = [4, 5, 6, count - 1, count];
    for (const k of indices) {
        if (k >= 1 && k <= count) DumpElement(layout, k);
    }
    DumpSequenceElements(pool);
}

/*
 * T30 step 0b (read-only): dump the first tiles of the POS layout (13). Those tiles are SEQUENCE elements; looking for a
 * cue/Goto related property that macro elements do not expose. ProbeActionValues (writes + restores) was verified on 2026-11-06 and is no longer called.
 */
function DumpSequenceElements(pool: any): void {
    const layout: any = pool[13];
    if (layout === null || layout === undefined) { Echo("[ABE] SEQPROBE layout 13 missing"); return; }
    for (const k of [2, 3, 4]) DumpElement(layout, k);
}

/*
 * T26/T27d: Action value check. Confirmed in 2.5.1.1 (docs/GRANDMA3_REFERENCE.md): Go+=3, Go-=4, Off=8, Pause=18; "Load" does not exist.
 * Candidates cut to the confirmed values plus one unknown ("Load") as a negative control. Set + read back, then the original is restored.
 */
export function ProbeActionValues(layout: any, k: number): void {
    const element: any = layout[k];
    if (element === null || element === undefined) return;
    const original = String(element.Action);
    Echo("[ABE] ACTIONPROBE [" + String(k) + "] original=" + original);
    for (const value of ["Go+", "Go-", "Off", "Pause", "Load"]) {
        Cmd("Set Layout " + String(COLOR_PICKER_LAYOUT_NUMBER) + "." + String(k) + " 'Action' '" + value + "'");
        Echo("[ABE] ACTIONPROBE set " + value + " -> read " + String(element.Action));
    }
    // T30 step 0: which enum numbers are accepted (0..30), and what the element exposes under accepted-but-unnamed values (5, 6) - looking for Goto.
    for (let n = 0; n <= 30; n++) {
        Cmd("Set Layout " + String(COLOR_PICKER_LAYOUT_NUMBER) + "." + String(k) + " 'Action' '" + String(n) + "'");
        Echo("[ABE] ACTIONPROBE num " + String(n) + " -> read " + String(element.Action));
    }
    for (const n of [5, 6]) {
        Cmd("Set Layout " + String(COLOR_PICKER_LAYOUT_NUMBER) + "." + String(k) + " 'Action' '" + String(n) + "'");
        Echo("[ABE] ACTIONPROBE dump after Action=" + String(n));
        try { element.Dump(element); } catch (err) { Echo("[ABE] ACTIONPROBE dump failed: " + String(err)); }
    }
    Cmd("Set Layout " + String(COLOR_PICKER_LAYOUT_NUMBER) + "." + String(k) + " 'Action' '" + original + "'");
    Echo("[ABE] ACTIONPROBE restored -> " + String(element.Action));
}
