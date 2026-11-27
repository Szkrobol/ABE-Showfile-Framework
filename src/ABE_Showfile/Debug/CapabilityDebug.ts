import { ABEDiscoveredPatch } from "../Fixtures/Discovery";
import { DebugFullChannelHierarchy, DebugAdvancedChannelHierarchy, DebugFixtureSubfixtureHierarchy, DebugFixtureCapabilityHierarchy, DebugSemanticCapabilityModel, ResolveSemanticCapabilityModel } from "../Fixtures/Capabilities";
import { GetPatchContext, FindGroupingFixture, GetObjectChildren, GetPatchedFixtureNumber } from "../Fixtures/Patch";

export function TestViperCapabilityHierarchyDebug(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] VIPER CAPABILITY / FEATURE GROUP DEBUG");
    Echo("[ABE] TARGET=Z01 FIRST FIXTURE");
    Echo("[ABE] =======================================");

    for (let z = 0; z < discovery.zones.length; z++) {
        const zone = discovery.zones[z];
        if (zone.zone.key !== "Z01" || zone.fixtures.length === 0) continue;

        const fixture = zone.fixtures[0];
        Echo("[ABE] TARGET=" + fixture.name + " (" + String(fixture.number) + ")");

        let fixtureHandle: any = null;
        try {
            const context = GetPatchContext();
            if (context !== null) {
                const grouping = FindGroupingFixture(context.fixtures, 1000);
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
            return;
        }

        DebugFixtureCapabilityHierarchy(fixtureHandle, fixture.number);
        return;
    }

    Echo("[ABE] Z01 NOT FOUND");
}

export function TestSemanticCapabilityDebug(discovery: ABEDiscoveredPatch): void {
    const targets: number[] = [6001, 7001];
    for (let t = 0; t < targets.length; t++) {
        for (let z = 0; z < discovery.zones.length; z++) {
            const zone = discovery.zones[z];
            for (let f = 0; f < zone.fixtures.length; f++) {
                const fixture = zone.fixtures[f];
                if (fixture.number !== targets[t]) continue;
                let handle: any = null;
                try {
                    const context = GetPatchContext();
                    if (context !== null) {
                        const grouping = FindGroupingFixture(context.fixtures, fixture.parentNumber);
                        if (grouping !== null) {
                            const children = GetObjectChildren(grouping);
                            for (let i = 0; i < children.length; i++) {
                                if (GetPatchedFixtureNumber(children[i]) === fixture.number) {
                                    handle = children[i];
                                    break;
                                }
                            }
                        }
                    }
                } catch (err) { handle = null; }
                if (handle !== null) DebugSemanticCapabilityModel(handle, fixture.number);
            }
        }
    }
}

export function TestSemanticRolesDebug(discovery: ABEDiscoveredPatch): void {
    const targets: number[] = [6001, 7001];
    for (let t = 0; t < targets.length; t++) {
        for (let z = 0; z < discovery.zones.length; z++) {
            const zone = discovery.zones[z];
            for (let f = 0; f < zone.fixtures.length; f++) {
                const fixture = zone.fixtures[f];
                if (fixture.number !== targets[t]) continue;
                let handle: any = null;
                try {
                    const context = GetPatchContext();
                    if (context !== null) {
                        const grouping = FindGroupingFixture(context.fixtures, fixture.parentNumber);
                        if (grouping !== null) {
                            const children = GetObjectChildren(grouping);
                            for (let i = 0; i < children.length; i++) if (GetPatchedFixtureNumber(children[i]) === fixture.number) { handle = children[i]; break; }
                        }
                    }
                } catch (err) { handle = null; }
                if (handle === null) continue;
                const model = ResolveSemanticCapabilityModel(handle);
                Echo("[ABE] =======================================");
                Echo("[ABE] SEMANTIC ROLES");
                Echo("[ABE] FIXTURE=" + String(fixture.number));
                for (let s = 0; s < model.sources.length; s++) {
                    const source = model.sources[s];
                    Echo("[ABE] " + source.kind + " | " + source.name);
                    for (let r = 0; r < source.roles.length; r++) {
                        const role = source.roles[r];
                        Echo("[ABE]   " + role);
                        for (let a = 0; a < source.attributes.length; a++) {
                            const roles = source.attributes[a].semanticRoles || [];
                            for (let ar = 0; ar < roles.length; ar++) if (roles[ar] === role) { Echo("[ABE]     " + source.attributes[a].name); break; }
                        }
                    }
                }
                Echo("[ABE] =======================================");
            }
        }
    }
}

export function TestCapabilityHierarchyDebug(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] GENERIC CAPABILITY HIERARCHY DEBUG");
    Echo("[ABE] TARGET=Z06 + Z07 FIRST FIXTURE");
    Echo("[ABE] =======================================");

    const targets = ["Z06", "Z07"];
    for (let t = 0; t < targets.length; t++) {
        const target = targets[t];
        for (let z = 0; z < discovery.zones.length; z++) {
            const zone = discovery.zones[z];
            if (zone.zone.key !== target || zone.fixtures.length === 0) continue;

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

            DebugFixtureCapabilityHierarchy(fixtureHandle, fixture.number);
        }
    }

    Echo("[ABE] =======================================");
    Echo("[ABE] GENERIC CAPABILITY HIERARCHY DEBUG COMPLETE");
    Echo("[ABE] =======================================");
}

export function TestFixtureSubfixtureHierarchyDebug(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] FIXTURE / SUBFIXTURE HIERARCHY DEBUG");
    Echo("[ABE] TARGET=Z06 + Z07 FIRST FIXTURE");
    Echo("[ABE] =======================================");

    const targets = ["Z06", "Z07"];
    for (let t = 0; t < targets.length; t++) {
        const target = targets[t];

        for (let z = 0; z < discovery.zones.length; z++) {
            const zone = discovery.zones[z];
            if (zone.zone.key !== target || zone.fixtures.length === 0) continue;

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

            DebugFixtureSubfixtureHierarchy(fixtureHandle, fixture.number);
        }
    }

    Echo("[ABE] =======================================");
    Echo("[ABE] FIXTURE / SUBFIXTURE HIERARCHY DEBUG COMPLETE");
    Echo("[ABE] =======================================");
}

export function TestAdvancedChannelHierarchyDebug(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] ADVANCED CHANNEL DEBUG");
    Echo("[ABE] TARGET=Z06 + Z07 FIRST FIXTURE");
    Echo("[ABE] =======================================");

    const targets = ["Z06", "Z07"];
    for (let t = 0; t < targets.length; t++) {
        const target = targets[t];
        for (let z = 0; z < discovery.zones.length; z++) {
            const zone = discovery.zones[z];
            if (zone.zone.key !== target || zone.fixtures.length === 0) continue;

            const fixture = zone.fixtures[0];
            Echo("[ABE] TARGET=" + fixture.name + " (" + String(fixture.number) + ")");

            let fixtureHandle: any = null;
            try {
                const context = GetPatchContext();
                if (context !== null) {
                    const grouping = FindGroupingFixture(context.fixtures, target === "Z06" ? 6000 : 7000);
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
            DebugAdvancedChannelHierarchy(fixtureHandle, fixture.number);
        }
    }

    Echo("[ABE] =======================================");
    Echo("[ABE] ADVANCED CHANNEL DEBUG COMPLETE");
    Echo("[ABE] =======================================");
}

export function TestFullChannelHierarchyDebug(discovery: ABEDiscoveredPatch): void {
    Echo("[ABE] =======================================");
    Echo("[ABE] FULL GENERIC CHANNEL DEBUG");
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

            DebugFullChannelHierarchy(fixtureHandle, fixture.number);
        }
    }

    Echo("[ABE] =======================================");
    Echo("[ABE] FULL GENERIC CHANNEL DEBUG COMPLETE");
    Echo("[ABE] =======================================");
}
