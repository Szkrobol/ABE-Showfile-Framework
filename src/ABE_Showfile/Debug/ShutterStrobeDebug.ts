import { ABEDiscoveredPatch } from "../Fixtures/Discovery";
import { DebugShutterChannels, DebugShutterHierarchy, DebugNativeStrobeDiscovery } from "../Fixtures/Capabilities";
import { GetPatchContext, FindGroupingFixture, GetObjectChildren, GetPatchedFixtureNumber } from "../Fixtures/Patch";

export function TestNativeStrobeDiscoveryDebug(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] NATIVE STROBE DISCOVERY DEBUG");
    Echo("[ABE] TARGET=Z05 FIRST FIXTURE");
    Echo("[ABE] =======================================");
    for (let z = 0; z < discovery.zones.length; z++) {
        const zone = discovery.zones[z];
        if (zone.zone.key !== "Z05") continue;
        if (zone.fixtures.length === 0) { Echo("[ABE] Z05 HAS NO FIXTURES"); return; }
        const fixture = zone.fixtures[0];
        let fixtureHandle: any = null;
        try {
            const context = GetPatchContext();
            if (context !== null) {
                const grouping = FindGroupingFixture(context.fixtures, 5000);
                if (grouping !== null) {
                    const children = GetObjectChildren(grouping);
                    for (let i = 0; i < children.length; i++) {
                        if (GetPatchedFixtureNumber(children[i]) === fixture.number) { fixtureHandle = children[i]; break; }
                    }
                }
            }
        } catch (err) { fixtureHandle = null; }
        DebugNativeStrobeDiscovery(fixtureHandle, fixture.number);
        return;
    }
    Echo("[ABE] Z05 NOT FOUND");
}

export function TestStrobeHierarchyDebug(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] GENERIC STROBE/SHUTTER HIERARCHY DEBUG");
    Echo("[ABE] TARGET=Z06 + Z07 FIRST FIXTURE");
    Echo("[ABE] =======================================");

    const targets = ["Z06", "Z07"];
    for (let t = 0; t < targets.length; t++) {
        const target = targets[t];
        for (let z = 0; z < discovery.zones.length; z++) {
            const zone = discovery.zones[z];
            if (zone.zone.key !== target) continue;
            if (zone.fixtures.length === 0) {
                Echo("[ABE] " + target + " HAS NO FIXTURES");
                continue;
            }

            const fixture = zone.fixtures[0];
            Echo("[ABE] TARGET=" + fixture.name + " (" + String(fixture.number) + ")");

            let fixtureHandle: any = null;
            try {
                const context = GetPatchContext();
                if (context !== null) {
                    const grouping = FindGroupingFixture(
                        context.fixtures,
                        target === "Z06" ? 6000 : 7000
                    );
                    if (grouping !== null) {
                        const children = GetObjectChildren(grouping);
                        for (let i = 0; i < children.length; i++) {
                            if (GetPatchedFixtureNumber(children[i]) === fixture.number) {
                                fixtureHandle = children[i];
                                break;
                            }
                        }
                    }
                }
            } catch (err) {
                fixtureHandle = null;
            }

            if (fixtureHandle === null || fixtureHandle === undefined) {
                Echo("[ABE] FAILED TO RESOLVE PATCH FIXTURE HANDLE");
                continue;
            }

            DebugShutterHierarchy(fixtureHandle, fixture.number);
        }
    }

    Echo("[ABE] =======================================");
    Echo("[ABE] GENERIC STROBE/SHUTTER DEBUG COMPLETE");
    Echo("[ABE] =======================================");
}

export function TestShutterDiscoveryDebug(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] SHUTTER DISCOVERY DEBUG");
    Echo("[ABE] TARGET=Z04 FIRST FIXTURE");
    Echo("[ABE] =======================================");

    for (let z = 0; z < discovery.zones.length; z++) {
        const zone = discovery.zones[z];
        if (zone.zone.key !== "Z04") continue;
        if (zone.fixtures.length === 0) {
            Echo("[ABE] Z04 HAS NO FIXTURES");
            return;
        }

        const fixture = zone.fixtures[0];
        Echo("[ABE] FIXTURE=" + String(fixture.number) + " " + fixture.name);

        let fixtureHandle: any = null;
        try {
            const context = GetPatchContext();
            if (context !== null) {
                const grouping = FindGroupingFixture(context.fixtures, 4000);
                if (grouping !== null) {
                    const children = GetObjectChildren(grouping);
                    for (let i = 0; i < children.length; i++) {
                        if (GetPatchedFixtureNumber(children[i]) === fixture.number) {
                            fixtureHandle = children[i];
                            break;
                        }
                    }
                }
            }
        } catch (err) {
            fixtureHandle = null;
        }

        DebugShutterChannels(fixtureHandle, fixture.number);
        return;
    }

    Echo("[ABE] Z04 NOT FOUND");
}

export function TestShutterHierarchyDebug(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] SHUTTER HIERARCHY DEBUG");
    Echo("[ABE] TARGET=Z04 FIRST FIXTURE");
    Echo("[ABE] =======================================");
    for (let z = 0; z < discovery.zones.length; z++) {
        const zone = discovery.zones[z];
        if (zone.zone.key !== "Z04") continue;
        if (zone.fixtures.length === 0) { Echo("[ABE] Z04 HAS NO FIXTURES"); return; }
        const fixture = zone.fixtures[0];
        let fixtureHandle: any = null;
        try {
            const context = GetPatchContext();
            if (context !== null) {
                const grouping = FindGroupingFixture(context.fixtures, 4000);
                if (grouping !== null) {
                    const children = GetObjectChildren(grouping);
                    for (let i = 0; i < children.length; i++) {
                        if (GetPatchedFixtureNumber(children[i]) === fixture.number) { fixtureHandle = children[i]; break; }
                    }
                }
            }
        } catch (err) { fixtureHandle = null; }
        DebugShutterHierarchy(fixtureHandle, fixture.number);
        return;
    }
    Echo("[ABE] Z04 NOT FOUND");
}
