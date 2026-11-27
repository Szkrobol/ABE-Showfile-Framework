import { GetImageLibraryPath, FileExists } from "./ColorImages";
import { FX_APPEARANCE_OFF_BASE, FX_APPEARANCE_ON_BASE, FX_IMAGE_BASE, POS_APPEARANCE_CUE_BASE, POS_APPEARANCE_OFF_BASE, POS_IMAGE_BASE } from "./Numbers";

/*
 * Icons of the FX layouts. They are the operator's own white masks (user image library tsz_*_inactive.png), imported like the
 * colour images (UpdateContent Image 'Images'; Import Image "Images".<n> /File ... /Path ...) and tinted by an appearance:
 * a dim one for "off", a bright one for "on" (the sequence's cue appearance shows the running effect).
 */

export type ABEFxIconKey = "SINE" | "SINE2" | "SAW" | "SNAP" | "STEP2" | "STEP4" | "BULB" | "STOP" | "INSIDE_OUT" | "ODD_EVEN" | "LEFT_RIGHT" | "SNAP2" | "DIM_OFF" | "EDIT";

export interface ABEFxIcon {
    key: ABEFxIconKey;
    /* library file without ".png" / ".png.xml" */
    file: string;
    /* tint when off / on (R,G,B) */
    off: number[];
    on: number[];
}

const DIM = [90, 90, 90];
const BRIGHT = [255, 255, 255];

/* The order is the number order: image 3.<FX_IMAGE_BASE + 1 + index>, appearances FX_APPEARANCE_*_BASE + 1 + index. */
export function GetFxIcons(): ABEFxIcon[] {
    return [
        { key: "SINE", file: "tsz_sine_inactive", off: DIM, on: BRIGHT },
        { key: "SINE2", file: "tsz_sine2_inactive", off: DIM, on: BRIGHT },
        { key: "SAW", file: "tsz_saw_inactive", off: DIM, on: BRIGHT },
        { key: "SNAP", file: "tsz_snap_on_inactive", off: DIM, on: BRIGHT },
        { key: "STEP2", file: "tsz_step2_inactive", off: DIM, on: BRIGHT },
        { key: "STEP4", file: "tsz_step4_inactive", off: DIM, on: BRIGHT },
        { key: "BULB", file: "tsz_dimmer_inactive", off: BRIGHT, on: BRIGHT },
        { key: "STOP", file: "tsz_stop_inactive", off: BRIGHT, on: BRIGHT },
        { key: "INSIDE_OUT", file: "tsz_inside_out_inactive", off: DIM, on: BRIGHT },
        { key: "ODD_EVEN", file: "tsz_odd_even_inactive", off: DIM, on: BRIGHT },
        { key: "LEFT_RIGHT", file: "tsz_left_right_inactive", off: DIM, on: BRIGHT },
        { key: "SNAP2", file: "tsz_snap_on2_inactive", off: DIM, on: BRIGHT },
        { key: "DIM_OFF", file: "tsz_dimmer_off_inactive", off: DIM, on: BRIGHT },
        { key: "EDIT", file: "tsz_custom_inactive", off: BRIGHT, on: BRIGHT },
    ];
}

function IndexOf(key: ABEFxIconKey): number {
    const icons = GetFxIcons();
    for (let i = 0; i < icons.length; i++) {
        if (icons[i].key === key) return i;
    }
    return 0;
}

export function GetFxIconImageNumber(key: ABEFxIconKey): number {
    return FX_IMAGE_BASE + 1 + IndexOf(key);
}

export function GetFxIconOffAppearance(key: ABEFxIconKey): number {
    return FX_APPEARANCE_OFF_BASE + 1 + IndexOf(key);
}

export function GetFxIconOnAppearance(key: ABEFxIconKey): number {
    return FX_APPEARANCE_ON_BASE + 1 + IndexOf(key);
}

/* Effect key (Presets/EffectRecipes.ts, Presets/ColorEffects.ts) -> icon of its column. */
export function GetEffectIconKey(key: string): ABEFxIconKey {
    switch (key) {
        case "WAVE": return "SINE";
        case "SINE": return "SINE";
        case "CENTER": return "INSIDE_OUT";
        case "EVEN_ODD": return "ODD_EVEN";
        case "SNAP_EO": return "ODD_EVEN";
        case "BOUNCE": return "LEFT_RIGHT";
        case "BREATHE": return "SINE2";
        case "PUNCH": return "SNAP";
        case "SNAP": return "SNAP";
        case "PWM": return "SNAP2";
        /* MOVE FX (Presets/MoveFx.ts); CIRCLE / EIGHT / FLY_* keep the default icon until the operator supplies their own */
        case "PAN_SINE": return "SINE";
        case "TILT_SINE": return "SINE";
        case "TILT_PLUS_SINE": return "SINE2";
        case "PAN_SNAP": return "SNAP";
        case "TILT_SNAP": return "SNAP2";
        default: return "STEP4";
    }
}

export function BuildFxIconImportCommand(icon: ABEFxIcon, libraryPath: string): string {
    return "Import Image \"Images\"." + String(GetFxIconImageNumber(icon.key)) + " /File \"" + icon.file + ".png.xml\" /Path \"" + libraryPath + "\" /nc";
}

/* Imports the icons and writes the appearances; returns which icons are available (a missing file leaves a plain colour bar). */
export function ImportFxIcons(notes: string[]): { [key: string]: boolean } {
    const available: { [key: string]: boolean } = {};
    const icons = GetFxIcons();
    const library = GetImageLibraryPath();

    Cmd("UpdateContent Image 'Images'");
    for (let i = 0; i < icons.length; i++) {
        const icon = icons[i];
        available[icon.key] = false;
        if (FileExists(library + "/" + icon.file + ".png") === false) {
            notes.push("brak pliku ikony " + icon.file + ".png w " + library + " (przycisk zostanie paskiem koloru)");
            continue;
        }
        Cmd("Delete Image 3." + String(GetFxIconImageNumber(icon.key)) + " /NoConfirm");
        const result: any = Cmd(BuildFxIconImportCommand(icon, library));
        if (result !== null && result !== undefined && String(result) === "OK") available[icon.key] = true;
        else notes.push("import ikony " + icon.file + " odrzucony");

        StoreIconAppearance(GetFxIconOffAppearance(icon.key), "ABE FX " + icon.key + " off", GetFxIconImageNumber(icon.key), icon.off, available[icon.key]);
        StoreIconAppearance(GetFxIconOnAppearance(icon.key), "ABE FX " + icon.key + " on", GetFxIconImageNumber(icon.key), icon.on, available[icon.key]);
    }
    return available;
}

export function StoreIconAppearance(number: number, name: string, imageNumber: number, rgb: number[], hasImage: boolean): void {
    Cmd("Store Appearance " + String(number) + " /Overwrite");
    Cmd("Label Appearance " + String(number) + " \"" + name + "\"");
    Cmd("Set Appearance " + String(number) + " 'ImageMode' 'Bar'");
    if (hasImage) Cmd("Assign Image 3." + String(imageNumber) + " At Appearance " + String(number));
    Cmd("Set Appearance " + String(number) + " 'ImageR' '" + String(rgb[0]) + "'");
    Cmd("Set Appearance " + String(number) + " 'ImageG' '" + String(rgb[1]) + "'");
    Cmd("Set Appearance " + String(number) + " 'ImageB' '" + String(rgb[2]) + "'");
    Cmd("Set Appearance " + String(number) + " 'ImageAlpha' '255'");
}

/*
 * Icons of layout 13 POS: one library image per kind (slot 1..10 = column order of GetPosKinds()). The sequence looks dim
 * (off); every cue gets its own tint, so the button shows the current height: LOW blue, MID amber, HIGH white.
 * Single-cue kinds (BACKLIGHT, SPECIAL) light up white.
 */
export interface ABEPosIcon {
    kind: string;
    slot: number;
    file: string;
}

/* tsz_x_* and tsz_backlight_* are new (generated, repo: assets/icons/, copied into the user library); the rest are existing library files.
   BACKLIGHT 2 still approximates with fan_out_down. LOW/MID/HIGH markers (tsz_low/mid/high) exist but are not wired: a tile carries one image. */
export function GetPosIcons(): ABEPosIcon[] {
    return [
        { kind: "STRAIGHT", slot: 1, file: "tsz_straight_down_inactive" },
        { kind: "FAN_IN", slot: 2, file: "tsz_fan_in_down_inactive" },
        { kind: "FAN_OUT", slot: 3, file: "tsz_fan_out_down_inactive" },
        { kind: "CENTER", slot: 4, file: "tsz_fan_out_up_inactive" },
        { kind: "X", slot: 5, file: "tsz_x_inactive" },
        { kind: "FAN_3", slot: 6, file: "tsz_fan3_up_inactive" },
        { kind: "BACKLIGHT", slot: 7, file: "tsz_ambient_inactive" },
        { kind: "BACKLIGHT_2", slot: 8, file: "tsz_straight_up_inactive" },
        { kind: "SPECIAL_1", slot: 9, file: "tsz_special_pos1_inactive" },
        { kind: "SPECIAL_2", slot: 10, file: "tsz_special_pos2_inactive" },
    ];
}

export const POS_HEIGHT_TINTS: number[][] = [[70, 150, 255], [255, 190, 0], [255, 255, 255]];

/* slots 1..6 are the height kinds (3 cues), 7..10 single-cue kinds */
export function GetPosIconHeights(slot: number): number {
    return slot <= 6 ? 3 : 1;
}

export function GetPosIconImageNumber(slot: number): number {
    return POS_IMAGE_BASE + slot;
}

export function GetPosIconOffAppearance(slot: number): number {
    return POS_APPEARANCE_OFF_BASE + slot;
}

/* height 1..3 (LOW/MID/HIGH); single-cue kinds use height 1 */
export function GetPosIconCueAppearance(slot: number, height: number): number {
    return POS_APPEARANCE_CUE_BASE + (slot - 1) * 3 + height;
}

export function BuildPosIconImportCommand(icon: ABEPosIcon, libraryPath: string): string {
    return "Import Image \"Images\"." + String(GetPosIconImageNumber(icon.slot)) + " /File \"" + icon.file + ".png.xml\" /Path \"" + libraryPath + "\" /nc";
}

/* Imports the POS icons and writes their appearances; returns which slots got an image (a missing file leaves a plain colour bar). */
export function ImportPosIcons(notes: string[]): { [slot: number]: boolean } {
    const available: { [slot: number]: boolean } = {};
    const icons = GetPosIcons();
    const library = GetImageLibraryPath();

    Cmd("UpdateContent Image 'Images'");
    for (let i = 0; i < icons.length; i++) {
        const icon = icons[i];
        available[icon.slot] = false;
        if (FileExists(library + "/" + icon.file + ".png") === false) {
            notes.push("brak pliku ikony " + icon.file + ".png w " + library + " (przycisk POS zostanie paskiem koloru)");
        } else {
            Cmd("Delete Image 3." + String(GetPosIconImageNumber(icon.slot)) + " /NoConfirm");
            const result: any = Cmd(BuildPosIconImportCommand(icon, library));
            if (result !== null && result !== undefined && String(result) === "OK") available[icon.slot] = true;
            else notes.push("import ikony " + icon.file + " odrzucony");
        }
        const image = GetPosIconImageNumber(icon.slot);
        StoreIconAppearance(GetPosIconOffAppearance(icon.slot), "ABE POS " + icon.kind + " off", image, DIM, available[icon.slot]);
        const heights = GetPosIconHeights(icon.slot);
        for (let h = 1; h <= heights; h++) {
            const tint = heights === 3 ? POS_HEIGHT_TINTS[h - 1] : BRIGHT;
            StoreIconAppearance(GetPosIconCueAppearance(icon.slot, h), "ABE POS " + icon.kind + (heights === 3 ? " " + ["LOW", "MID", "HIGH"][h - 1] : " on"), image, tint, available[icon.slot]);
        }
    }
    return available;
}
