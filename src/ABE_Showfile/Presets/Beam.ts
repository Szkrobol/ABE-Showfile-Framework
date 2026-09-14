import {
    ABEFixture,
} from "../Fixtures/Types";
import {
    ABEPresetCaptureStep,
} from "./Types";
import {
    GetPatchContext,
    FindGroupingFixture,
    GetObjectChildren,
    GetPatchedFixtureNumber,
} from "../Fixtures/Patch";
import {
    GetZonePresetNumber,
    PRESET_BEAM_ZOOM_NARROW,
    PRESET_BEAM_ZOOM_MID,
    PRESET_BEAM_ZOOM_WIDE,
    PRESET_BEAM_FROST_OPEN,
    PRESET_BEAM_FROST_FULL,
    PRESET_BEAM_PRISM_OFF,
    PRESET_BEAM_PRISM_ON,
} from "./Numbers";
import {
    GetZoneGroupNumber,
    GROUP_ROLE_MASTER,
} from "../Groups/Numbers";

interface ABEBeamChannelSet {
    index: number;
    name: string;
    dmxFrom: string;
    dmxTo: string;
    physicalFrom: string;
    physicalTo: string;
    address: string;
}

interface ABEBeamAttributePlan {
    attribute: string;
    channelSets: ABEBeamChannelSet[];
}

interface ABEBeamDefinition {
    key: string;
    attribute: string | null;
    name: string;
    channelSetIndex: number;
    offset: number;
}

function GetStringProperty(handle: any, property: string): string {
    try {
        const value = handle.Get(handle, property);
        if (value !== null && value !== undefined) return String(value);
    }
    catch (err) {
    }
    return "";
}

function GetNamedAddress(handle: any): string {
    try {
        const address = handle.ToAddr(handle, true);
        if (address !== null && address !== undefined) return String(address);
    }
    catch (err) {
    }
    return "";
}

function GetChannelSetName(handle: any, fallbackIndex: number): string {
    const name = GetStringProperty(handle, "NAME");
    if (name.length > 0) return name;

    const address = GetNamedAddress(handle);
    if (address.length > 0) {
        let slash = -1;
        for (let i = 0; i < address.length; i++) {
            if (address.substring(i, i + 1) === "/") slash = i;
        }
        if (slash >= 0 && slash + 1 < address.length) {
            return address.substring(slash + 1);
        }
    }

    return "#" + String(fallbackIndex);
}

function NormalizeName(name: string): string {
    return name.trim().toLowerCase();
}

function Contains(text: string, part: string): boolean {
    return text.indexOf(part) >= 0;
}

function FindAttributePlan(fixtureHandle: any, attributeName: string): ABEBeamAttributePlan | null {
    const channels: any = GetUIChannels(fixtureHandle, true);
    if (channels === null || channels === undefined) return null;

    for (const key in channels) {
        const channel: any = channels[key];
        if (channel === null || channel === undefined) continue;

        const attribute = String(channel.SUBATTRIBUTE);
        if (attribute !== attributeName) continue;

        const rawIndex: any = channel.INDEX;
        if (typeof rawIndex !== "number") continue;

        const uiIndex = rawIndex - 1;
        let attributeIndex: any = null;
        try {
            attributeIndex = GetAttributeIndex(attribute);
        }
        catch (err) {
            attributeIndex = null;
        }
        if (attributeIndex === null || attributeIndex === undefined) continue;

        let channelFunction: any = null;
        try {
            channelFunction = GetChannelFunction(uiIndex, attributeIndex);
        }
        catch (err) {
            channelFunction = null;
        }
        if (channelFunction === null || channelFunction === undefined) continue;

        let channelSets: any[] = [];
        try {
            channelSets = GetObjectChildren(channelFunction);
        }
        catch (err) {
            channelSets = [];
        }

        const result: ABEBeamChannelSet[] = [];
        for (let i = 0; i < channelSets.length; i++) {
            const channelSet: any = channelSets[i];
            if (channelSet === null || channelSet === undefined) continue;
            result.push({
                index: i + 1,
                name: GetChannelSetName(channelSet, i + 1),
                dmxFrom: GetStringProperty(channelSet, "DMXFROM"),
                dmxTo: GetStringProperty(channelSet, "DMXTO"),
                physicalFrom: GetStringProperty(channelSet, "PHYSICALFROM"),
                physicalTo: GetStringProperty(channelSet, "PHYSICALTO"),
                address: GetNamedAddress(channelSet),
            });
        }

        if (result.length > 0) {
            return {
                attribute,
                channelSets: result,
            };
        }
    }

    return null;
}

function FindChannelSetByKeywords(
    channelSets: ABEBeamChannelSet[],
    keywords: string[],
    excluded: number[],
): number {
    for (let i = 0; i < channelSets.length; i++) {
        const channelSet = channelSets[i];
        let alreadyUsed = false;
        for (let e = 0; e < excluded.length; e++) {
            if (excluded[e] === channelSet.index) alreadyUsed = true;
        }
        if (alreadyUsed) continue;

        const name = NormalizeName(channelSet.name);
        for (let k = 0; k < keywords.length; k++) {
            if (Contains(name, keywords[k])) return channelSet.index;
        }
    }

    return 0;
}

function FindFirstUnused(channelSets: ABEBeamChannelSet[], excluded: number[]): number {
    for (let i = 0; i < channelSets.length; i++) {
        let used = false;
        for (let e = 0; e < excluded.length; e++) {
            if (excluded[e] === channelSets[i].index) used = true;
        }
        if (!used) return channelSets[i].index;
    }
    return 0;
}

function FindLastUnused(channelSets: ABEBeamChannelSet[], excluded: number[]): number {
    for (let i = channelSets.length - 1; i >= 0; i--) {
        let used = false;
        for (let e = 0; e < excluded.length; e++) {
            if (excluded[e] === channelSets[i].index) used = true;
        }
        if (!used) return channelSets[i].index;
    }
    return 0;
}

function FindMiddleUnused(channelSets: ABEBeamChannelSet[], excluded: number[]): number {
    if (channelSets.length === 0) return 0;

    const target = Math.floor((channelSets.length - 1) / 2);
    for (let distance = 0; distance < channelSets.length; distance++) {
        const left = target - distance;
        const right = target + distance;

        if (left >= 0) {
            let usedLeft = false;
            for (let e = 0; e < excluded.length; e++) {
                if (excluded[e] === channelSets[left].index) usedLeft = true;
            }
            if (!usedLeft) return channelSets[left].index;
        }

        if (right < channelSets.length && right !== left) {
            let usedRight = false;
            for (let e = 0; e < excluded.length; e++) {
                if (excluded[e] === channelSets[right].index) usedRight = true;
            }
            if (!usedRight) return channelSets[right].index;
        }
    }

    return 0;
}

function ResolveZoomDefinitions(
    fixture: ABEFixture,
    fixtureHandle: any,
): ABEBeamDefinition[] {
    const attribute = fixture.capabilities.zoomAttribute;
    if (attribute === null || attribute.length === 0) return [];

    const plan = FindAttributePlan(fixtureHandle, attribute);
    if (plan === null || plan.channelSets.length === 0) return [];

    const result: ABEBeamDefinition[] = [];
    const used: number[] = [];

    let narrow = FindChannelSetByKeywords(plan.channelSets, ["narrow", "tight", "spot"], used);
    if (narrow === 0) narrow = FindFirstUnused(plan.channelSets, used);
    if (narrow > 0) used.push(narrow);

    let wide = FindChannelSetByKeywords(plan.channelSets, ["wide", "flood", "wash", "max"], used);
    if (wide === 0) wide = FindLastUnused(plan.channelSets, used);
    if (wide > 0) used.push(wide);

    let mid = FindChannelSetByKeywords(plan.channelSets, ["medium", "mid", "med", "normal"], used);
    if (mid === 0) mid = FindMiddleUnused(plan.channelSets, used);
    if (mid === 0 && plan.channelSets.length > 1) mid = narrow;
    if (mid > 0) used.push(mid);

    if (narrow > 0) result.push({ key: "ZOOM_NARROW", attribute, name: "BEAM ZOOM NARROW", channelSetIndex: narrow, offset: PRESET_BEAM_ZOOM_NARROW });
    if (mid > 0) result.push({ key: "ZOOM_MID", attribute, name: "BEAM ZOOM MID", channelSetIndex: mid, offset: PRESET_BEAM_ZOOM_MID });
    if (wide > 0) result.push({ key: "ZOOM_WIDE", attribute, name: "BEAM ZOOM WIDE", channelSetIndex: wide, offset: PRESET_BEAM_ZOOM_WIDE });

    return result;
}

function ResolveBinaryDefinitions(
    fixture: ABEFixture,
    fixtureHandle: any,
    attribute: string | null,
    openKey: string,
    fullKey: string,
    openName: string,
    fullName: string,
    openOffset: number,
    fullOffset: number,
): ABEBeamDefinition[] {
    if (attribute === null || attribute.length === 0) return [];

    const plan = FindAttributePlan(fixtureHandle, attribute);
    if (plan === null || plan.channelSets.length === 0) return [];

    const used: number[] = [];
    let open = FindChannelSetByKeywords(plan.channelSets, ["open", "off", "none", "clear", "no ", "0%"], used);
    if (open === 0) open = FindFirstUnused(plan.channelSets, used);
    if (open > 0) used.push(open);

    let full = FindChannelSetByKeywords(plan.channelSets, ["full", "on", "100%", "maximum", "max"], used);
    if (full === 0) full = FindLastUnused(plan.channelSets, used);
    if (full === 0 && plan.channelSets.length > 1) full = plan.channelSets[plan.channelSets.length - 1].index;

    const result: ABEBeamDefinition[] = [];
    if (open > 0) result.push({ key: openKey, attribute, name: openName, channelSetIndex: open, offset: openOffset });
    if (full > 0) result.push({ key: fullKey, attribute, name: fullName, channelSetIndex: full, offset: fullOffset });
    return result;
}

function FindFixtureHandle(fixture: ABEFixture): any | null {
    const context = GetPatchContext();
    if (context === null) return null;

    const grouping = FindGroupingFixture(context.fixtures, fixture.zone.start);
    if (grouping === null) return null;

    const children = GetObjectChildren(grouping);
    for (let i = 0; i < children.length; i++) {
        const child = children[i];
        if (child !== null && child !== undefined && GetPatchedFixtureNumber(child) === fixture.number) {
            return child;
        }
    }

    return null;
}

function GetDefinitions(fixture: ABEFixture, fixtureHandle: any): ABEBeamDefinition[] {
    const result: ABEBeamDefinition[] = [];

    const zoom = ResolveZoomDefinitions(fixture, fixtureHandle);
    for (let i = 0; i < zoom.length; i++) result.push(zoom[i]);

    const frost = ResolveBinaryDefinitions(
        fixture,
        fixtureHandle,
        fixture.capabilities.frostAttribute,
        "FROST_OPEN",
        "FROST_FULL",
        "BEAM FROST OPEN",
        "BEAM FROST FULL",
        PRESET_BEAM_FROST_OPEN,
        PRESET_BEAM_FROST_FULL,
    );
    for (let i = 0; i < frost.length; i++) result.push(frost[i]);

    const prism = ResolveBinaryDefinitions(
        fixture,
        fixtureHandle,
        fixture.capabilities.prismAttribute,
        "PRISM_OFF",
        "PRISM_ON",
        "BEAM PRISM OFF",
        "BEAM PRISM ON",
        PRESET_BEAM_PRISM_OFF,
        PRESET_BEAM_PRISM_ON,
    );
    for (let i = 0; i < prism.length; i++) result.push(prism[i]);

    return result;
}

export function BuildBeamCapturePlan(fixture: ABEFixture): ABEPresetCaptureStep[] {
    const result: ABEPresetCaptureStep[] = [];
    const fixtureHandle = FindFixtureHandle(fixture);
    if (fixtureHandle === null) return result;

    const masterGroup = GetZoneGroupNumber(fixture.zone, GROUP_ROLE_MASTER);
    const definitions = GetDefinitions(fixture, fixtureHandle);

    for (let i = 0; i < definitions.length; i++) {
        const definition = definitions[i];
        const presetNumber = GetZonePresetNumber(fixture.zone, definition.offset);

        result.push({
            key: definition.key,
            name: definition.name,
            selectionCommand: "ClearAll; Group " + String(masterGroup),
            valueCommand:
                "Attribute \"" + definition.attribute + "\" At ChannelSet " + String(definition.channelSetIndex),
            storeCommand:
                "Store Preset 3." + String(presetNumber) +
                ' \"' + definition.name +
                '\" /Overwrite /NoConfirmation',
            clearCommand: "ClearAll",
        });
    }

    return result;
}

export function ReportBeamCapturePlan(fixture: ABEFixture): void {
    const fixtureHandle = FindFixtureHandle(fixture);
    const steps = BuildBeamCapturePlan(fixture);

    Echo("[ABE] BEAM PRESET PLAN -> " + fixture.name);
    Echo("[ABE]   ZOOM ATTRIBUTE=" + String(fixture.capabilities.zoomAttribute));
    Echo("[ABE]   FROST ATTRIBUTE=" + String(fixture.capabilities.frostAttribute));
    Echo("[ABE]   PRISM ATTRIBUTE=" + String(fixture.capabilities.prismAttribute));

    if (fixtureHandle === null) {
        Echo("[ABE]   FIXTURE HANDLE = NIL");
        return;
    }

    const definitions = GetDefinitions(fixture, fixtureHandle);
    for (let i = 0; i < definitions.length; i++) {
        const definition = definitions[i];
        const plan = FindAttributePlan(fixtureHandle, definition.attribute);
        let channelSetName = "#" + String(definition.channelSetIndex);
        if (plan !== null) {
            for (let s = 0; s < plan.channelSets.length; s++) {
                if (plan.channelSets[s].index === definition.channelSetIndex) {
                    channelSetName = plan.channelSets[s].name;
                    break;
                }
            }
        }
        Echo("[ABE]   " + definition.name + " -> ChannelSet " + String(definition.channelSetIndex) + " = " + channelSetName);
        Echo("[ABE]     VALUE: Attribute \"" + definition.attribute + "\" At ChannelSet " + String(definition.channelSetIndex));
        Echo("[ABE]     STORE: Store Preset 3." + String(GetZonePresetNumber(fixture.zone, definition.offset)) + " \"" + definition.name + "\" /Overwrite /NoConfirmation");
    }

    Echo("[ABE]   STEPS=" + String(steps.length));
}
