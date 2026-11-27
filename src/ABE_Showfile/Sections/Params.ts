import { ABEParamDef, ABESection } from "./Types";

/* Persistent section parameters live in GlobalVars: ABE_Cfg_<section id>_<key> (same mechanism as ABE_ZoneCount). */

const PARAM_PREFIX = "ABE_Cfg_";

function ParamVarName(sectionId: string, key: string): string {
    return PARAM_PREFIX + sectionId + "_" + key;
}

export function GetParamValue(sectionId: string, definition: ABEParamDef): string {
    try {
        const value: any = GetVar(GlobalVars(), ParamVarName(sectionId, definition.key));
        if (value !== null && value !== undefined && String(value) !== "") return String(value);
    } catch (err) {}
    return definition.defaultValue;
}

export function SetParamValue(sectionId: string, key: string, value: string): void {
    const name = ParamVarName(sectionId, key);
    Cmd("SetGlobalVar \"" + name + "\" \"" + value + "\"");
}

export function ResolveParams(section: ABESection): { [key: string]: string } {
    const result: { [key: string]: string } = {};
    for (let i = 0; i < section.params.length; i++) {
        const definition = section.params[i];
        result[definition.key] = GetParamValue(section.id, definition);
    }
    return result;
}

export function IsParamTrue(params: { [key: string]: string }, key: string): boolean {
    const value = params[key];
    return value === "1" || value === "true" || value === "yes";
}
