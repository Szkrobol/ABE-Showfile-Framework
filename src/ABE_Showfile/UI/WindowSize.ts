export const DEFAULT_WIDTH = 1100;
export const DEFAULT_HEIGHT = 800;
export const MIN_WIDTH = 600;
export const MAX_WIDTH = 1900;
export const MIN_HEIGHT = 400;
export const MAX_HEIGHT = 1000;
export const WIDTH_VAR = "ABE_UI_Width";
export const HEIGHT_VAR = "ABE_UI_Height";

export function ClampNumber(value: number, min: number, max: number): number {
    return value < min ? min : (value > max ? max : value);
}

/* Window size stored in GlobalVars (ABE_UI_Width / ABE_UI_Height), clamped; defaults when unset or not a number. */
export function ReadWindowSize(): { w: number; h: number } {
    let w = DEFAULT_WIDTH;
    let h = DEFAULT_HEIGHT;
    try {
        const sw: any = GetVar(GlobalVars(), WIDTH_VAR);
        const sh: any = GetVar(GlobalVars(), HEIGHT_VAR);
        const nw = Number(sw);
        const nh = Number(sh);
        if (sw !== null && sw !== undefined && sw !== "" && nw === nw) w = nw;
        if (sh !== null && sh !== undefined && sh !== "" && nh === nh) h = nh;
    } catch (err) {}
    return { w: ClampNumber(Math.floor(w), MIN_WIDTH, MAX_WIDTH), h: ClampNumber(Math.floor(h), MIN_HEIGHT, MAX_HEIGHT) };
}
