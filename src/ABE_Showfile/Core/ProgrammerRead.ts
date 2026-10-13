/*
 * Programmer read-back helper. Verified on the console (2026-10-12):
 *   - SelectionFirst / SelectionNext return LuaMultiReturn<[any, number, number, number]> and MUST be
 *     destructured (a plain assignment is compiled into a wrapping table);
 *   - GetUIChannelIndex(selected, GetAttributeIndex(name)) returns nil when the selected object has no such
 *     attribute (e.g. ColorRGB_R on the root of a pixel fixture, where it lives on the instances);
 *   - GetProgPhaser(ui, false)[1].absolute holds the value in MA3 percent (0..100).
 */

export interface ABEProgrammerReading {
    value: number | null;
    scanned: number;
    note: string;
}

const MAX_SELECTION_SCAN = 600;

/** Value of `attributeName` on the first selected object that has it (scans the selection). */
export function ReadSelectionAttribute(attributeName: string): ABEProgrammerReading {
    let attributeIndex: any = null;
    try { attributeIndex = GetAttributeIndex(attributeName); } catch (err) { attributeIndex = null; }
    if (attributeIndex === null || attributeIndex === undefined) {
        return { value: null, scanned: 0, note: "no-attribute-index" };
    }

    let scanned = 0;
    try {
        let [current] = SelectionFirst(true);

        while (current !== null && current !== undefined && scanned < MAX_SELECTION_SCAN) {
            scanned++;

            let ui: any = null;
            try { ui = GetUIChannelIndex(current, attributeIndex); } catch (err) { ui = null; }

            if (ui !== null && ui !== undefined) {
                const phaser: any = GetProgPhaser(ui, false);
                if (phaser !== null && phaser !== undefined) {
                    const first: any = phaser[1];
                    if (first !== null && first !== undefined) {
                        return { value: Number(first.absolute), scanned, note: "ok" };
                    }
                }
            }

            [current] = SelectionNext(current);
        }
    } catch (err) {
        return { value: null, scanned, note: "read-error" };
    }

    return { value: null, scanned, note: "attribute-not-found-in-selection" };
}
