import { DiscoverPatch, DebugSubfixtures } from "./Fixtures/Discovery";
import { SetupConfigCallbacks } from "./Core/ConfigUI";
import { SetupGroupConfigCallbacks, ShowGroupConfigUI } from "./Groups/ConfigUI";
import { BuildGroups } from "./Groups/Manager";
import { DebugGoboChannelSetPlan } from "./Presets/Gobo";
import { DebugRegistry } from "./Core/Registry";
import { TestGlobalDimmerPlan, TestGlobalDimmerBuildExecute, TestGlobalDimmerRecall, TestProgrammerReadProbe } from "./Debug/DimmerTests";
import { TestColorPlan, TestColorBuildExecute, TestColorAppearanceBuildExecute, TestColorRecall } from "./Debug/ColorTests";
import { ProbeLayoutElements } from "./Debug/LayoutProbe";
import { ProbeUiStyles } from "./Debug/UiProbe";
import { ProbePreselect } from "./Debug/PreselectProbe";
import { ProbeExecutors } from "./Debug/ExecutorProbe";
import { PRESEL_ACTION_VAR, PRESEL_ARG_VAR, RunPreselectAction } from "./Presets/PreselectExec";
import { RegisterBuiltinSections } from "./Sections/Builtin";
import { SetupShellCallbacks, ShowShell } from "./UI/Shell";
import { FindEditSequence, IsEditRequest, SetupFxEditorCallbacks, ShowFxEditor } from "./UI/FxEditor";
import { BuildAllCommand, VerifyAllCommand, ListSectionsCommand, RunSectionCommand } from "./Sections/Commands";
import { TestPrismWheelMapping, TestBeamPresetBuild, TestFocusPresetBuild, TestGoboPresetBuild, TestStrobePlan, TestStrobeCommand } from "./Debug/PresetPlanTests";
import { TestFocusPresetBuildExecute, TestZoomPresetBuildExecute, TestFocusPlaceholderBuildExecute, TestBeamPresetBuildExecute, TestGoboPresetBuildExecute, TestGoboRotationPlaceholderBuild } from "./Debug/PresetBuildExecute";
import { TestGlobalPositionBuildPlan, TestDerivedGlobalPositionBuildExecute, TestPositionMacroBuild } from "./Debug/PositionTests";
import { TestViperCapabilityHierarchyDebug, TestSemanticCapabilityDebug, TestSemanticRolesDebug, TestCapabilityHierarchyDebug, TestFixtureSubfixtureHierarchyDebug, TestAdvancedChannelHierarchyDebug, TestFullChannelHierarchyDebug } from "./Debug/CapabilityDebug";
import { TestNativeStrobeDiscoveryDebug, TestStrobeHierarchyDebug, TestShutterDiscoveryDebug, TestShutterHierarchyDebug } from "./Debug/ShutterStrobeDebug";

/*
 * Load-time arguments of the plugin chunk (documented MA3 pattern):
 *   (pluginName, componentName, signalTable, componentHandle)
 * They are the ONLY reliable source of the component handle: Main() is called with different arguments on every
 * start (and without the handle when started from the command line), and a Button delivers `Clicked` only to
 * `PluginComponent`. `$vararg` is the module's `...`; the bundle passes the chunk's `...` into it.
 */
const loadArguments: any[] = [...$vararg];

function Main(...context: any[]): void {
    Echo(": =======================================");
    Echo(": ABE SHOWFILE");
    Echo(": =======================================");
    const loadSignalTable: any = loadArguments.length >= 3 ? loadArguments[2] : null;
    const loadComponent: any = loadArguments.length >= 4 ? loadArguments[3] : null;
    const signalTable: any = loadSignalTable !== null && loadSignalTable !== undefined
        ? loadSignalTable
        : (context.length >= 3 ? context[2] : {});
    const pluginComponent: any = loadComponent !== null && loadComponent !== undefined
        ? loadComponent
        : (context.length >= 4 ? context[3] : null);
    Echo("[ABE] CONTEXT load-args=" + String(loadArguments.length) + " main-args=" + String(context.length) +
        " loadComponent=" + (loadComponent === null || loadComponent === undefined ? "nil" : "present") +
        " mainComponent=" + (context.length >= 4 && context[3] !== null && context[3] !== undefined ? "present" : "nil"));
    SetupConfigCallbacks(signalTable, pluginComponent);
    SetupGroupConfigCallbacks(signalTable, pluginComponent);
    SetupShellCallbacks(signalTable, pluginComponent);
    SetupFxEditorCallbacks(signalTable, pluginComponent);
    for (let i = 0; i < context.length; i++) {
        const kind = typeof context[i];
        Echo("[ABE] CONTEXT arg" + String(i + 1) + " " + kind + (kind === "string" ? " = " + String(context[i]) : ""));
    }
    if (IsEditRequest(context)) {
        const editSequence = FindEditSequence(context);
        Echo("[ABE] FX EDIT request sequence=" + String(editSequence));
        if (editSequence !== null) ShowFxEditor(editSequence, context);
        return;
    }
    /* PRESELECT control macros (T26b) set ABE_Preselect and call the plugin; the action runs here and the var is cleared at once. */
    const preselAction: string | undefined = GetVar(GlobalVars(), PRESEL_ACTION_VAR);
    if (typeof preselAction === "string" && preselAction !== "") {
        SetVar(GlobalVars(), PRESEL_ACTION_VAR, "");
        Echo("[ABE] PRESELECT " + RunPreselectAction(preselAction, Number(GetVar(GlobalVars(), PRESEL_ARG_VAR))));
        return;
    }
    const dbg: string | undefined = GetVar(GlobalVars(), "ABE_Debug");
    Echo("[ABE] ABE_Debug=" + String(dbg));
    /* Debug modes are 1..38 and 40..46; anything else (unset, "0", unknown) opens the GUI, as before. */
    const mode = Number(dbg);
    const isGui = !(mode === mode && Math.floor(mode) === mode && ((mode >= 1 && mode <= 38) || (mode >= 40 && mode <= 47)));
    if (isGui) {
        /* GUI: do not wait for the patch discovery before opening the window; it is read on the first action that needs it. */
        RegisterBuiltinSections();
        let cached: ReturnType<typeof DiscoverPatch> | undefined = undefined;
        const discover = () => {
            if (cached === undefined) cached = DiscoverPatch();
            return cached;
        };
        ShowShell(() => { cached = undefined; return discover(); }, () => {
            const patch = discover();
            if (patch === null) return;
            ShowGroupConfigUI(patch, (_config, _zoneId) => {
                BuildGroups(patch);
            });
        });
        return;
    }
    if (dbg === "44") { ProbeLayoutElements(); return; }
    if (dbg === "45") { ProbeUiStyles(); return; }
    if (dbg === "46") { ProbePreselect(); return; }
    if (dbg === "47") { ProbeExecutors(); return; }
    const discovery = DiscoverPatch();
    if (discovery === null) return;
    if (dbg === "1") { Echo("[ABE] DEBUG subfixture probe ON"); DebugSubfixtures(); return; }
    if (dbg === "2") { TestGlobalDimmerPlan(discovery); return; }
    if (dbg === "3") { TestGlobalPositionBuildPlan(discovery); return; }
    if (dbg === "4") { TestDerivedGlobalPositionBuildExecute(discovery); return; }
    if (dbg === "5") { TestPositionMacroBuild(discovery); return; }
    if (dbg === "6") { TestPositionMacroBuild(discovery); return; }
    if (dbg === "7") { TestGoboPresetBuild(discovery); return; }
    if (dbg === "8") { DebugGoboChannelSetPlan(); return; }
    if (dbg === "9") { TestGoboPresetBuildExecute(discovery); return; }
    if (dbg === "10") { TestGoboRotationPlaceholderBuild(discovery); return; }
    if (dbg === "11") { DebugRegistry(); return; }
    if (dbg === "12") { TestBeamPresetBuild(discovery); return; }
    if (dbg === "13") { TestBeamPresetBuildExecute(discovery); return; }
    if (dbg === "14") { TestPrismWheelMapping(discovery); return; }
    if (dbg === "15") { TestFocusPresetBuild(discovery); return; }
    if (dbg === "16") { TestPrismWheelMapping(discovery); return; }
    if (dbg === "17") { TestZoomPresetBuildExecute(discovery); return; }
    if (dbg === "18") { TestFocusPlaceholderBuildExecute(discovery); return; }
    if (dbg === "19") { TestShutterDiscoveryDebug(discovery); return; }
    if (dbg === "20") { TestShutterHierarchyDebug(discovery); return; }
    if (dbg === "24") { TestStrobeHierarchyDebug(discovery); return; }
    if (dbg === "25") { TestFullChannelHierarchyDebug(discovery); return; }
    if (dbg === "26") { TestAdvancedChannelHierarchyDebug(discovery); return; }
    if (dbg === "27") { TestFixtureSubfixtureHierarchyDebug(discovery); return; }
    if (dbg === "28") { TestCapabilityHierarchyDebug(discovery); return; }
    if (dbg === "29") { TestSemanticCapabilityDebug(discovery); return; }
    if (dbg === "30") { TestSemanticRolesDebug(discovery); return; }
    if (dbg === "31") { TestViperCapabilityHierarchyDebug(discovery); return; }
    if (dbg === "21") { TestNativeStrobeDiscoveryDebug(discovery); return; }
    if (dbg === "22") { TestStrobePlan(discovery); return; }
    if (dbg === "23") { TestStrobeCommand(discovery); return; }
    if (dbg === "32") { TestColorPlan(discovery); return; }
    if (dbg === "33") { TestColorBuildExecute(discovery); return; }
    if (dbg === "34") { TestColorAppearanceBuildExecute(discovery); return; }
    if (dbg === "35") { TestGlobalDimmerBuildExecute(discovery); return; }
    if (dbg === "36") { TestGlobalDimmerRecall(discovery); return; }
    if (dbg === "37") { TestProgrammerReadProbe(discovery); return; }
    if (dbg === "38") { TestColorRecall(discovery); return; }
    if (dbg === "40" || dbg === "41" || dbg === "42" || dbg === "43") {
        RegisterBuiltinSections();
        if (dbg === "40") BuildAllCommand(discovery);
        else if (dbg === "41") VerifyAllCommand(discovery);
        else if (dbg === "42") ListSectionsCommand();
        else RunSectionCommand(discovery);
        return;
    }
}
export = [Main];
