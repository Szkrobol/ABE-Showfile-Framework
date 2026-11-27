import { test } from "node:test";
import assert from "node:assert/strict";
import {
    BuildClearVarCommands, BuildCombineCommands, BuildLookRecallCommands, BuildTakeCommands, BuildTileLines, FormatPickValue, ParseLook,
    ParsePickValue, PreselVarName, ReadPicks, SerializeLook, BuildMasterCommands, CapturePicks,
} from "../../src/ABE_Showfile/Presets/Preselect";

const Vars = (map: { [k: string]: string }) => (name: string) => (map[name] !== undefined ? map[name] : null);

test("wartosc wyboru", () => {
    assert.deepEqual(ParsePickValue("410:1"), { sequence: 410, cue: 1 });
    assert.equal(ParsePickValue(""), null);
    assert.equal(ParsePickValue("a:b"), null);
    assert.equal(ParsePickValue("0:1"), null);
    assert.equal(ParsePickValue("1:2:3"), null);
    assert.equal(FormatPickValue(7, 2), "7:2");
    assert.equal(PreselVarName(13, "Z01"), "ABE_Presel_13_Z01");
});

test("ReadPicks czyta tylko ustawione grupy", () => {
    const read = Vars({ ABE_Presel_10_Z01: "401:1", ABE_Presel_13_Z02: "xx" });
    const picks = ReadPicks([{ layout: 10, groups: ["Z01", "Z02"] }, { layout: 13, groups: ["Z02"] }], read);
    assert.deepEqual(picks, [{ layout: 10, group: "Z01", sequence: 401, cue: 1 }]);
});

test("linie kafelka: zapis, zgaszenie rodzenstwa, zapalenie siebie", () => {
    const lines = BuildTileLines(10, "Z01", 401, 1, 5001, 900, [{ macro: 5001, offAppearance: 800 }, { macro: 5002, offAppearance: 800 }]);
    assert.deepEqual(lines, [
        "SetGlobalVar \"ABE_Presel_10_Z01\" \"401:1\"",
        "Assign Appearance 800 At Macro 5002",
        "Assign Appearance 900 At Macro 5001",
    ]);
});

test("COMBINE = tylko Goto", () => {
    assert.deepEqual(BuildCombineCommands([{ layout: 10, group: "A", sequence: 401, cue: 1 }]), ["Goto Sequence 401 Cue 1"]);
});

test("TAKE = Off reszty layoutow z wyborem, potem Goto", () => {
    const picks = [{ layout: 10, group: "A", sequence: 401, cue: 1 }, { layout: 13, group: "B", sequence: 502, cue: 3 }];
    const commands = BuildTakeCommands(picks, { 10: [401, 402], 13: [501, 502], 11: [201] });
    assert.deepEqual(commands, ["Off Sequence 402", "Off Sequence 501", "Goto Sequence 401 Cue 1", "Goto Sequence 502 Cue 3"]);
});

test("TAKE bez wyboru nic nie robi", () => {
    assert.deepEqual(BuildTakeCommands([], { 10: [401] }), []);
});

test("CLEAR zeruje zmienne", () => {
    assert.deepEqual(BuildClearVarCommands([{ layout: 10, groups: ["A", "B"] }]), [
        "SetGlobalVar \"ABE_Presel_10_A\" \"\"", "SetGlobalVar \"ABE_Presel_10_B\" \"\"",
    ]);
});

test("impact look: serializacja w obie strony", () => {
    const picks = [{ layout: 10, group: "Z01", sequence: 401, cue: 1 }];
    const text = SerializeLook(picks, [{ index: 1, value: 0.75 }]);
    assert.equal(text, "10|Z01|401|1;PB|1|0.75");
    assert.deepEqual(ParseLook(text), { picks, masters: [{ index: 1, value: 0.75 }] });
    assert.deepEqual(ParseLook(null), { picks: [], masters: [] });
    assert.deepEqual(ParseLook("smieci;a|b").picks, []);
});

test("przywolanie lookow: take i combine", () => {
    const text = "10|Z01|401|1";
    assert.deepEqual(BuildLookRecallCommands(text, false, { 10: [401, 402] }), ["Goto Sequence 401 Cue 1"]);
    assert.deepEqual(BuildLookRecallCommands(text, true, { 10: [401, 402] }), ["Off Sequence 402", "Goto Sequence 401 Cue 1"]);
});

test("mastery PB: komendy Fader i przywolanie z masterami", () => {
    assert.deepEqual(BuildMasterCommands([{ index: 201, value: 48.7534 }, { index: 208, value: 50 }]), ["Fader 201 At 48.75", "Fader 208 At 50"]);
    const text = "10|Z01|401|1;PB|201|75";
    assert.deepEqual(BuildLookRecallCommands(text, false, {}, true), ["Goto Sequence 401 Cue 1", "Fader 201 At 75"]);
    assert.deepEqual(BuildLookRecallCommands(text, false, {}), ["Goto Sequence 401 Cue 1"]);
});

test("CAPTURE: aktywne sekwencje -> wybory, jeden na grupe, cue z x1000", () => {
    const layouts = [{ layout: 10, tiles: [{ sequence: 401, group: "R1" }, { sequence: 402, group: "R1" }, { sequence: 403, group: "R2" }] }];
    const picks = CapturePicks(layouts, [{ sequence: 403, cueNo: 2000 }, { sequence: 401, cueNo: 1000 }, { sequence: 999, cueNo: 1000 }]);
    assert.deepEqual(picks, [
        { layout: 10, group: "R1", sequence: 401, cue: 1 },
        { layout: 10, group: "R2", sequence: 403, cue: 2 },
    ]);
    assert.deepEqual(CapturePicks(layouts, []), []);
});

import {
    FormatLookExport, FormatPreview, ParseLookExport, PickFadeSeconds, ZoneFromSequenceName,
} from "../../src/ABE_Showfile/Presets/Preselect";

test("T29: fade przed Goto (take i combine)", () => {
    const picks = [{ layout: 10, group: "R1", sequence: 401, cue: 2 }, { layout: 13, group: "R2", sequence: 502, cue: 1 }];
    const fadeOf = (pick: { layout: number }) => (pick.layout === 10 ? 1.5 : null);
    assert.deepEqual(BuildCombineCommands(picks, fadeOf), [
        "Set Sequence 401 Cue 2 Property \"CueFade\" \"1.5\"", "Goto Sequence 401 Cue 2", "Goto Sequence 502 Cue 1",
    ]);
    assert.deepEqual(BuildTakeCommands(picks, { 10: [401, 402] }, fadeOf), [
        "Off Sequence 402", "Set Sequence 401 Cue 2 Property \"CueFade\" \"1.5\"", "Goto Sequence 401 Cue 2", "Goto Sequence 502 Cue 1",
    ]);
    assert.deepEqual(BuildCombineCommands(picks), ["Goto Sequence 401 Cue 2", "Goto Sequence 502 Cue 1"]);
});

test("T29: strefa z nazwy sekwencji i fade wg layoutu / wyjatek kola kolorow", () => {
    assert.equal(ZoneFromSequenceName("FX Z04 Move Circle"), 4);
    assert.equal(ZoneFromSequenceName("Z01 COL White"), 1);
    assert.equal(ZoneFromSequenceName("brak"), null);
    assert.equal(ZoneFromSequenceName("Zx1"), null);
    const read = Vars({ ABE_Fade_L10: "2", ABE_FadeNoCol_Z01: "1" });
    const pick = { layout: 10, group: "R1", sequence: 401, cue: 1 };
    assert.equal(PickFadeSeconds(pick, true, 1, read), 0);
    assert.equal(PickFadeSeconds(pick, true, 2, read), 2);
    assert.equal(PickFadeSeconds(pick, false, 1, read), 2);
    assert.equal(PickFadeSeconds({ layout: 13, group: "R1", sequence: 5, cue: 1 }, false, null, read), null);
});

test("T29: podglad i eksport/import looka", () => {
    assert.equal(FormatPreview([]), "brak wyboru");
    assert.equal(FormatPreview([{ layout: 10, group: "R1", sequence: 401, cue: 1 }, { layout: 13, group: "R2", sequence: 502, cue: 3 }]), "L10 R1=401:1, L13 R2=502:3");
    const text = FormatLookExport(3, "10|R1|401|1;PB|201|40") + "\r\n" + FormatLookExport(9, "10|R1|401|1") + "\nLOOK 2 smieci\nbalagan\n";
    assert.deepEqual(ParseLookExport(text), [{ slot: 3, raw: "10|R1|401|1;PB|201|40" }]);
});
