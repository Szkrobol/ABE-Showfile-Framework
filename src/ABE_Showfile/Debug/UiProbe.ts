import { Append } from "../Core/UI/Builder";
import { DeleteObject } from "../Core/UI/Object";

/*
 * ABE_Debug=45: probe of the styling properties of the native UI components used by ABE windows (no show data is written).
 * Builds a throwaway window, Dump()s every component (the property list goes to the System Monitor), then tries to SET a list of
 * candidate style properties and echoes the read-back, then deletes the window. Results -> docs/GRANDMA3_REFERENCE.md.
 */

const CLASSES = ["TitleBar", "TitleButton", "CloseButton", "DialogFrame", "UILayoutGrid", "Button", "UIObject", "Label", "Edit"];

/* [property, value] pairs to try on every component. A failed set is only reported; the read-back shows whether it took. */
const CANDIDATES: string[][] = [
    ["BackColor", "1,0,0,1"],
    ["TextColor", "0,1,0,1"],
    ["Font", "Medium"],
    ["FontSize", "Large"],
    ["Icon", "star"],
    ["Image", "3.941"],
    ["Texture", "3.941"],
    ["Appearance", "700"],
    ["Text", "PROBE"],
    ["TextAlignmentH", "Left"],
    ["HasHover", "No"],
    ["Visible", "Yes"],
];

function Read(obj: any, name: string): string {
    try { return String(obj[name]); } catch (err) { return "<read failed>"; }
}

function ProbeComponent(parent: any, className: string): any {
    let obj: any = null;
    try { obj = Append(parent, className); } catch (err) { Echo("[ABE] UIPROBE " + className + " append failed: " + String(err)); return null; }
    if (obj === null || obj === undefined) { Echo("[ABE] UIPROBE " + className + " append returned nil"); return null; }
    Echo("[ABE] UIPROBE ---- " + className);
    try { obj.Dump(obj); } catch (err) { Echo("[ABE] UIPROBE " + className + " Dump failed: " + String(err)); }
    for (const candidate of CANDIDATES) {
        const before = Read(obj, candidate[0]);
        let failed = false;
        try { obj[candidate[0]] = candidate[1]; } catch (err) { failed = true; Echo("[ABE] UIPROBE " + className + "." + candidate[0] + " set failed: " + String(err)); }
        if (failed) continue;
        Echo("[ABE] UIPROBE " + className + "." + candidate[0] + " " + before + " -> " + Read(obj, candidate[0]) + " (set " + candidate[1] + ")");
    }
    return obj;
}

export function ProbeUiStyles(): void {
    const display: any = GetFocusDisplay();
    const overlay: any = display.ScreenOverlay;
    const base: any = Append(overlay, "BaseInput");
    base.Name = "ABE_UI_PROBE";
    base.W = 600;
    base.H = 400;
    base.Columns = 1;
    base.Rows = 2;
    Echo("[ABE] UIPROBE ---- BaseInput");
    try { base.Dump(base); } catch (err) { Echo("[ABE] UIPROBE BaseInput Dump failed: " + String(err)); }
    const frame: any = Append(base, "DialogFrame");
    frame.Columns = 1;
    frame.Rows = 1;
    const grid: any = Append(frame, "UILayoutGrid");
    grid.Columns = 1;
    grid.Rows = CLASSES.length;
    for (const className of CLASSES) ProbeComponent(grid, className);
    DeleteObject(overlay, base);
    Echo("[ABE] UIPROBE done");
}
