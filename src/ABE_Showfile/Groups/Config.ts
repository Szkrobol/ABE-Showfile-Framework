import {
    ABEDiscoveredPatch,
} from "../Fixtures/Discovery";

import {
    ABEGroupRole,
} from "./Types";


export interface ABEGroupConfigEntry {
    key: string;
    zoneId: number;
    role: ABEGroupRole;
    domain?: number;
    enabled: boolean;
    name: string;
}


export interface ABEGroupBuildConfig {
    entries: ABEGroupConfigEntry[];
}


let activeConfig: ABEGroupBuildConfig | null = null;


export function SetGroupBuildConfig(
    config: ABEGroupBuildConfig | null,
): void {
    activeConfig = config;
}


export function GetGroupBuildConfig(): ABEGroupBuildConfig | null {
    return activeConfig;
}


export function GetGroupConfigKey(
    zoneId: number,
    role: ABEGroupRole,
    domain?: number,
): string {
    if (domain !== undefined) {
        return String(zoneId) + ":" + role + ":" + String(domain);
    }

    return String(zoneId) + ":" + role;
}


export function IsGroupEnabled(
    zoneId: number,
    role: ABEGroupRole,
    domain?: number,
): boolean {
    if (activeConfig === null) return true;

    const key = GetGroupConfigKey(zoneId, role, domain);

    for (let i = 0; i < activeConfig.entries.length; i++) {
        if (activeConfig.entries[i].key === key) {
            return activeConfig.entries[i].enabled;
        }
    }

    return false;
}


export function ResolveGroupName(
    zoneId: number,
    role: ABEGroupRole,
    fallback: string,
    domain?: number,
): string {
    if (activeConfig === null) return fallback;

    const key = GetGroupConfigKey(zoneId, role, domain);

    for (let i = 0; i < activeConfig.entries.length; i++) {
        if (activeConfig.entries[i].key === key) {
            return activeConfig.entries[i].name;
        }
    }

    return fallback;
}


export function CreateDefaultGroupBuildConfig(
    discovery: ABEDiscoveredPatch,
): ABEGroupBuildConfig {
    const entries: ABEGroupConfigEntry[] = [];

    const add = (
        zoneId: number,
        role: ABEGroupRole,
        name: string,
        domain?: number,
    ): void => {
        entries.push({
            key: GetGroupConfigKey(zoneId, role, domain),
            zoneId,
            role,
            domain,
            enabled: true,
            name,
        });
    };

    for (let i = 0; i < discovery.zones.length; i++) {
        const zone = discovery.zones[i].zone;
        const fixtures = discovery.zones[i].fixtures;

        if (fixtures.length === 0) continue;

        let hierarchical = false;

        for (let f = 0; f < fixtures.length; f++) {
            for (let s = 0; s < fixtures[f].subfixtures.length; s++) {
                const sub = fixtures[f].subfixtures[s];

                if (
                    sub.isLeaf &&
                    sub.address.split(".").length > 2
                ) {
                    hierarchical = true;
                }
            }
        }

        add(zone.id, "ALL", zone.name + " ALL");

        if (!hierarchical) {
            add(zone.id, "GRID", zone.name + " GRID");
            add(zone.id, "LINEAR", zone.name + " LINEAR");
        }

        add(zone.id, "MASTER", zone.name + " MASTER");
        add(zone.id, "ODD", zone.name + " ODD");
        add(zone.id, "EVEN", zone.name + " EVEN");
        add(zone.id, "FIX_ODD", zone.name + " FIX ODD");
        add(zone.id, "FIX_EVEN", zone.name + " FIX EVEN");

        const domainKeys: string[] = [];

        for (let f = 0; f < fixtures.length; f++) {
            const subs = fixtures[f].subfixtures;

            for (let s = 0; s < subs.length; s++) {
                if (!subs[s].isLeaf) continue;

                const parts = subs[s].address.split(".");
                if (parts.length < 3) continue;

                const key = parts[1];
                let exists = false;

                for (let d = 0; d < domainKeys.length; d++) {
                    if (domainKeys[d] === key) exists = true;
                }

                if (!exists) domainKeys.push(key);
            }
        }

        for (let d = 0; d < domainKeys.length; d++) {
            const domain = d + 1;
            add(zone.id, "DOMAIN_MASTER", zone.name + " DOMAIN " + String(domain) + " MASTER", domain);
            add(zone.id, "GRID", zone.name + " DOMAIN " + String(domain) + " GRID", domain);
            add(zone.id, "LINEAR", zone.name + " DOMAIN " + String(domain) + " LINEAR", domain);
            add(zone.id, "ODD", zone.name + " DOMAIN " + String(domain) + " ODD", domain);
            add(zone.id, "EVEN", zone.name + " DOMAIN " + String(domain) + " EVEN", domain);
        }
    }

    return { entries };
}
