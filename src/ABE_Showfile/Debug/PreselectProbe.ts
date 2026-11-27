import { COLOR_PICKER_LAYOUT_NUMBER } from "../Presets/Numbers";

const TEMP_MACRO = 9990;

function Safe(label: string, fn: () => string): void {
    try { Echo("[ABE] PRESELPROBE " + label + " -> " + fn()); } catch (err) { Echo("[ABE] PRESELPROBE " + label + " failed: " + String(err)); }
}

/*
 * ABE_Debug=46 (T26b step 1): probe for the PRESELECT mechanism. Writes only a temporary macro (number 9990), deleted at the end.
 *  a) can a command line reach Lua with an argument (what a macro line would do),
 *  b) does a macro Appearance change on the fly (read-back),
 *  c) is the running-sequences collection readable in 2.5.1.1,
 *  d) what an element of layout 10 exposes as its object (read only).
 */
export function ProbePreselect(): void {
    Safe("c root.temp", () => {
        const temp: any = (Root() as any).Temp;
        if (temp === null || temp === undefined) return "Root().Temp nil";
        const collect: any = temp.RunningPlaybacksCollect;
        if (collect === null || collect === undefined) return "RunningPlaybacksCollect nil";
        const mine: any = collect.MyRunningSequences;
        if (mine === null || mine === undefined) return "MyRunningSequences nil";
        const list: any = mine.CmdlineChildren(mine);
        let n = 0;
        if (list !== null && list !== undefined) n = (list as any).length === undefined ? -1 : Number((list as any).length);
        return "ok children=" + String(n);
    });

    Safe("a lua-from-cmdline", () => {
        SetVar(GlobalVars(), "ABE_PreselProbe", "before");
        Cmd("Lua \"SetVar(GlobalVars(), 'ABE_PreselProbe', 'after')\"");
        return "var=" + String(GetVar(GlobalVars(), "ABE_PreselProbe"));
    });

    Safe("b macro appearance", () => {
        Cmd("Store Macro " + String(TEMP_MACRO) + " /NoConfirm");
        Cmd("Label Macro " + String(TEMP_MACRO) + " \"ABE PRESEL PROBE\"");
        const pool: any = DataPool().Macros;
        const macro: any = pool[TEMP_MACRO];
        if (macro === null || macro === undefined) return "temp macro not created";
        const before = String(macro.Appearance);
        Cmd("Set Macro " + String(TEMP_MACRO) + " 'Appearance' '100'");
        const after = String(macro.Appearance);
        Cmd("Delete Macro " + String(TEMP_MACRO) + " /NoConfirm");
        return "before=" + before + " after=" + after;
    });

    Safe("d element object", () => {
        const layouts: any = DataPool().Layouts;
        const layout: any = layouts[COLOR_PICKER_LAYOUT_NUMBER];
        if (layout === null || layout === undefined) return "layout missing";
        const element: any = layout[4];
        if (element === null || element === undefined) return "element 4 nil";
        return "object=" + String(element.Object) + " assigntype=" + String(element.AssignType);
    });
}
