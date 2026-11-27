/*
 * Layout sync (ABE-T20): pure comparison of the PLANNED layout with what the layout holds now. No MA3 calls here.
 *
 * Identity of an element: tiles = (kind, object number); labels = their text. The result tells what to add (planned but
 * missing), move (present, on the generated grid, but at another place than planned: a row closed up after a zone was
 * removed, an FX row that shifted) and remove (labels no longer planned). Tiles of objects that are not in the plan are
 * left alone (they may be the operator's own). Elements OFF the generated grid are the operator's manual layout: never moved.
 */

export type ABESyncKind = "SEQUENCE" | "MACRO" | "LABEL";

export interface ABESyncElement {
    kind: ABESyncKind;
    number: number;
    text: string;
    x: number;
    y: number;
    w: number;
    h: number;
}

/* An element read back from the layout; `index` is its position in the layout (1-based). */
export interface ABECurrentLayoutElement extends ABESyncElement {
    index: number;
}

export interface ABELayoutMove { index: number; x: number; y: number; }

export interface ABELayoutDiff {
    add: ABESyncElement[];
    move: ABELayoutMove[];
    /* layout indices, highest first (safe to delete one after another) */
    remove: number[];
}

/* Grid of the generated layouts: tiles 50 apart, label column 150 wide. */
const GRID_STEP = 50;

function OnGrid(element: ABESyncElement): boolean {
    return element.x % GRID_STEP === 0 && element.y % GRID_STEP === 0;
}

function Key(element: ABESyncElement): string {
    return element.kind === "LABEL" ? "L:" + element.text : (element.kind === "SEQUENCE" ? "S:" : "M:") + String(element.number);
}

/*
 * `retire` = tiles ABE generated earlier that the plan no longer wants (a zone switched off in the matrix): removed wherever
 * they sit, since the operator asked for them to go. Anything not in plan and not in retire stays.
 */
export function DiffLayout(plan: ABESyncElement[], current: ABECurrentLayoutElement[], retire: ABESyncElement[] = []): ABELayoutDiff {
    const planned = new Map<string, ABESyncElement>();
    for (const element of plan) planned.set(Key(element), element);
    const retired = new Set<string>();
    for (const element of retire) {
        if (!planned.has(Key(element))) retired.add(Key(element));
    }

    const present = new Set<string>();
    const move: ABELayoutMove[] = [];
    const remove: number[] = [];

    for (const element of current) {
        /* the blank element a fresh layout starts with has no text and no object: not ours to judge */
        if (element.kind === "LABEL" && element.text === "") continue;
        const key = Key(element);
        const wanted = planned.get(key);
        if (wanted === undefined) {
            if (retired.has(key)) remove.push(element.index);
            else if (element.kind === "LABEL" && OnGrid(element)) remove.push(element.index);
            continue;
        }
        if (present.has(key)) continue; /* a duplicate: the first one counts */
        present.add(key);
        if (OnGrid(element) && (element.x !== wanted.x || element.y !== wanted.y)) {
            move.push({ index: element.index, x: wanted.x, y: wanted.y });
        }
    }

    const add: ABESyncElement[] = [];
    for (const element of plan) {
        if (!present.has(Key(element))) add.push(element);
    }
    remove.sort((a, b) => b - a);
    return { add, move, remove };
}

export function IsLayoutInSync(diff: ABELayoutDiff): boolean {
    return diff.add.length === 0 && diff.move.length === 0 && diff.remove.length === 0;
}
