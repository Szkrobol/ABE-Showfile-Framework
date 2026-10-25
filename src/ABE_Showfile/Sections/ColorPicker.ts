import { ABEDiscoveredPatch } from "../Fixtures/Discovery";
import {
    BuildColorPickerMacros,
    BuildColorSequencePlans,
    ExecuteColorPickerBuild,
    GetColorPickerPresetName,
    GetColorPickerPresetNumber,
    GetColorPickerZones,
} from "../Presets/ColorPicker";
import { BuildColorEffectRecipePlan, ExecuteColorEffectBuild } from "../Presets/ColorEffects";
import { BuildColorLayoutPlan, ExecuteColorLayoutBuild, ExecuteColorLayoutRepair } from "../Presets/ColorLayout";
import { COLOR_PICKER_LAYOUT_NAME, COLOR_PICKER_LAYOUT_NUMBER } from "../Presets/Numbers";
import { IsParamTrue, SetParamValue } from "./Params";
import { GetEffectGroups } from "../Presets/EffectRecipes";
import { ABESection, ABESectionContext, ABESectionResult } from "./Types";
import { RegisterSection } from "./Registry";
import { CheckColorLayout, CheckColorPicker, CheckEffectRecipePlan, GetAllFixtures, NewCheck } from "./Checks";

/*
 * Color picker: per zone a "selected" and an "FX" Color preset, a sequence per zone and colour that lights the colour and copies
 * it into the zone's preset, macros for all zones and for the global FX colour. Mechanism and numbering:
 * Presets/ColorPicker.ts and Presets/Numbers.ts (COLOR_PICKER_*).
 */

function PlanLines(discovery: ABEDiscoveredPatch): string[] {
    const fixtures = GetAllFixtures(discovery);
    const zones = GetColorPickerZones(fixtures);
    const sequences = BuildColorSequencePlans(fixtures);
    const lines: string[] = ["Strefy z presetami pickera: " + String(zones.length) + ", sekwencje koloru: " + String(sequences.length) +
        ", makra (wszystkie strefy + globalny FX): " + String(BuildColorPickerMacros(zones).length)];
    for (let z = 0; z < zones.length; z++) {
        lines.push(zones[z].key + " -> Preset 4." + String(GetColorPickerPresetNumber(zones[z], "COLOR")) + " '" +
            GetColorPickerPresetName(zones[z], "COLOR") + "', Preset 4." + String(GetColorPickerPresetNumber(zones[z], "FX")) + " '" +
            GetColorPickerPresetName(zones[z], "FX") + "'");
    }
    for (let s = 0; s < sequences.length; s++) {
        lines.push("Sequence " + String(sequences[s].sequence) + " '" + sequences[s].name + "' <- Group " + sequences[s].groups.join(" + ") +
            ", Preset 4." + String(sequences[s].colour));
    }
    return lines;
}

const colorPickerSection: ABESection = {
    id: "color_picker",
    title: "Color picker: presety Color per strefa, sekwencje koloru i makra",
    category: "Color",
    dependsOn: ["groups", "color", "color_appearance"],
    params: [],
    plan(context: ABESectionContext): string[] {
        return PlanLines(context.discovery);
    },
    run(context: ABESectionContext): ABESectionResult {
        const result = ExecuteColorPickerBuild(GetAllFixtures(context.discovery));
        return { executed: result.executed, failed: result.failed, notes: result.notes };
    },
    verify(context: ABESectionContext): ABESectionResult {
        const check = NewCheck();
        CheckColorPicker(check, context.discovery);
        return { executed: check.passed, failed: check.failed, notes: check.notes };
    },
};

function FxPlanLines(discovery: ABEDiscoveredPatch): string[] {
    const effects = BuildColorEffectRecipePlan(GetAllFixtures(discovery));
    const lines: string[] = ["Efekty koloru: " + String(effects.length)];
    for (let i = 0; i < effects.length; i++) {
        const item = effects[i];
        lines.push("Sequence " + String(item.sequence) + " '" + item.name + "' <- Group " + GetEffectGroups(item).join(" + ") +
            ", Shape " + String(item.shape.shape) + " " + item.shape.name +
            ", kroki 4." + String(item.shape.steps[0].number) + " -> 4." + String(item.shape.steps[1].number));
    }
    return lines;
}

const fxColorSection: ABESection = {
    id: "fx_color",
    title: "Efekty koloru per strefa (phaser recipes, relatywne)",
    category: "Effects",
    dependsOn: ["groups", "color_picker"],
    params: [],
    plan(context: ABESectionContext): string[] {
        return FxPlanLines(context.discovery);
    },
    run(context: ABESectionContext): ABESectionResult {
        const result = ExecuteColorEffectBuild(GetAllFixtures(context.discovery));
        return { executed: result.executed, failed: result.failed, notes: result.notes };
    },
    verify(context: ABESectionContext): ABESectionResult {
        const check = NewCheck();
        CheckEffectRecipePlan(check, BuildColorEffectRecipePlan(GetAllFixtures(context.discovery)));
        return { executed: check.passed, failed: check.failed, notes: check.notes };
    },
};

const colorLayoutSection: ABESection = {
    id: "color_layout",
    title: "Layout koloru (przyciski sekwencji i makr)",
    category: "Color",
    dependsOn: ["color_picker"],
    params: [
        { key: "rebuild", label: "Zbuduj layout od nowa (nadpisuje ręczne zmiany)", kind: "bool", defaultValue: "0" },
        { key: "repair", label: "Dołóż brakujące przyciski makr (reszta layoutu bez zmian)", kind: "bool", defaultValue: "0" },
    ],
    plan(context: ABESectionContext): string[] {
        const plan = BuildColorLayoutPlan(GetColorPickerZones(GetAllFixtures(context.discovery)));
        return ["Layout " + String(COLOR_PICKER_LAYOUT_NUMBER) + " '" + COLOR_PICKER_LAYOUT_NAME + "': " + String(plan.length) +
            " elementów (etykiety, makra, sekwencje); budowany tylko w pustym layoucie lub z parametrem 'rebuild'"];
    },
    run(context: ABESectionContext): ABESectionResult {
        /* Repair only appends missing macro buttons; it is a one-off like rebuild and wins over it. */
        if (IsParamTrue(context.params, "repair")) {
            const repaired = ExecuteColorLayoutRepair(GetAllFixtures(context.discovery));
            if (repaired.failed === 0) SetParamValue("color_layout", "repair", "0");
            return { executed: repaired.executed, failed: repaired.failed, notes: repaired.notes };
        }

        const rebuild = IsParamTrue(context.params, "rebuild");
        const result = ExecuteColorLayoutBuild(GetAllFixtures(context.discovery), rebuild);
        /* A requested rebuild is a one-off: switch the parameter back so the next Build All keeps the operator's layout. */
        if (rebuild && result.failed === 0) SetParamValue("color_layout", "rebuild", "0");
        return { executed: result.executed, failed: result.failed, notes: result.notes };
    },
    verify(context: ABESectionContext): ABESectionResult {
        const check = NewCheck();
        CheckColorLayout(check, context.discovery);
        return { executed: check.passed, failed: check.failed, notes: check.notes };
    },
};

/* Called in RegisterBuiltinSections after color and color_appearance. */
export function RegisterColorPickerSections(): void {
    RegisterSection(colorPickerSection);
    RegisterSection(colorLayoutSection);
    RegisterSection(fxColorSection);
}
