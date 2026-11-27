import { FADE_DEFAULT_VAR, FadeNoColourVarName, FadeVarName, FormatFadeSeconds } from "../Presets/FadeSettings";

/* Fade settings kept in the global vars (T26); the pure rules live in Presets/FadeSettings.ts. */

export function ReadFadeVar(varName: string): string | null {
    const value = GetVar(GlobalVars(), varName);
    return typeof value === "string" ? value : null;
}

export function WriteLayoutFade(layout: number, seconds: number): void {
    SetVar(GlobalVars(), FadeVarName(layout), FormatFadeSeconds(seconds));
}

export function WriteColourFadeIgnored(zoneId: number, ignored: boolean): void {
    SetVar(GlobalVars(), FadeNoColourVarName(zoneId), ignored ? "1" : "0");
}

export function WriteFadeDefault(seconds: number): void {
    SetVar(GlobalVars(), FADE_DEFAULT_VAR, FormatFadeSeconds(seconds));
}
