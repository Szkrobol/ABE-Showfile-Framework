import { test } from "node:test";
import assert from "node:assert/strict";
import {
    BuildCueFadeCommands, NextFadeStep, FadeNoColourVarName, FadeVarName, GetLayoutFade, IsColourFadeIgnored, LooksLikeColourWheel,
    ParseFadeSeconds, ResolveCueFade, SuggestWheelZones,
} from "../../src/ABE_Showfile/Presets/FadeSettings";

const Vars = (map: { [k: string]: string }) => (name: string) => (map[name] !== undefined ? map[name] : null);

test("nazwy zmiennych", () => {
    assert.equal(FadeVarName(13), "ABE_Fade_L13");
    assert.equal(FadeNoColourVarName(3), "ABE_FadeNoCol_Z03");
    assert.equal(FadeNoColourVarName(12), "ABE_FadeNoCol_Z12");
});

test("ParseFadeSeconds: domyslnie 0, przecinek, zakres", () => {
    assert.equal(ParseFadeSeconds(null), 0);
    assert.equal(ParseFadeSeconds(""), 0);
    assert.equal(ParseFadeSeconds("abc"), 0);
    assert.equal(ParseFadeSeconds("-2"), 0);
    assert.equal(ParseFadeSeconds("1,5"), 1.5);
    assert.equal(ParseFadeSeconds("2.04"), 2);
    assert.equal(ParseFadeSeconds("99999"), 600);
});

test("ResolveCueFade: layout, fallback, wyjatek koloru", () => {
    const read = Vars({ ABE_Fade_L10: "2", ABE_Fade_L13: "1.5", ABE_FadeNoCol_Z02: "1" });
    assert.equal(GetLayoutFade(13, read), 1.5);
    assert.equal(ResolveCueFade(13, 2, false, read), 1.5);
    assert.equal(ResolveCueFade(10, 1, true, read), 2);
    assert.equal(ResolveCueFade(10, 2, true, read), 0);
    assert.equal(ResolveCueFade(13, 2, false, read), 1.5, "wyjatek dotyczy tylko sekwencji koloru");
    assert.equal(IsColourFadeIgnored(2, read), true);
    assert.equal(IsColourFadeIgnored(1, read), false);
    assert.equal(ResolveCueFade(11, 1, false, read), null);
    assert.equal(ResolveCueFade(12, 1, true, Vars({}), 1), 1);
    assert.equal(ResolveCueFade(10, 1, true, Vars({}), 1), 1);
});

test("BuildCueFadeCommands", () => {
    assert.deepEqual(BuildCueFadeCommands(5, 2, 1.5), [
        'Set Sequence 5 Cue 1 Property "CueFade" "1.5"',
        'Set Sequence 5 Cue 2 Property "CueFade" "1.5"',
    ]);
    assert.deepEqual(BuildCueFadeCommands(5, 2, null), []);
    assert.deepEqual(BuildCueFadeCommands(5, 1, 0), ['Set Sequence 5 Cue 1 Property "CueFade" "0"']);
});

test("podpowiedz kola barw", () => {
    assert.equal(LooksLikeColourWheel(["Dimmer", "Color1", "Color2"]), true);
    assert.equal(LooksLikeColourWheel(["ColorRGB_R", "ColorRGB_G", "Color1"]), false);
    assert.equal(LooksLikeColourWheel(["Dimmer", "Pan"]), false);
    assert.deepEqual(SuggestWheelZones([
        { zoneId: 3, attributeNames: ["Color1"] }, { zoneId: 1, attributeNames: ["ColorRGB_R"] }, { zoneId: 3, attributeNames: ["Color1"] },
    ]), [3]);
});

test("domyslna globalna, nadpisanie per layout, kroki przyciskow", () => {
    const read = Vars({ ABE_Fade_Default: "1", ABE_Fade_L13: "2", ABE_Fade_L11: "0" });
    assert.equal(GetLayoutFade(10, read), 1);
    assert.equal(GetLayoutFade(13, read), 2);
    assert.equal(GetLayoutFade(11, read), 0);
    assert.equal(ResolveCueFade(11, 1, false, read), 0);
    assert.equal(ResolveCueFade(10, 1, false, read, 5), 1);
    assert.equal(ResolveCueFade(10, 1, false, Vars({}), 5), 5);
    assert.equal(NextFadeStep(0), 0.5);
    assert.equal(NextFadeStep(2), 0);
    assert.equal(NextFadeStep(1.5), 2);
    assert.equal(NextFadeStep(7), 0);
});
