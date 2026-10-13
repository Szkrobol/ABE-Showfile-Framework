import { ABEFixture } from "../Fixtures/Types";
import { GROUP_ROLE_ALL, GetZoneGroupNumber } from "../Groups/Numbers";
import { ReadSelectionAttribute } from "../Core/ProgrammerRead";
import { GetColorDefinitions } from "./Definitions";
import { GetColorZoneRepresentatives } from "./Color";
import { APPEARANCE_COLOR_BASE } from "./Numbers";

/*
 * Color Appearance (stage 2): gives every global Color preset 4.<n> a swatch of its real colour.
 *
 * The RGB of each preset is READ BACK from the programmer: recall `Preset 4.<n>` on a reference fixture and read
 * ColorRGB_R/G/B (MA3 percent 0..100). The reference is the first colour zone that yields a complete RGB (AUTO);
 * pixel fixtures are read on their first instance (`Fixture <n>.1`, `.1.1`, `.2.1`).
 * One Appearance per colour: number APPEARANCE_COLOR_BASE + preset number (101..118, clear of the built-in 1..15).
 */

export interface ABEColorRGB {
    r: number | null;
    g: number | null;
    b: number | null;
}

export interface ABEColorAppearanceResult {
    applied: number;
    unavailable: number;
}

/* Instance paths seen in the raw hierarchy: N.1 (cell), N.1.1 (leaf under a module), N.2.1. */
const INSTANCE_PATHS = ["1", "1.1", "2.1"];

function Quote(value: string): string {
    let result = "";
    for (let i = 0; i < value.length; i++) {
        const char = value.charAt(i);
        if (char === "\"") result += "\\\"";
        else result += char;
    }
    return result;
}

function ReadSelectedRGB(): ABEColorRGB {
    return {
        r: ReadSelectionAttribute("ColorRGB_R").value,
        g: ReadSelectionAttribute("ColorRGB_G").value,
        b: ReadSelectionAttribute("ColorRGB_B").value,
    };
}

function IsComplete(rgb: ABEColorRGB): boolean {
    return rgb.r !== null && rgb.g !== null && rgb.b !== null;
}

/** RGB (MA3 percent) that `Preset 4.<presetNumber>` produces on `fixture`'s zone. */
export function ReadPresetColorRGB(fixture: ABEFixture, presetNumber: number): ABEColorRGB {
    const group = GetZoneGroupNumber(fixture.zone, GROUP_ROLE_ALL);

    Cmd("ClearAll");
    Cmd("Group " + String(group));
    Cmd("At Preset 4." + String(presetNumber));
    let rgb = ReadSelectedRGB();

    for (let i = 0; !IsComplete(rgb) && i < INSTANCE_PATHS.length; i++) {
        Cmd("ClearAll");
        Cmd("Fixture " + String(fixture.number) + "." + INSTANCE_PATHS[i]);
        Cmd("At Preset 4." + String(presetNumber));
        rgb = ReadSelectedRGB();
    }

    Cmd("ClearAll");
    return rgb;
}

function To255(percent: number): number {
    const value = Math.floor(percent / 100 * 255 + 0.5);
    if (value < 0) return 0;
    if (value > 255) return 255;
    return value;
}

function ReadColorForAppearance(zones: ABEFixture[], presetNumber: number): ABEColorRGB | null {
    for (let z = 0; z < zones.length; z++) {
        const rgb = ReadPresetColorRGB(zones[z], presetNumber);
        if (IsComplete(rgb)) return rgb;
    }
    return null;
}

export function ExecuteColorAppearanceBuild(fixtures: ABEFixture[]): ABEColorAppearanceResult {
    const definitions = GetColorDefinitions();
    const zones = GetColorZoneRepresentatives(fixtures);
    let applied = 0;
    let unavailable = 0;

    for (let d = 0; d < definitions.length; d++) {
        const definition = definitions[d];
        if (!definition.enabled) continue;

        const rgb = ReadColorForAppearance(zones, definition.offset);
        if (rgb === null) {
            Echo("[ABE] COLOR APPEARANCE -> " + definition.name + " = unavailable (no zone returned a complete RGB)");
            unavailable++;
            continue;
        }

        const appearance = APPEARANCE_COLOR_BASE + definition.offset;
        const r = To255(Number(rgb.r));
        const g = To255(Number(rgb.g));
        const b = To255(Number(rgb.b));

        Cmd("Store Appearance " + String(appearance) + " /Overwrite");
        Cmd("Label Appearance " + String(appearance) + " \"ABE " + Quote(definition.name) + "\"");
        Cmd("Set Appearance " + String(appearance) + " 'ImageMode' 'Bar'");
        Cmd("Set Appearance " + String(appearance) + " 'ImageR' '" + String(r) + "'");
        Cmd("Set Appearance " + String(appearance) + " 'ImageG' '" + String(g) + "'");
        Cmd("Set Appearance " + String(appearance) + " 'ImageB' '" + String(b) + "'");
        Cmd("Set Appearance " + String(appearance) + " 'ImageAlpha' '255'");
        Cmd("Assign Appearance " + String(appearance) + " At Preset 4." + String(definition.offset));

        Echo("[ABE] COLOR APPEARANCE -> Preset 4." + String(definition.offset) + " " + definition.name +
            " = R:" + String(r) + " G:" + String(g) + " B:" + String(b) + " (Appearance " + String(appearance) + ")");
        applied++;
    }

    Cmd("ClearAll");
    return { applied, unavailable };
}
