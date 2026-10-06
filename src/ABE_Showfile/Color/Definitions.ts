import { ABEColorDefinition } from "./Types";

function Definition(
    key: string,
    name: string,
    swatch: string,
    gel: string,
    offset: number,
): ABEColorDefinition {
    return {
        key,
        name,
        swatch,
        gel,
        offset,
        enabled: true,
    };
}

/**
 * Base ABE color palette.
 *
 * Important: these are MA3 swatch-book definitions, not RGB definitions.
 * grandMA3 resolves the actual fixture values when At Gel is executed.
 */
export function GetColorDefinitions(): ABEColorDefinition[] {
    return [
        Definition("WHITE", "White", "MA", "White", 200),
        Definition("SCARLET", "Scarlet", "Lee", "Scarlet", 201),
        Definition("RED", "Red", "MA", "Red", 202),
        Definition("SURPRISE_PEACH", "Surprise Peach", "Lee", "Surprise Peach", 203),
        Definition("ORANGE", "Orange", "MA", "Orange", 204),
        Definition("LIGHT_AMBER", "Light Amber", "Lee", "Light Amber", 205),
        Definition("YELLOW", "Yellow", "MA", "Yellow", 206),
        Definition("LIME_GREEN", "Lime Green", "Lee", "Lime Green", 207),
        Definition("GREEN", "Green", "MA", "Green", 208),
        Definition("SOFT_GREEN", "Soft Green", "Lee", "Soft Green", 209),
        Definition("SUMMER_BLUE", "Summer Blue", "Lee", "Summer Blue", 210),
        Definition("BLUE", "Blue", "MA", "Blue", 211),
        Definition("PALE_VIOLET", "Pale Violet", "Lee", "Pale Violet", 212),
        Definition("VIOLET", "Violet", "MA", "Violet", 213),
        Definition("ROSE_PINK", "Rose Pink", "Lee", "Rose Pink", 214),
        Definition("PINK", "Pink", "MA", "Pink", 215),
        Definition("ZIRCON_WARM_AMBER_2", "Zircon Warm Amber 2", "Lee", "Zircon Warm Amber 2", 216),
        Definition("ZIRCON_COOL_BLUE_6", "Zircon Cool Blue 6", "Lee", "Zircon Cool Blue 6", 217),
    ];
}
