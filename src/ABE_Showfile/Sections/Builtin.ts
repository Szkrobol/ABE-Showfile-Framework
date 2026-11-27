import { ABEDiscoveredPatch } from "../Fixtures/Discovery";
import { BuildGroups } from "../Groups/Manager";
import { GetColorDefinitions, GetPositionDefinitions } from "../Presets/Definitions";
import { BuildReferencePositionCaptureStep } from "../Presets/Position";
import { PositionKeyNeedsPan } from "../Presets/PanFan";
import { PAN_REFERENCE_MISSING_NOTE, ReadZonePanReference } from "../Presets/PanReference";
import { GetGlobalPositionPresetNumber } from "../Presets/Numbers";
import { ExecutePresetCapturePlan } from "../Presets/Builder";
import { BuildAndCreatePositionMacro } from "../Presets/PositionMacro";
import { BuildGlobalDimmerPresetPlan, ExecuteGlobalDimmerPresetBuild } from "../Presets/Manager";
import { BuildColorCapturePlan, ExecuteColorPresetBuild } from "../Presets/Color";
import { ExecuteColorAppearanceBuild } from "../Presets/ColorAppearance";
import { BuildGoboPresetPlan, BuildGoboRotationPresetPlan, ExecuteGoboPresetBuild } from "../Presets/Gobo";
import { BuildBeamCapturePlan } from "../Presets/Beam";
import { BuildFocusCapturePlan } from "../Presets/Focus";
import { ABEPresetCaptureStep } from "../Presets/Types";
import {
    GetPresetNumberFromStoreCommand,
    RegisterBeamPresetPlan,
    RegisterGlobalColorPresets,
    RegisterGlobalDimmerPresets,
    RegisterGoboPresetPlan,
    RegisterGoboRotationPresetPlan,
} from "../Presets/Registration";
import { ABESection, ABESectionContext, ABESectionResult } from "./Types";
import { IsParamTrue } from "./Params";
import { RegisterColorPickerSections } from "./ColorPicker";
import { RegisterEffectSections } from "./Effects";
import { RegisterFxLayoutSections } from "./FxLayouts";
import { RegisterBeamLayoutSections } from "./BeamLayouts";
import { RegisterPreselectSections } from "./Preselect";
import { RegisterMoveFxSections } from "./MoveFxLayouts";
import { RegisterRigFxSections } from "./RigFx";
import { RegisterSection } from "./Registry";
import {
    CheckColorRecall,
    CheckDimmerRecall,
    CheckObjectExists,
    CheckPanFan,
    CheckPlanInPool,
    CheckPoolNumbers,
    GetAllFixtures,
    NewCheck,
} from "./Checks";

/*
 * Built-in sections. Each one is a thin adapter over the existing generators (behaviour unchanged); the Debug modes
 * 2..38 keep working as before. Order of registration = order of Build All (dependencies first).
 */

const POSITION_CALIBRATION = [1, 2, 3, 11];

function Result(executed: number, failed: number, notes: string[]): ABESectionResult {
    return { executed, failed, notes };
}

function FromCheck(check: { passed: number; failed: number; notes: string[] }): ABESectionResult {
    return { executed: check.passed, failed: check.failed, notes: check.notes };
}

function IsCalibration(number: number): boolean {
    for (let i = 0; i < POSITION_CALIBRATION.length; i++) {
        if (POSITION_CALIBRATION[i] === number) return true;
    }
    return false;
}

function ZoneFirstFixtures(discovery: ABEDiscoveredPatch): any[] {
    const result: any[] = [];
    for (let z = 0; z < discovery.zones.length; z++) {
        if (discovery.zones[z].fixtures.length > 0) result.push(discovery.zones[z].fixtures[0]);
    }
    return result;
}

function FocusStepsWithPrefix(discovery: ABEDiscoveredPatch, prefix: string): ABEPresetCaptureStep[] {
    const result: ABEPresetCaptureStep[] = [];
    const firsts = ZoneFirstFixtures(discovery);
    for (let i = 0; i < firsts.length; i++) {
        const all = BuildFocusCapturePlan(firsts[i]);
        for (let s = 0; s < all.length; s++) {
            if (all[s].key.indexOf(prefix) === 0) result.push(all[s]);
        }
    }
    return result;
}

function RunSteps(steps: ABEPresetCaptureStep[]): ABESectionResult {
    Cmd("ClearAll");
    const result = ExecutePresetCapturePlan(steps);
    Cmd("ClearAll");
    return Result(result.executed, result.failed, []);
}

/* ------------------------------------------------------------------ groups */

const groupsSection: ABESection = {
    id: "groups",
    title: "Grupy stref",
    category: "Groups",
    dependsOn: [],
    params: [],
    plan(context: ABESectionContext): string[] {
        return ["Store Group dla ALL/GRID/LINEAR/MASTER/ODD/EVEN i grup pikselowych w " +
            String(context.discovery.zones.length) + " strefach"];
    },
    run(context: ABESectionContext): ABESectionResult {
        const groups = BuildGroups(context.discovery);
        return Result(groups.length, 0, []);
    },
    verify(): ABESectionResult {
        return Result(0, 0, ["brak automatycznej kontroli grup"]);
    },
};

/* ---------------------------------------------------------------- position */

/*
 * With `notes` (run) the Pan range of each zone is read from the operator's references 2.23/2.24 and the fan presets
 * of a zone without them are skipped with a note. Without `notes` (plan preview) nothing is sent to MA3.
 */
function BuildDerivedPositionSteps(discovery: ABEDiscoveredPatch, notes?: string[]): ABEPresetCaptureStep[] {
    const steps: ABEPresetCaptureStep[] = [];
    for (let z = 0; z < discovery.zones.length; z++) {
        const fixtures = discovery.zones[z].fixtures;
        if (fixtures.length === 0) continue;
        const resolve = notes !== undefined;
        const pan = resolve ? ReadZonePanReference(fixtures[0].zone) : null;
        let skipped = 0;
        const definitions = GetPositionDefinitions(fixtures[0]);
        for (let d = 0; d < definitions.length; d++) {
            const definition = definitions[d];
            if (!definition.enabled) continue;
            const presetNumber = GetGlobalPositionPresetNumber(definition.offset);
            if (IsCalibration(presetNumber)) continue;
            if (resolve && pan === null && PositionKeyNeedsPan(definition.key)) { skipped++; continue; }
            steps.push(BuildReferencePositionCaptureStep(fixtures, definition, presetNumber, undefined, pan) as any);
        }
        if (notes !== undefined && skipped > 0) {
            notes.push("UWAGA: " + PAN_REFERENCE_MISSING_NOTE + fixtures[0].zone.key + " — pominięto " + String(skipped) + " presetów (wachlarze, X, 3 FAN)");
        }
    }
    return steps;
}

const positionDerivedSection: ABESection = {
    id: "position_derived",
    title: "Pozycje pochodne (2.x)",
    category: "Position",
    dependsOn: ["groups"],
    params: [],
    plan(context: ABESectionContext): string[] {
        return ["Kroki pozycji pochodnych: " + String(BuildDerivedPositionSteps(context.discovery).length) +
            " (kalibracje 1/2/3/11 pozostają ręczne)"];
    },
    run(context: ABESectionContext): ABESectionResult {
        const notes: string[] = [];
        const calibrationCheck = NewCheck();
        CheckPoolNumbers(calibrationCheck, 2, POSITION_CALIBRATION);
        if (calibrationCheck.failed > 0) {
            notes.push("UWAGA: brak kalibracji pozycji 1/2/3/11 — pochodne zostaną zbudowane z pustych danych");
        }
        const result = RunSteps(BuildDerivedPositionSteps(context.discovery, notes));
        result.notes = notes;
        return result;
    },
    verify(context: ABESectionContext): ABESectionResult {
        const check = NewCheck();
        const numbers: number[] = [];
        for (let n = 1; n <= 22; n++) numbers.push(n);
        CheckPoolNumbers(check, 2, numbers);
        CheckPanFan(check, context.discovery);
        return FromCheck(check);
    },
};

const positionMacroSection: ABESection = {
    id: "position_macro",
    title: "Makro pozycji (#1000)",
    category: "Position",
    dependsOn: ["position_derived"],
    params: [],
    plan(): string[] {
        return ["Store Macro 1000 'ABE BUILD GLOBAL POSITIONS' + makra stref"];
    },
    run(context: ABESectionContext): ABESectionResult {
        const ok = BuildAndCreatePositionMacro(context.discovery);
        return ok ? Result(1, 0, []) : Result(0, 1, ["nie udało się utworzyć makra pozycji"]);
    },
    verify(): ABESectionResult {
        const check = NewCheck();
        CheckObjectExists(check, "Macros", 1000, "Makro ABE BUILD GLOBAL POSITIONS");
        return FromCheck(check);
    },
};

/* ------------------------------------------------------------------ dimmer */

const dimmerSection: ABESection = {
    id: "dimmer",
    title: "Dimmer globalny (1.1–1.11)",
    category: "Dimmer",
    dependsOn: ["groups"],
    params: [],
    plan(context: ABESectionContext): string[] {
        return ["Store Preset 1.1..1.11 (OFF, 10%..90%, FULL); kroków: " +
            String(BuildGlobalDimmerPresetPlan(GetAllFixtures(context.discovery)).length)];
    },
    run(context: ABESectionContext): ABESectionResult {
        Cmd("ClearAll");
        const result = ExecuteGlobalDimmerPresetBuild(GetAllFixtures(context.discovery));
        RegisterGlobalDimmerPresets();
        Cmd("ClearAll");
        return Result(result.executed, result.failed, []);
    },
    verify(context: ABESectionContext): ABESectionResult {
        const check = NewCheck();
        const numbers: number[] = [];
        const names: string[] = ["OFF", "10%", "20%", "30%", "40%", "50%", "60%", "70%", "80%", "90%", "FULL"];
        for (let n = 1; n <= 11; n++) numbers.push(n);
        CheckPoolNumbers(check, 1, numbers, names);
        CheckDimmerRecall(check, context.discovery);
        return FromCheck(check);
    },
};

/* ------------------------------------------------------------------- color */

const colorSection: ABESection = {
    id: "color",
    title: "Color globalny (paleta 4.1–4.N)",
    category: "Color",
    dependsOn: ["groups"],
    params: [
        { key: "overwrite", label: "Przebuduj istniejące kolory z palety (0 = zostaw ręcznie dostrojone)", kind: "bool", defaultValue: "0" },
    ],
    plan(context: ABESectionContext): string[] {
        const overwrite = IsParamTrue(context.params, "overwrite");
        return ["Store Preset 4.1..4." + String(GetColorDefinitions().length) + " z żeli palety; kroków: " +
            String(BuildColorCapturePlan(GetAllFixtures(context.discovery), overwrite).length) +
            (overwrite ? "" : " (istniejące kolory zostają)")];
    },
    run(context: ABESectionContext): ABESectionResult {
        const overwrite = IsParamTrue(context.params, "overwrite");
        Cmd("ClearAll");
        const result = ExecuteColorPresetBuild(GetAllFixtures(context.discovery), overwrite);
        RegisterGlobalColorPresets();
        Cmd("ClearAll");
        return Result(result.executed, result.failed, []);
    },
    verify(context: ABESectionContext): ABESectionResult {
        const check = NewCheck();
        const numbers: number[] = [];
        for (let n = 1; n <= GetColorDefinitions().length; n++) numbers.push(n);
        CheckPoolNumbers(check, 4, numbers);
        CheckColorRecall(check, context.discovery);
        return FromCheck(check);
    },
};

const colorAppearanceSection: ABESection = {
    id: "color_appearance",
    title: "Wygląd presetów Color (Appearance 101–100+N)",
    category: "Color",
    dependsOn: ["color"],
    params: [],
    plan(): string[] {
        const n = GetColorDefinitions().length;
        return ["Odczyt RGB z programmera dla 4.1..4." + String(n) + ", Store/Label/Set/Assign Appearance 101.." + String(100 + n)];
    },
    run(context: ABESectionContext): ABESectionResult {
        const result = ExecuteColorAppearanceBuild(GetAllFixtures(context.discovery));
        const notes: string[] = [];
        if (result.unavailable > 0) notes.push("kolory bez odczytu RGB: " + String(result.unavailable));
        for (let n = 0; n < result.notes.length; n++) notes.push(result.notes[n]);
        return Result(result.applied, result.unavailable, notes);
    },
    verify(): ABESectionResult {
        return Result(0, 0, ["brak automatycznej kontroli wyglądów (patrz APPEARANCE presetu)"]);
    },
};

/* -------------------------------------------------------------------- gobo */

function GoboSteps(discovery: ABEDiscoveredPatch, rotation: boolean): { storeCommand: string }[] {
    const result: { storeCommand: string }[] = [];
    const firsts = ZoneFirstFixtures(discovery);
    for (let i = 0; i < firsts.length; i++) {
        const steps = rotation ? BuildGoboRotationPresetPlan(firsts[i]) : BuildGoboPresetPlan(firsts[i]);
        for (let s = 0; s < steps.length; s++) result.push({ storeCommand: steps[s].storeCommand });
    }
    return result;
}

const goboSection: ABESection = {
    id: "gobo",
    title: "Gobo (3.x)",
    category: "Gobo",
    dependsOn: ["groups"],
    params: [],
    plan(context: ABESectionContext): string[] {
        return ["Presety Gobo z ChannelSetów; kroków: " + String(GoboSteps(context.discovery, false).length)];
    },
    run(context: ABESectionContext): ABESectionResult {
        Cmd("ClearAll");
        let created = 0;
        const firsts = ZoneFirstFixtures(context.discovery);
        for (let i = 0; i < firsts.length; i++) created += ExecuteGoboPresetBuild(firsts[i]);
        RegisterGoboPresetPlan(context.discovery);
        Cmd("ClearAll");
        return Result(created, 0, []);
    },
    verify(context: ABESectionContext): ABESectionResult {
        const check = NewCheck();
        CheckPlanInPool(check, GoboSteps(context.discovery, false), GetPresetNumberFromStoreCommand);
        return FromCheck(check);
    },
};

const goboRotationSection: ABESection = {
    id: "gobo_rotation",
    title: "Gobo — rotacje (placeholdery)",
    category: "Gobo",
    dependsOn: ["gobo"],
    params: [],
    plan(context: ABESectionContext): string[] {
        return ["Puste sloty rotacji (STOP/SLOW/MID/FAST/SYM); kroków: " + String(GoboSteps(context.discovery, true).length)];
    },
    run(context: ABESectionContext): ABESectionResult {
        Cmd("ClearAll");
        let created = 0;
        const firsts = ZoneFirstFixtures(context.discovery);
        for (let i = 0; i < firsts.length; i++) {
            const steps = BuildGoboRotationPresetPlan(firsts[i]);
            for (let s = 0; s < steps.length; s++) {
                Cmd(steps[s].selectionCommand);
                if (steps[s].valueCommand.length > 0) Cmd(steps[s].valueCommand);
                Cmd(steps[s].storeCommand);
                created++;
            }
        }
        RegisterGoboRotationPresetPlan(context.discovery);
        Cmd("ClearAll");
        return Result(created, 0, []);
    },
    verify(context: ABESectionContext): ABESectionResult {
        const check = NewCheck();
        CheckPlanInPool(check, GoboSteps(context.discovery, true), GetPresetNumberFromStoreCommand);
        return FromCheck(check);
    },
};

/* -------------------------------------------------------------------- beam */

function BeamSteps(discovery: ABEDiscoveredPatch): ABEPresetCaptureStep[] {
    const result: ABEPresetCaptureStep[] = [];
    const firsts = ZoneFirstFixtures(discovery);
    for (let i = 0; i < firsts.length; i++) {
        const steps = BuildBeamCapturePlan(firsts[i]);
        for (let s = 0; s < steps.length; s++) result.push(steps[s]);
    }
    return result;
}

const beamSection: ABESection = {
    id: "beam",
    title: "Beam (5.x): Frost, Prism, placeholdery",
    category: "Beam",
    dependsOn: ["groups"],
    params: [],
    plan(context: ABESectionContext): string[] {
        return ["Presety Beam; operacji zapisu: " + String(BeamSteps(context.discovery).length)];
    },
    run(context: ABESectionContext): ABESectionResult {
        const result = RunSteps(BeamSteps(context.discovery));
        RegisterBeamPresetPlan(context.discovery);
        return result;
    },
    verify(context: ABESectionContext): ABESectionResult {
        const check = NewCheck();
        CheckPlanInPool(check, BeamSteps(context.discovery), GetPresetNumberFromStoreCommand);
        return FromCheck(check);
    },
};

/* ------------------------------------------------------------- focus / zoom */

const zoomSection: ABESection = {
    id: "zoom",
    title: "Zoom (6.x)",
    category: "Focus",
    dependsOn: ["groups"],
    params: [],
    plan(context: ABESectionContext): string[] {
        return ["Presety Zoom Narrow/Mid/Wide; kroków: " + String(FocusStepsWithPrefix(context.discovery, "ZOOM_").length)];
    },
    run(context: ABESectionContext): ABESectionResult {
        return RunSteps(FocusStepsWithPrefix(context.discovery, "ZOOM_"));
    },
    verify(context: ABESectionContext): ABESectionResult {
        const check = NewCheck();
        CheckPlanInPool(check, FocusStepsWithPrefix(context.discovery, "ZOOM_"), GetPresetNumberFromStoreCommand);
        return FromCheck(check);
    },
};

const focusSection: ABESection = {
    id: "focus_placeholders",
    title: "Focus — placeholdery (6.x)",
    category: "Focus",
    dependsOn: ["zoom"],
    params: [{ key: "enabled", label: "Twórz placeholdery Focus", kind: "bool", defaultValue: "1" }],
    plan(context: ABESectionContext): string[] {
        return ["Puste presety Focus; kroków: " + String(FocusStepsWithPrefix(context.discovery, "FOCUS_").length)];
    },
    run(context: ABESectionContext): ABESectionResult {
        if (!IsParamTrue(context.params, "enabled")) return Result(0, 0, ["wyłączone parametrem"]);
        return RunSteps(FocusStepsWithPrefix(context.discovery, "FOCUS_"));
    },
    verify(context: ABESectionContext): ABESectionResult {
        const check = NewCheck();
        CheckPlanInPool(check, FocusStepsWithPrefix(context.discovery, "FOCUS_"), GetPresetNumberFromStoreCommand);
        return FromCheck(check);
    },
};

/* Order matters: dependencies first. Strobe is intentionally not registered (T03/T04). */
export function RegisterBuiltinSections(): void {
    RegisterSection(groupsSection);
    RegisterSection(positionDerivedSection);
    RegisterSection(positionMacroSection);
    RegisterSection(dimmerSection);
    RegisterSection(colorSection);
    RegisterSection(colorAppearanceSection);
    RegisterSection(goboSection);
    RegisterSection(goboRotationSection);
    RegisterSection(beamSection);
    RegisterSection(zoomSection);
    RegisterSection(focusSection);
    RegisterColorPickerSections();
    RegisterEffectSections();
    RegisterFxLayoutSections();
    RegisterBeamLayoutSections();
    RegisterPreselectSections();
    RegisterMoveFxSections();
    RegisterRigFxSections();
}
