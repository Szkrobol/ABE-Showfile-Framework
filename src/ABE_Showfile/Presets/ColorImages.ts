import { COLOR_IMAGE_BASE } from "./Numbers";

/*
 * Images of the colour buttons. They are the operator's own graphics (from the old TSZ Color Picker), already in the MA3
 * user image library as tsz_col_*.png + .png.xml: white masks that the appearance tints with the colour. ABE only imports
 * them into the show's Images pool (pool 3), never writes the files:
 *   UpdateContent Image 'Images'
 *   Import Image "Images".<n> /File "<name>.png.xml" /Path "<library>" /nc        (verified on MA3 2.5.1.1)
 * then `Assign Image 3.<n> At Appearance <a>` (Presets/ColorAppearance.ts). A missing file is not an error here: the
 * appearance then stays a plain colour bar.
 */

export type ABEColorImageKey = "CIRCLE" | "STAR" | "FX" | "ARROW";

export interface ABEColorImage {
    key: ABEColorImageKey;
    /* name of the library file without ".png" / ".png.xml" */
    file: string;
    /* number in the Images pool (3.<number>) */
    number: number;
}

export const DEFAULT_IMAGE_LIBRARY_PATH = "C:/ProgramData/MALightingTechnology/gma3_library/media/images";

export function GetColorImages(): ABEColorImage[] {
    return [
        { key: "CIRCLE", file: "tsz_col_single_inactive", number: COLOR_IMAGE_BASE + 1 },
        { key: "STAR", file: "tsz_col_single_active", number: COLOR_IMAGE_BASE + 2 },
        { key: "FX", file: "tsz_col_fx_active", number: COLOR_IMAGE_BASE + 3 },
        { key: "ARROW", file: "tsz_col_all_active", number: COLOR_IMAGE_BASE + 4 },
    ];
}

export function GetColorImage(key: ABEColorImageKey): ABEColorImage {
    const images = GetColorImages();
    for (let i = 0; i < images.length; i++) {
        if (images[i].key === key) return images[i];
    }
    return images[0];
}

export function BuildColorImageImportCommand(image: ABEColorImage, libraryPath: string): string {
    return "Import Image \"Images\"." + String(image.number) + " /File \"" + image.file + ".png.xml\" /Path \"" + libraryPath + "\" /nc";
}

function ForwardSlashes(path: string): string {
    let result = "";
    for (let i = 0; i < path.length; i++) result += path.charAt(i) === "\\" ? "/" : path.charAt(i);
    return result;
}

/* The user image library of this MA3 (falls back to the default onPC location). */
export function GetImageLibraryPath(): string {
    try {
        const path: any = GetPath(Enums.PathType.UserImageLibrary);
        if (path !== null && path !== undefined && String(path).length > 0) return ForwardSlashes(String(path));
    } catch (err) {}
    return DEFAULT_IMAGE_LIBRARY_PATH;
}

/* true / false when the file can be checked, null when this MA3 gives no file access. */
export function FileExists(path: string): boolean | null {
    try {
        const handle: any = (io as any).open(path, "rb");
        if (handle === null || handle === undefined) return false;
        handle.close(handle);
        return true;
    } catch (err) {
        return null;
    }
}

declare const io: any;

/*
 * Imports the images into the Images pool (re-importing replaces ours). Returns which of them are available; a file that
 * is certainly missing is reported and skipped (MA3 would create an empty image for it).
 */
export function ImportColorImages(notes: string[]): { [key: string]: boolean } {
    const available: { [key: string]: boolean } = {};
    const images = GetColorImages();
    const library = GetImageLibraryPath();

    Cmd("UpdateContent Image 'Images'");
    for (let i = 0; i < images.length; i++) {
        const image = images[i];
        available[image.key] = false;

        if (FileExists(library + "/" + image.file + ".png") === false) {
            notes.push("brak pliku obrazu " + image.file + ".png w " + library + " (appearance zostanie paskiem koloru)");
            continue;
        }

        Cmd("Delete Image 3." + String(image.number) + " /NoConfirm");
        const result: any = Cmd(BuildColorImageImportCommand(image, library));
        if (result !== null && result !== undefined && String(result) === "OK") available[image.key] = true;
        else notes.push("import obrazu " + image.file + " odrzucony");
    }

    return available;
}
