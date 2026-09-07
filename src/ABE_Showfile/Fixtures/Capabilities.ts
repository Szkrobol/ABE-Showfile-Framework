import {
    ABECapabilities,
    CreateEmptyCapabilities,
} from "./Types";


/*
 * Capability detection.
 *
 * We inspect the UI channels of a (sub)fixture and map attribute names
 * onto the ABE capability model. This is deliberately defensive: any
 * runtime difference is caught and simply leaves the capability off.
 *
 * Attribute name hints correspond to grandMA3's standard attributes:
 * Dimmer, Pan, Tilt, Color / ColorRGB_*, Zoom, Focus, Gobo1/2, Prism,
 * Frost, Shutter/Strobe.
 */


function ContainsAttribute(
    source: string,
    tokens: string[],
): boolean {
    const lower: string = source.toLowerCase();

    for (
        let i = 0;
        i < tokens.length;
        i++
    ) {
        if (
            lower.indexOf(
                tokens[i],
            ) >= 0
        ) {
            return true;
        }
    }

    return false;
}


/*
 * Map one attribute name onto the capability model.
 */
export function ApplyAttributeName(
    caps: ABECapabilities,
    name: string,
): void {
    if (
        ContainsAttribute(
            name,
            ["dimmer"],
        )
    ) {
        caps.dimmer = true;
        return;
    }

    if (
        ContainsAttribute(
            name,
            ["pan"],
        )
    ) {
        caps.pan = true;
        return;
    }

    if (
        ContainsAttribute(
            name,
            ["tilt"],
        )
    ) {
        caps.tilt = true;
        return;
    }

    if (
        ContainsAttribute(
            name,
            ["colorrgb", "cto", "color"],
        )
    ) {
        caps.color = true;
        return;
    }

    if (
        ContainsAttribute(
            name,
            ["zoom"],
        )
    ) {
        caps.zoom = true;
        return;
    }

    if (
        ContainsAttribute(
            name,
            ["focus"],
        )
    ) {
        caps.focus = true;
        return;
    }

    if (
        ContainsAttribute(
            name,
            ["gobo1"],
        )
    ) {
        caps.gobo1 = true;
        return;
    }

    if (
        ContainsAttribute(
            name,
            ["gobo2"],
        )
    ) {
        caps.gobo2 = true;
        return;
    }

    if (
        ContainsAttribute(
            name,
            ["prism"],
        )
    ) {
        caps.prism = true;
        return;
    }

    if (
        ContainsAttribute(
            name,
            ["frost"],
        )
    ) {
        caps.frost = true;
        return;
    }

    if (
        ContainsAttribute(
            name,
            ["shutter", "strobe", "stro"],
        )
    ) {
        caps.strobe = true;
        return;
    }
}


/*
 * Resolve the attribute name reported by a UI channel handle.
 * Prefers SUBATTRIBUTE, falls back to GetAttributeByUIChannel.
 */
function GetUIChannelAttributeName(
    channel: any,
): string | null {
    if (
        channel == null
    ) {
        return null;
    }

    try {
        const subAttr: unknown =
            channel.SUBATTRIBUTE;

        if (
            typeof subAttr === "string" &&
            subAttr.trim().length > 0
        ) {
            return subAttr.trim();
        }
    }
    catch (err) {
        // ignore
    }

    try {
        const index: unknown =
            channel.INDEX;

        if (
            typeof index === "number"
        ) {
            const attribute: any =
                GetAttributeByUIChannel(
                    index - 1,
                );

            const attributeName: unknown =
                attribute && attribute.name;

            if (
                typeof attributeName === "string" &&
                attributeName.trim().length > 0
            ) {
                return attributeName.trim();
            }
        }
    }
    catch (err) {
        // ignore
    }

    return null;
}


/*
 * Copy all attribute names of a (sub)fixture into capabilities.
 * Returns how many attributes were recognised.
 */
function DetectFromChannels(
    channels: any[],
    caps: ABECapabilities,
): number {
    let checked: number = 0;

    for (
        let i = 0;
        i < channels.length;
        i++
    ) {
        const channel: any =
            channels[i];

        const name: string | null =
            GetUIChannelAttributeName(
                channel,
            );

        if (
            name === null
        ) {
            continue;
        }

        checked++;

        ApplyAttributeName(
            caps,
            name,
        );
    }

    return checked;
}


/*
 * Detect capabilities of a single (sub)fixture object.
 * Returns the capabilities plus the number of channels inspected.
 */
export function DetectCapabilities(
    fixture: any,
): { caps: ABECapabilities; channels: number } {
    const caps: ABECapabilities =
        CreateEmptyCapabilities();

    if (
        fixture == null
    ) {
        return { caps, channels: 0 };
    }

    let channels: any[] = [];

    try {
        const returned: any =
            GetUIChannels(
                fixture,
                true,
            );

        if (
            Array.isArray(returned)
        ) {
            channels = returned;
        }
    }
    catch (err) {
        channels = [];
    }

    const checked: number =
        DetectFromChannels(
            channels,
            caps,
        );

    return { caps, channels: checked };
}