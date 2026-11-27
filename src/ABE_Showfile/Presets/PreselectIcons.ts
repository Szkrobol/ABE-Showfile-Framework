import { FileExists, GetImageLibraryPath } from "./ColorImages";
import { StoreIconAppearance } from "./FxIcons";
import { PRESEL_MACRO_CONTROL_BASE } from "./Numbers";

/*
 * Icons of the PRESELECT control layout 116 (T26c/E). Library masks tsz_take/combine/clear/capture/recall (inactive = white mask) imported to
 * images 3.991..3.995 and tinted by appearances 561..565; assigned to the control macros 69xx. Tile macros keep the red bar (980/981).
 * Numbers: images 3.991+ and appearances 561+ are outside every other range (OPT images 3.961.., OPT appearances 800/850).
 */

export const PRESEL_ICON_IMAGE_BASE = 990;
export const PRESEL_ICON_APPEARANCE_BASE = 560;

export type ABEPreselIconKey = "TAKE" | "COMBINE" | "CLEAR" | "SAVE" | "LOOK_TAKE";

export interface ABEPreselIcon {
    key: ABEPreselIconKey;
    slot: number;
    file: string;
    rgb: number[];
}

export function GetPreselIcons(): ABEPreselIcon[] {
    return [
        { key: "TAKE", slot: 1, file: "tsz_take_inactive", rgb: [90, 255, 90] },
        { key: "COMBINE", slot: 2, file: "tsz_combine_inactive", rgb: [255, 190, 0] },
        { key: "CLEAR", slot: 3, file: "tsz_clear_inactive", rgb: [255, 70, 70] },
        { key: "SAVE", slot: 4, file: "tsz_capture_inactive", rgb: [90, 160, 255] },
        { key: "LOOK_TAKE", slot: 5, file: "tsz_recall_inactive", rgb: [90, 255, 90] },
    ];
}

export function GetPreselIconImageNumber(icon: ABEPreselIcon): number {
    return PRESEL_ICON_IMAGE_BASE + icon.slot;
}

export function GetPreselIconAppearance(icon: ABEPreselIcon): number {
    return PRESEL_ICON_APPEARANCE_BASE + icon.slot;
}

/* control macro 6901 TAKE, 6902 COMBINE, 6903 CLEAR, 6911+ SAVE n, 6921+ LOOK n TAKE, 6931+ LOOK n ADD (the last reuses COMBINE) */
export function GetPreselIconKeyForMacro(macro: number): ABEPreselIconKey | null {
    const k = macro - PRESEL_MACRO_CONTROL_BASE;
    if (k === 1) return "TAKE";
    if (k === 2) return "COMBINE";
    if (k === 3) return "CLEAR";
    if (k >= 11 && k <= 18) return "SAVE";
    if (k >= 21 && k <= 28) return "LOOK_TAKE";
    if (k >= 31 && k <= 38) return "COMBINE";
    return null;
}

/* Commands that tint + assign the icons to the control macros that exist; a missing library file leaves the plain bar. */
export function BuildPreselIconAssignCommands(available: { [key: string]: boolean }): string[] {
    const commands: string[] = [];
    for (let k = 1; k <= 38; k++) {
        const macro = PRESEL_MACRO_CONTROL_BASE + k;
        const key = GetPreselIconKeyForMacro(macro);
        if (key === null) continue;
        const icon = GetPreselIcons().filter((i) => i.key === key)[0];
        if (available[key] !== true) continue;
        commands.push("Assign Appearance " + String(GetPreselIconAppearance(icon)) + " At Macro " + String(macro));
    }
    return commands;
}

export function ApplyPreselIcons(notes: string[]): void {
    const available: { [key: string]: boolean } = {};
    const library = GetImageLibraryPath();
    Cmd("UpdateContent Image 'Images'");
    for (const icon of GetPreselIcons()) {
        available[icon.key] = false;
        if (FileExists(library + "/" + icon.file + ".png") === false) {
            notes.push("brak pliku ikony " + icon.file + ".png w " + library + " (przycisk zostanie paskiem koloru)");
        } else {
            Cmd("Delete Image 3." + String(GetPreselIconImageNumber(icon)) + " /NoConfirm");
            const result: any = Cmd("Import Image \"Images\"." + String(GetPreselIconImageNumber(icon)) + " /File \"" + icon.file + ".png.xml\" /Path \"" + library + "\" /nc");
            if (result !== null && result !== undefined && String(result) === "OK") available[icon.key] = true;
            else notes.push("import ikony " + icon.file + " odrzucony");
        }
        StoreIconAppearance(GetPreselIconAppearance(icon), "ABE PRESEL " + icon.key, GetPreselIconImageNumber(icon), icon.rgb, available[icon.key]);
    }
    for (const command of BuildPreselIconAssignCommands(available)) Cmd(command);
}
