import { test } from "node:test";
import assert from "node:assert/strict";
import { BuildPreselIconAssignCommands, GetPreselIconKeyForMacro } from "../../src/ABE_Showfile/Presets/PreselectIcons";

test("makra sterujace dostaja klucz ikony", () => {
    assert.equal(GetPreselIconKeyForMacro(6901), "TAKE");
    assert.equal(GetPreselIconKeyForMacro(6903), "CLEAR");
    assert.equal(GetPreselIconKeyForMacro(6913), "SAVE");
    assert.equal(GetPreselIconKeyForMacro(6935), "COMBINE");
    assert.equal(GetPreselIconKeyForMacro(6950), null);
    assert.equal(GetPreselIconKeyForMacro(5001), null);
});

test("przypisanie ikon tylko dla dostepnych obrazow", () => {
    assert.deepEqual(BuildPreselIconAssignCommands({}), []);
    const commands = BuildPreselIconAssignCommands({ TAKE: true });
    assert.deepEqual(commands, ["Assign Appearance 561 At Macro 6901"]);
});
