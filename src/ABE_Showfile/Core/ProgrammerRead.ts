/*
 * Programmer read-back helper. Verified on the console (2026-10-12):
 *   - SelectionFirst / SelectionNext return LuaMultiReturn<[any, number, number, number]> and MUST be
 *     destructured (a plain assignment is compiled into a wrapping table);
 *   - GetUIChannelIndex(selected, GetAttributeIndex(name)) returns nil when the selected object has no such
 *     attribute (e.g. ColorRGB_R on the root of a pixel fixture, where it lives on the instances);
 *   - GetProgPhaser(ui, false)[1].absolute holds the value in MA3 percent (0..100).
 */

import { PercentToPhysical } from "../Presets/PanFan";

export interface ABEProgrammerReading {
    value: number | null;
    scanned: number;
    note: string;
}

const MAX_SELECTION_SCAN = 600;

/**
 * UI channel indexes of `attributeName` for every selected object that has it, in selection order
 * (verified 2026-10-25 on 2.5.1.1: the order is the grid order, `gridpos` 0..n-1).
 */
export function GetSelectionUiChannels(attributeName: string): any[] {
    const result: any[] = [];
    let attributeIndex: any = null;
    try { attributeIndex = GetAttributeIndex(attributeName); } catch (err) { attributeIndex = null; }
    if (attributeIndex === null || attributeIndex === undefined) return result;

    let scanned = 0;
    try {
        let [current] = SelectionFirst(true);

        while (current !== null && current !== undefined && scanned < MAX_SELECTION_SCAN) {
            scanned++;

            let ui: any = null;
            try { ui = GetUIChannelIndex(current, attributeIndex); } catch (err) { ui = null; }
            if (ui !== null && ui !== undefined) result.push(ui);

            [current] = SelectionNext(current);
        }
    } catch (err) {
        return result;
    }

    return result;
}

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

/*
 * `GetProgPhaser(...).absolute` is the position inside the attribute's range (UI percent); the command line takes
 * PHYSICAL units for Pan/Tilt (`Attribute "Pan" At 100` = 100 degrees, 0 = centre). The channel function holds
 * the range: PHYSICALTO at 0 %, PHYSICALFROM at 100 % (verified 2026-10-25, 2.5.1.1, Mac Viper Pan: 270 / -270;
 * 68.5185 % <-> 100 degrees).
 */
function ReadProperty(handle: any, name: string): number | null {
    try {
        const raw: any = handle.Get(handle, name);
        if (raw === null || raw === undefined) return null;
        const value = Number(raw);
        if (value !== value) return null;
        return value;
    } catch (err) {
        return null;
    }
}

/** Physical value (e.g. Pan degrees) of every selected object that has `attributeName`, in selection (grid) order. */
export function ReadSelectionPhysicalAll(attributeName: string): number[] {
    const values: number[] = [];
    let attributeIndex: any = null;
    try { attributeIndex = GetAttributeIndex(attributeName); } catch (err) { attributeIndex = null; }
    if (attributeIndex === null || attributeIndex === undefined) return values;

    let scanned = 0;
    try {
        let [current] = SelectionFirst(true);

        while (current !== null && current !== undefined && scanned < MAX_SELECTION_SCAN) {
            scanned++;

            let ui: any = null;
            try { ui = GetUIChannelIndex(current, attributeIndex); } catch (err) { ui = null; }

            if (ui !== null && ui !== undefined) {
                const phaser: any = GetProgPhaser(ui, false);
                const first: any = phaser !== null && phaser !== undefined ? phaser[1] : null;
                if (first !== null && first !== undefined) {
                    const channelFunction: any = GetChannelFunction(ui, attributeIndex);
                    const from = channelFunction !== null && channelFunction !== undefined ? ReadProperty(channelFunction, "PHYSICALFROM") : null;
                    const to = channelFunction !== null && channelFunction !== undefined ? ReadProperty(channelFunction, "PHYSICALTO") : null;
                    if (from !== null && to !== null) values.push(PercentToPhysical(Number(first.absolute), from, to));
                }
            }

            [current] = SelectionNext(current);
        }
    } catch (err) {
        return values;
    }

    return values;
}

/** Physical value of `attributeName` (e.g. Pan in degrees) on the first selected object that has it. */
export function ReadSelectionPhysical(attributeName: string): ABEProgrammerReading {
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
                const first: any = phaser !== null && phaser !== undefined ? phaser[1] : null;
                if (first !== null && first !== undefined) {
                    const percent = Number(first.absolute);
                    const channelFunction: any = GetChannelFunction(ui, attributeIndex);
                    const from = channelFunction !== null && channelFunction !== undefined ? ReadProperty(channelFunction, "PHYSICALFROM") : null;
                    const to = channelFunction !== null && channelFunction !== undefined ? ReadProperty(channelFunction, "PHYSICALTO") : null;
                    if (from === null || to === null) return { value: null, scanned, note: "no-physical-range" };
                    return { value: PercentToPhysical(percent, from, to), scanned, note: "ok" };
                }
            }

            [current] = SelectionNext(current);
        }
    } catch (err) {
        return { value: null, scanned, note: "read-error" };
    }

    return { value: null, scanned, note: "attribute-not-found-in-selection" };
}
