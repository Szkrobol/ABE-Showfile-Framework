import { ABEFamily, FamilyVarName } from "../Presets/LayoutFamilies";

/* Zone x layout matrix settings kept in the global vars ("0" = off; anything else or unset = on). */

export function ReadFamilyVar(varName: string): string | null {
    const value = GetVar(GlobalVars(), varName);
    return typeof value === "string" ? value : null;
}

export function WriteFamilyEnabled(zoneId: number, family: ABEFamily, enabled: boolean): void {
    SetVar(GlobalVars(), FamilyVarName(zoneId, family), enabled ? "1" : "0");
}
