import {
    ABEZone,
    LoadZones,
} from "../Core/Zones";

import {
    ABEFixture,
    ABEGroupingFixture,
    ABESubFixture,
    ABEFixtureProfile,
    ABEFixtureDomainProfile,
    ABEFixturePosition,
} from "./Types";

import {
    DetectCapabilities,
    GetSemanticAttributesByRole,
    ResolveSemanticCapabilityModel,
} from "./Capabilities";
import { GetGroupingFixtureNumber } from "./Numbers";
import {
    GetPatchContext,
    FindGroupingFixture,
    GetPatchedFixtureNumber,
    GetPatchedFixtureName,
    GetObjectChildren,
    GetPatchFixtures,
} from "./Patch";
import { ValidateDiscovery, DebugValidation } from "./Validation";

export interface ABEDiscoveredZone {
    zone: ABEZone;
    grouping: ABEGroupingFixture | null;
    fixtures: ABEFixture[];
}

export interface ABEDiscoveredPatch {
    zones: ABEDiscoveredZone[];
    totalSubfixtures: number;
}

function CreateGroupingModel(zone: ABEZone): ABEGroupingFixture {
    return { number: GetGroupingFixtureNumber(zone), name: zone.name, zone };
}

function ReadPositionValue(fixtureHandle: any, property: string): number | null {
    try {
        const getter: any = fixtureHandle.Get;
        if (typeof getter !== "function") return null;

        const value: any = getter.call(fixtureHandle, property);
        if (typeof value === "number") return value;

        if (typeof value === "string") {
            const parsed = tonumber(value);
            if (typeof parsed === "number") return parsed;
        }
    }
    catch (err) {
        return null;
    }

    return null;
}

function BuildFixturePosition(fixtureHandle: any): ABEFixturePosition {
    const x = ReadPositionValue(fixtureHandle, "Pos X");
    const y = ReadPositionValue(fixtureHandle, "Pos Y");
    const z = ReadPositionValue(fixtureHandle, "Pos Z");
    const rotX = ReadPositionValue(fixtureHandle, "Rot X");
    const rotY = ReadPositionValue(fixtureHandle, "Rot Y");
    const rotZ = ReadPositionValue(fixtureHandle, "Rot Z");

    return {
        x,
        y,
        z,
        rotX,
        rotY,
        rotZ,
        available:
            x !== null || y !== null || z !== null ||
            rotX !== null || rotY !== null || rotZ !== null,
    };
}

function BuildSubfixtures(fixtureHandle: any, number: number): ABESubFixture[] {
    const subfixtures: ABESubFixture[] = [];
    let cell = 0;

    function WalkChildren(parent: any, parentAddress: string, depth: number): void {
        const children: any[] = GetObjectChildren(parent);

        for (let i = 0; i < children.length; i++) {
            const child: any = children[i];
            if (child === null || child === undefined) continue;

            let childNo: number | null = null;
            try {
                const rawNo: any = child.no;
                if (typeof rawNo === "number" && Number.isInteger(rawNo)) childNo = rawNo;
            }
            catch (err) {
                childNo = null;
            }

            if (childNo === null) continue;

            const address = parentAddress + "." + String(childNo);
            const childChildren: any[] = GetObjectChildren(child);
            const isLeaf = childChildren.length === 0;

            cell++;
            subfixtures.push({ cell, parentNumber: number, address, depth, isLeaf });
            WalkChildren(child, address, depth + 1);
        }
    }

    WalkChildren(fixtureHandle, String(number), 1);

    if (subfixtures.length === 0) {
        subfixtures.push({ cell: 1, parentNumber: number, address: String(number), depth: 0, isLeaf: true });
    }

    return subfixtures;
}

function BuildFixtureProfile(number: number, subfixtures: ABESubFixture[]): ABEFixtureProfile {
    let leafCount = 0;
    let maxDepth = 0;
    let hierarchical = false;
    const leafAddresses: string[] = [];
    const domainMap: { key: string; masterAddress: string; leafAddresses: string[] }[] = [];

    for (let i = 0; i < subfixtures.length; i++) {
        const sub = subfixtures[i];
        if (sub.depth > maxDepth) maxDepth = sub.depth;
        if (!sub.isLeaf) continue;

        leafCount++;
        leafAddresses.push(sub.address);

        const parts = sub.address.split(".");
        const key = parts.length > 2 ? parts[1] : "ROOT";
        if (parts.length > 2) hierarchical = true;

        let domain = null as { key: string; masterAddress: string; leafAddresses: string[] } | null;
        for (let d = 0; d < domainMap.length; d++) {
            if (domainMap[d].key === key) domain = domainMap[d];
        }

        if (domain === null) {
            domain = {
                key,
                masterAddress: key === "ROOT" ? String(number) : String(number) + "." + key,
                leafAddresses: [],
            };
            domainMap.push(domain);
        }
        domain.leafAddresses.push(sub.address);
    }

    const domains: ABEFixtureDomainProfile[] = [];
    const domainKeys: string[] = [];

    for (let i = 0; i < domainMap.length; i++) {
        const domain = domainMap[i];
        domainKeys.push(domain.key);
        domains.push({
            key: domain.key,
            masterAddress: domain.masterAddress,
            leafAddresses: domain.leafAddresses,
            leafCount: domain.leafAddresses.length,
        });
    }

    return {
        multiInstance: subfixtures.length > 1,
        hierarchical,
        leafCount,
        maxDepth,
        domainKeys,
        domains,
        leafAddresses,
    };
}

export function IsFixtureMultiInstance(fixture: ABEFixture): boolean {
    return fixture.profile.multiInstance;
}

export function IsFixtureHierarchical(fixture: ABEFixture): boolean {
    return fixture.profile.hierarchical;
}

export function GetFixtureDomainKeys(fixture: ABEFixture): string[] {
    return fixture.profile.domainKeys;
}

function DiscoverFixture(zone: ABEZone, fixtureHandle: any): ABEFixture | null {
    const number = GetPatchedFixtureNumber(fixtureHandle);
    if (number === null) {
        Echo("[ABE] Fixture without valid number");
        return null;
    }
    if (number <= zone.start || number > zone.end) return null;

    const name = GetPatchedFixtureName(fixtureHandle);
    if (name === null) {
        Echo("[ABE] Fixture " + String(number) + " has no valid name");
        return null;
    }

    const subfixtures = BuildSubfixtures(fixtureHandle, number);
    const capability = DetectCapabilities(fixtureHandle);

    /*
     * Multi-instance fixtures (e.g. pixel fixtures) often carry colour only on their instances
     * (ColorRGB_R/G/B on pixel groups), which the root-level detection above does not see.
     * Walk the hierarchy only for those fixtures and only when colour was not found yet.
     */
    if (!capability.caps.color && subfixtures.length > 1) {
        const model = ResolveSemanticCapabilityModel(fixtureHandle);
        if (GetSemanticAttributesByRole(model, "COLOR_RGB").length > 0 ||
            GetSemanticAttributesByRole(model, "COLOR").length > 0) {
            capability.caps.color = true;
        }
    }

    const profile = BuildFixtureProfile(number, subfixtures);
    const position = BuildFixturePosition(fixtureHandle);

    return {
        number,
        name,
        zone,
        parentNumber: GetGroupingFixtureNumber(zone),
        subfixtures,
        subfixtureCount: subfixtures.length,
        capabilities: capability.caps,
        channelCount: capability.channels,
        attributes: capability.attributes,
        profile,
        position,
    };
}

function DiscoverZone(fixturesHandle: any, zone: ABEZone): ABEDiscoveredZone {
    const groupingNumber = GetGroupingFixtureNumber(zone);
    const groupingHandle = FindGroupingFixture(fixturesHandle, groupingNumber);

    if (groupingHandle === null) {
        Echo("[ABE] Grouping not found: " + zone.key + " " + zone.name + " [" + String(groupingNumber) + "]");
        return { zone, grouping: null, fixtures: [] };
    }

    const grouping = CreateGroupingModel(zone);
    Echo("[ABE] " + zone.key + " grouping: " + tostring(groupingHandle));

    const children = GetObjectChildren(groupingHandle);
    const discoveredFixtures: ABEFixture[] = [];

    for (let i = 0; i < children.length; i++) {
        const fixture = DiscoverFixture(zone, children[i]);
        if (fixture === null) continue;
        discoveredFixtures.push(fixture);
        Echo(
            "[ABE] " + zone.key + " fixture: " + String(fixture.number) +
            " " + fixture.name + " (" + String(fixture.subfixtureCount) +
            " cells, depth=" + String(fixture.profile.maxDepth) +
            ", domains=" + String(fixture.profile.domainKeys.length) +
            ", 3D=" + String(fixture.position.available) + ")",
        );
    }

    return { zone, grouping, fixtures: discoveredFixtures };
}

export function GetZoneSubfixtureCount(zone: ABEDiscoveredZone): number {
    let count = 0;
    for (let i = 0; i < zone.fixtures.length; i++) count += zone.fixtures[i].subfixtureCount;
    return count;
}

function ReadDebugProperty(handle: any, property: string): string {
    try {
        const value = handle[property];
        if (value !== null && value !== undefined) return String(value);
    }
    catch (err) {}

    try {
        const value = handle.Get(handle, property);
        if (value !== null && value !== undefined) return String(value);
    }
    catch (err) {}

    return "";
}

function DebugAttributeTree(attributeHandle: any, attributeName: string, uiIndex: number | null): void {
    if (attributeHandle === null || attributeHandle === undefined) return;

    let address = "";
    try {
        const value = attributeHandle.ToAddr(attributeHandle, true);
        if (value !== null && value !== undefined) address = String(value);
    }
    catch (err) {}

    Echo("[ABE] ATTRIBUTE HANDLE " + attributeName + " UI=" + (uiIndex !== null ? String(uiIndex) : "?") +
        (address.length > 0 ? " ADDR=" + address : ""));

    const properties = [
        "NAME",
        "NO",
        "INDEX",
        "SUBATTRIBUTE",
        "ATTRIBUTE",
        "FEATURE",
        "FEATUREGROUP",
        "Feature",
        "FeatureGroup",
        "PARENT",
        "PARENTNO",
    ];

    for (let p = 0; p < properties.length; p++) {
        const property = properties[p];
        const value = ReadDebugProperty(attributeHandle, property);
        if (value.length > 0) Echo("[ABE]   PROP " + property + " = " + value);
    }

    let children: any[] = [];
    try { children = GetObjectChildren(attributeHandle); } catch (err) { children = []; }
    Echo("[ABE]   CHILDREN=" + String(children.length));

    for (let i = 0; i < children.length && i < 20; i++) {
        const child = children[i];
        if (child === null || child === undefined) continue;
        let childAddress = "";
        let childName = "";
        try { const value = child.ToAddr(child, true); if (value !== null && value !== undefined) childAddress = String(value); } catch (err) {}
        childName = ReadDebugProperty(child, "NAME");
        Echo("[ABE]     CHILD " + String(i + 1) +
            (childName.length > 0 ? " NAME=" + childName : "") +
            (childAddress.length > 0 ? " ADDR=" + childAddress : ""));

        const grandChildren = GetObjectChildren(child);
        for (let g = 0; g < grandChildren.length && g < 10; g++) {
            const grand = grandChildren[g];
            if (grand === null || grand === undefined) continue;
            let grandAddress = "";
            let grandName = "";
            try { const value = grand.ToAddr(grand, true); if (value !== null && value !== undefined) grandAddress = String(value); } catch (err) {}
            grandName = ReadDebugProperty(grand, "NAME");
            Echo("[ABE]       GRANDCHILD " + String(g + 1) +
                (grandName.length > 0 ? " NAME=" + grandName : "") +
                (grandAddress.length > 0 ? " ADDR=" + grandAddress : ""));
        }
    }
}

function DebugFeatureGroupHandles(fixture: any, detectedAttributes: any[]): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] ATTRIBUTE / FEATURE GROUP HANDLE DEBUG");
    Echo("[ABE] =======================================");

    const wanted = ["Shutter1", "Frost1", "Iris", "Zoom", "Focus1", "Focus2"];
    let dumped = 0;

    for (let i = 0; i < detectedAttributes.length; i++) {
        const attribute = detectedAttributes[i];
        let selected = false;
        for (let w = 0; w < wanted.length; w++) {
            if (attribute.name === wanted[w]) selected = true;
        }
        if (!selected) continue;

        let handle: any = null;
        if (attribute.uiChannelIndex !== null) {
            try { handle = GetAttributeByUIChannel(attribute.uiChannelIndex - 1); } catch (err) { handle = null; }
        }
        DebugAttributeTree(handle, attribute.name, attribute.uiChannelIndex);
        dumped++;
    }

    Echo("[ABE] HANDLE DEBUG COMPLETE: " + String(dumped) + " attributes");
    Echo("[ABE] =======================================");
}

export function DebugSubfixtures(): void {
    const context = GetPatchContext();
    if (context === null) {
        Echo("[ABE] DEBUG subfixture probe failed: patch unavailable");
        return;
    }

    Echo("[ABE] =======================================");
    Echo("[ABE] RAW SUBFIXTURE HIERARCHY");
    Echo("[ABE] =======================================");

    const fixtures = GetPatchFixtures(context.fixtures);
    let inspected = 0;
    let featureGroupDebugDone = false;

    function PrintChildren(parent: any, parentAddress: string, depth: number): void {
        const children = GetObjectChildren(parent);
        for (let i = 0; i < children.length; i++) {
            const child = children[i];
            const childNo = GetPatchedFixtureNumber(child);
            if (childNo === null) continue;
            const address = parentAddress + "." + String(childNo);
            const childName = GetPatchedFixtureName(child);
            const grandchildren = GetObjectChildren(child);
            Echo(
                "[ABE] " + address +
                (childName !== null ? " " + childName : "") +
                " " + (grandchildren.length === 0 ? "[LEAF]" : "[NODE]") +
                " depth=" + String(depth),
            );
            PrintChildren(child, address, depth + 1);
        }
    }

    for (let i = 0; i < fixtures.length; i++) {
        const fixture = fixtures[i];
        const number = GetPatchedFixtureNumber(fixture);
        if (number === null) continue;
        const children = GetObjectChildren(fixture);
        if (children.length === 0) continue;
        const name = GetPatchedFixtureName(fixture);
        Echo("[ABE] FIXTURE " + String(number) + (name !== null ? " " + name : "") + " children=" + String(children.length));
        PrintChildren(fixture, String(number), 1);

        const detected = DetectCapabilities(fixture);
        Echo("[ABE] FEATURE GROUPS " + String(number));
        for (let a = 0; a < detected.attributes.length; a++) {
            const attribute = detected.attributes[a];
            Echo(
                "[ABE]   " + attribute.name +
                " -> " + (attribute.featureGroup.length > 0 ? attribute.featureGroup : "UNKNOWN") +
                " UI=" + (attribute.uiChannelIndex !== null ? String(attribute.uiChannelIndex) : "?")
            );
        }

        if (!featureGroupDebugDone && detected.attributes.length > 0) {
            DebugFeatureGroupHandles(fixture, detected.attributes);
            featureGroupDebugDone = true;
        }
        inspected++;
    }

    Echo("[ABE] RAW HIERARCHY COMPLETE: " + String(inspected) + " multi-instance fixtures");
    Echo("[ABE] =======================================");
}

export function DiscoverPatch(): ABEDiscoveredPatch | null {
    Echo("[ABE] =======================================");
    Echo("[ABE] DISCOVERY");
    Echo("[ABE] =======================================");

    const context = GetPatchContext();
    if (context === null) {
        Echo("[ABE] DISCOVERY FAILED: patch context unavailable");
        return null;
    }

    const zones = LoadZones();
    const discoveredZones: ABEDiscoveredZone[] = [];
    let totalSubfixtures = 0;

    for (let i = 0; i < zones.length; i++) {
        const discoveredZone = DiscoverZone(context.fixtures, zones[i]);
        discoveredZones.push(discoveredZone);
        for (let f = 0; f < discoveredZone.fixtures.length; f++) totalSubfixtures += discoveredZone.fixtures[f].subfixtureCount;
    }

    const result: ABEDiscoveredPatch = { zones: discoveredZones, totalSubfixtures };
    const validation = ValidateDiscovery(result);
    DebugValidation(validation);

    if (!validation.valid) {
        Echo("[ABE] PATCH VALIDATION: FAILED");
        return null;
    }

    Echo("[ABE] PATCH VALIDATION: OK");
    Echo("[ABE] DISCOVERY COMPLETE");

    for (let i = 0; i < discoveredZones.length; i++) {
        const zone = discoveredZones[i];
        Echo(
            "[ABE] " + zone.zone.key + " " + zone.zone.name +
            " -> " + String(zone.fixtures.length) + " fixtures / " +
            String(GetZoneSubfixtureCount(zone)) + " cells",
        );
    }

    return result;
}