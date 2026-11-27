import { ABELayoutElement, LAYOUT_TILE } from "./LayoutEngine";
import { PRESEL_MACRO_BASE, PRESEL_MACRO_PER_LAYOUT } from "./Numbers";

/*
 * ABE-T26b: plan of a PRESELECT mirror layout (pure, no MA3 calls). Every SEQUENCE tile of the source layout (10..15) becomes a MACRO tile at the
 * same place; labels are copied. A ROW of the source layout is one exclusive GROUP (one pick per row, e.g. a zone's colours).
 */

export interface ABEPreselTile {
    macro: number;
    sequence: number;
    /* exclusive group = the source row ("R<n>") */
    group: string;
    name: string;
}

export interface ABEPreselectPlan {
    elements: ABELayoutElement[];
    tiles: ABEPreselTile[];
}

export interface ABEPreselSource {
    kind: "SEQUENCE" | "MACRO" | "LABEL";
    number: number;
    text: string;
    x: number;
    y: number;
    w: number;
    h: number;
}

export function PreselRowGroup(y: number): string {
    return "R" + String(Math.round(-y / LAYOUT_TILE));
}

export function PreselMacroNumber(sourceLayout: number, tileIndex: number, firstSourceLayout: number): number {
    return PRESEL_MACRO_BASE + (sourceLayout - firstSourceLayout) * PRESEL_MACRO_PER_LAYOUT + tileIndex + 1;
}

export function BuildPreselectPlan(
    sourceLayout: number, source: ABEPreselSource[], nameOf: (sequence: number) => string, firstSourceLayout: number,
): ABEPreselectPlan {
    const elements: ABELayoutElement[] = [];
    const tiles: ABEPreselTile[] = [];
    for (const element of source) {
        if (element.kind === "LABEL") {
            elements.push({ kind: "LABEL", number: 0, text: element.text, x: element.x, y: element.y, w: element.w, h: element.h });
        } else if (element.kind === "SEQUENCE") {
            const macro = PreselMacroNumber(sourceLayout, tiles.length, firstSourceLayout);
            tiles.push({ macro, sequence: element.number, group: PreselRowGroup(element.y), name: nameOf(element.number) });
            elements.push({ kind: "MACRO", number: macro, text: "", x: element.x, y: element.y, w: element.w, h: element.h, showName: true });
        }
    }
    return { elements, tiles };
}

/* groups of a plan, in order of first appearance */
export function PreselGroups(tiles: ABEPreselTile[]): string[] {
    const seen: { [g: string]: boolean } = {};
    const groups: string[] = [];
    for (const tile of tiles) {
        if (seen[tile.group] !== true) { seen[tile.group] = true; groups.push(tile.group); }
    }
    return groups;
}
