/*
 * ABE-T26b: PRESELECT logic (pure, no MA3 calls; the reader is injected).
 *
 * Model: every layout (10..15) is divided into exclusive GROUPS (one pick per group, e.g. a zone's colour row). A PRESELECT tile (a macro with
 * bare command lines, no Lua - see docs/GRANDMA3_REFERENCE.md 14) stores the pick in the global var ABE_Presel_<layout>_<group> = "<seq>:<cue>".
 * TAKE / COMBINE are executed by the plugin (macro: SetGlobalVar ABE_Debug 47 / 48 + Call Plugin) because the selection is dynamic:
 *   TAKE    = Goto every picked cue and Off every other sequence of the layouts that have a pick,
 *   COMBINE = Goto every picked cue only.
 * IMPACT LOOK = a snapshot of the picks (and optionally playback master values), kept in ABE_PreselLook_<n> as text.
 */

import { FormatFadeSeconds, ResolveCueFade } from "./FadeSettings";

export type ABEPreselReader = (varName: string) => string | null;

export const PRESEL_VAR_PREFIX = "ABE_Presel_";
export const PRESEL_LOOK_VAR_PREFIX = "ABE_PreselLook_";
export const PRESEL_LOOK_SLOTS = 8;

export interface ABEPreselPick {
    layout: number;
    group: string;
    sequence: number;
    cue: number;
}

export function PreselVarName(layout: number, group: string): string {
    return PRESEL_VAR_PREFIX + String(layout) + "_" + group;
}

export function LookVarName(slot: number): string {
    return PRESEL_LOOK_VAR_PREFIX + String(slot);
}

/* "12:3" -> {12, 3}; anything else -> null */
export function ParsePickValue(raw: string | null): { sequence: number; cue: number } | null {
    if (raw === null || raw === undefined || raw === "") return null;
    const parts = String(raw).split(":");
    if (parts.length !== 2) return null;
    const sequence = Number(parts[0]);
    const cue = Number(parts[1]);
    if (!(sequence >= 1) || !(cue >= 1) || Math.floor(sequence) !== sequence || Math.floor(cue) !== cue) return null;
    return { sequence, cue };
}

export function FormatPickValue(sequence: number, cue: number): string {
    return String(sequence) + ":" + String(cue);
}

/* groups per layout: the plugin knows them from the layout builders; here only read the picks */
export function ReadPicks(layouts: { layout: number; groups: string[] }[], read: ABEPreselReader): ABEPreselPick[] {
    const picks: ABEPreselPick[] = [];
    for (const entry of layouts) {
        for (const group of entry.groups) {
            const value = ParsePickValue(read(PreselVarName(entry.layout, group)));
            if (value !== null) picks.push({ layout: entry.layout, group, sequence: value.sequence, cue: value.cue });
        }
    }
    return picks;
}

/* the macro lines of ONE tile: store the pick, light this tile and put the other tiles of the group in the "off" look */
export function BuildTileLines(
    layout: number, group: string, sequence: number, cue: number, tileMacro: number, selectedAppearance: number,
    siblings: { macro: number; offAppearance: number }[],
): string[] {
    const lines: string[] = [];
    lines.push("SetGlobalVar \"" + PreselVarName(layout, group) + "\" \"" + FormatPickValue(sequence, cue) + "\"");
    for (const sibling of siblings) {
        if (sibling.macro === tileMacro) continue;
        lines.push("Assign Appearance " + String(sibling.offAppearance) + " At Macro " + String(sibling.macro));
    }
    lines.push("Assign Appearance " + String(selectedAppearance) + " At Macro " + String(tileMacro));
    return lines;
}

function GotoLine(pick: { sequence: number; cue: number }): string {
    return "Goto Sequence " + String(pick.sequence) + " Cue " + String(pick.cue);
}

/* T29: optional fade of a pick (seconds, or null = write nothing); the CueFade line goes right before its Goto */
export type ABEPickFade = (pick: ABEPreselPick) => number | null;

function GotoWithFade(pick: ABEPreselPick, fadeOf?: ABEPickFade): string[] {
    const lines: string[] = [];
    if (fadeOf !== undefined) {
        const seconds = fadeOf(pick);
        if (seconds !== null && seconds >= 0) {
            lines.push("Set Sequence " + String(pick.sequence) + " Cue " + String(pick.cue) + " Property \"CueFade\" \"" + FormatFadeSeconds(seconds) + "\"");
        }
    }
    lines.push(GotoLine(pick));
    return lines;
}

function GotoAll(picks: ABEPreselPick[], fadeOf?: ABEPickFade): string[] {
    const lines: string[] = [];
    for (const pick of picks) for (const line of GotoWithFade(pick, fadeOf)) lines.push(line);
    return lines;
}

export function BuildCombineCommands(picks: ABEPreselPick[], fadeOf?: ABEPickFade): string[] {
    return GotoAll(picks, fadeOf);
}

/* zone number from a sequence name like "FX Z04 Move Circle" / "Z01 COL White" (first "Z" + two digits); null when absent */
export function ZoneFromSequenceName(name: string): number | null {
    const text = String(name);
    for (let i = 0; i + 2 < text.length; i++) {
        if (text.charAt(i) !== "Z") continue;
        const d1 = text.charCodeAt(i + 1) - 48;
        const d2 = text.charCodeAt(i + 2) - 48;
        if (d1 >= 0 && d1 <= 9 && d2 >= 0 && d2 <= 9) return d1 * 10 + d2;
    }
    return null;
}

/* CueFade of one pick: the layout's fade (ABE_Fade_L<n> / default); a colour layout in a colour-wheel-ignoring zone gets 0. Unset = null. */
export function PickFadeSeconds(pick: ABEPreselPick, colourLayout: boolean, zoneId: number | null, read: ABEPreselReader): number | null {
    return ResolveCueFade(pick.layout, zoneId === null ? 0 : zoneId, colourLayout && zoneId !== null, read, null);
}

/* PREVIEW text: "L10 R1=401:1, R2=402:1 | L13 ..." (empty picks -> "brak wyboru") */
export function FormatPreview(picks: ABEPreselPick[]): string {
    if (picks.length === 0) return "brak wyboru";
    return picks.map((pick) => "L" + String(pick.layout) + " " + pick.group + "=" + FormatPickValue(pick.sequence, pick.cue)).join(", ");
}

/* look export file/log: one line "LOOK <slot> <text>"; import parses the same lines (slot 1..PRESEL_LOOK_SLOTS, text must parse as a look) */
export function FormatLookExport(slot: number, raw: string | null): string {
    return "LOOK " + String(slot) + " " + (raw === null || raw === undefined ? "" : raw);
}

export function ParseLookExport(text: string): { slot: number; raw: string }[] {
    const result: { slot: number; raw: string }[] = [];
    for (const rawLine of String(text).split("\n")) {
        let line = rawLine;
        while (line.length > 0 && (line.charAt(line.length - 1) === "\r" || line.charAt(line.length - 1) === " ")) line = line.substring(0, line.length - 1);
        if (line.substring(0, 5) !== "LOOK ") continue;
        const rest = line.substring(5);
        const space = rest.indexOf(" ");
        if (space < 1) continue;
        const slot = Number(rest.substring(0, space));
        const body = rest.substring(space + 1);
        if (!(slot >= 1 && slot <= PRESEL_LOOK_SLOTS) || Math.floor(slot) !== slot || body === "") continue;
        const parsed = ParseLook(body);
        if (parsed.picks.length === 0 && parsed.masters.length === 0) continue;
        result.push({ slot, raw: body });
    }
    return result;
}

/*
 * TAKE: goto the picks, switch off the other sequences of every layout that has at least one pick.
 * layoutSequences: layout -> all sequence numbers living on that layout.
 */
export function BuildTakeCommands(picks: ABEPreselPick[], layoutSequences: { [layout: number]: number[] }, fadeOf?: ABEPickFade): string[] {
    const commands: string[] = [];
    const picked: { [sequence: number]: boolean } = {};
    const layoutsWithPick: { [layout: number]: boolean } = {};
    for (const pick of picks) {
        picked[pick.sequence] = true;
        layoutsWithPick[pick.layout] = true;
    }
    for (const key of Object.keys(layoutsWithPick)) {
        const sequences = layoutSequences[Number(key)];
        if (sequences === undefined) continue;
        for (const sequence of sequences) {
            if (picked[sequence] !== true) commands.push("Off Sequence " + String(sequence));
        }
    }
    for (const line of GotoAll(picks, fadeOf)) commands.push(line);
    return commands;
}

/* CLEAR: forget the picks (the caller also resets the tile appearances) */
export function BuildClearVarCommands(layouts: { layout: number; groups: string[] }[]): string[] {
    const commands: string[] = [];
    for (const entry of layouts) {
        for (const group of entry.groups) commands.push("SetGlobalVar \"" + PreselVarName(entry.layout, group) + "\" \"\"");
    }
    return commands;
}

/* impact look text: "L|G|seq|cue;L|G|seq|cue" (+ optional ";PB|1|0.75" playback masters); group names must not contain | or ; */
export function SerializeLook(picks: ABEPreselPick[], masters: { index: number; value: number }[]): string {
    const parts: string[] = [];
    for (const pick of picks) parts.push(String(pick.layout) + "|" + pick.group + "|" + String(pick.sequence) + "|" + String(pick.cue));
    for (const master of masters) parts.push("PB|" + String(master.index) + "|" + String(Math.round(master.value * 1000) / 1000));
    return parts.join(";");
}

export function ParseLook(raw: string | null): { picks: ABEPreselPick[]; masters: { index: number; value: number }[] } {
    const result: { picks: ABEPreselPick[]; masters: { index: number; value: number }[] } = { picks: [], masters: [] };
    if (raw === null || raw === undefined || raw === "") return result;
    for (const part of String(raw).split(";")) {
        const f = part.split("|");
        if (f[0] === "PB" && f.length === 3) {
            const index = Number(f[1]);
            const value = Number(f[2]);
            if (index >= 1 && value >= 0) result.masters.push({ index, value });
        } else if (f.length === 4) {
            const layout = Number(f[0]);
            const sequence = Number(f[2]);
            const cue = Number(f[3]);
            if (layout >= 1 && sequence >= 1 && cue >= 1) result.picks.push({ layout, group: f[1], sequence, cue });
        }
    }
    return result;
}

/*
 * Playback masters (T27a). [FAKT, probe 47] an executor's fader is read with executor:GetFader({}) (0..100) and set with the command
 * `Fader <executor> At <value>` (page 1 executor numbers, e.g. 201). The change shows up in GetFader only after the current Lua call.
 */
export function BuildMasterCommands(masters: { index: number; value: number }[]): string[] {
    return masters.map((master) => "Fader " + String(master.index) + " At " + String(Math.round(master.value * 100) / 100));
}

/* RECALL of a look = COMBINE or TAKE of its picks (the caller chooses), then (optionally) the saved playback masters */
export function BuildLookRecallCommands(
    raw: string | null, take: boolean, layoutSequences: { [layout: number]: number[] }, applyMasters?: boolean, fadeOf?: ABEPickFade,
): string[] {
    const look = ParseLook(raw);
    const commands = take ? BuildTakeCommands(look.picks, layoutSequences, fadeOf) : BuildCombineCommands(look.picks, fadeOf);
    if (applyMasters === true) for (const command of BuildMasterCommands(look.masters)) commands.push(command);
    return commands;
}

/*
 * CAPTURE (T27b): the real state -> picks. `active` = sequences that have a current cue (cue number as MA3 stores it, x1000: 1000 = cue 1).
 * [HIPOTEZA, probe 47] a sequence that was never run has CurrentCue = nil, a running one has a cue object; "Off" clearing it is [TEST].
 * Per group only one pick is kept (groups are exclusive): the last tile in plan order wins.
 */
export function CapturePicks(
    layouts: { layout: number; tiles: { sequence: number; group: string }[] }[],
    active: { sequence: number; cueNo: number }[],
): ABEPreselPick[] {
    const cueOf: { [sequence: number]: number } = {};
    for (const a of active) {
        const cue = Math.round(a.cueNo / 1000);
        if (cue >= 1) cueOf[a.sequence] = cue;
    }
    const picks: ABEPreselPick[] = [];
    for (const entry of layouts) {
        const byGroup: { [group: string]: ABEPreselPick } = {};
        const order: string[] = [];
        for (const tile of entry.tiles) {
            const cue = cueOf[tile.sequence];
            if (cue === undefined) continue;
            if (byGroup[tile.group] === undefined) order.push(tile.group);
            byGroup[tile.group] = { layout: entry.layout, group: tile.group, sequence: tile.sequence, cue };
        }
        for (const group of order) picks.push(byGroup[group]);
    }
    return picks;
}
