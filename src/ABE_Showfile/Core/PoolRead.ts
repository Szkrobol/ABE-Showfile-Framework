/*
 * Read access to preset pools from plugin code (used by the verify checks of the sections).
 *
 * Verified on the console (2026-10-12): objects of a pool are indexed by their NUMBER (sparse), `Count()` is the pool
 * capacity (not the number of items), and children are found by scanning DataPool() children by name.
 */

export const PRESET_POOL_NAMES: { [index: string]: string } = {
    "1": "Dimmer",
    "2": "Position",
    "3": "Gobo",
    "4": "Color",
    "5": "Beam",
    "6": "Focus",
    "21": "FX Generic",
};

const MAX_POOL_SCAN = 10000;

export function FindChildByName(parent: any, name: string): any {
    if (parent === null || parent === undefined) return null;
    let i = 1;
    while (i <= 200) {
        const child: any = parent[i];
        if (child === null || child === undefined) break;
        if (String(child.name) === name) return child;
        i++;
    }
    return null;
}

export function GetPresetPool(poolIndex: number): any {
    const poolName = PRESET_POOL_NAMES[String(poolIndex)];
    if (poolName === undefined) return null;
    const pools: any = FindChildByName(DataPool(), "PresetPools");
    const found: any = FindChildByName(pools, poolName);
    if (found !== null || pools === null || pools === undefined) return found;

    /* the universal pools (21..25) may follow unused indexes (nil), which FindChildByName treats as the end */
    for (let i = 1; i <= 60; i++) {
        const child: any = pools[i];
        if (child !== null && child !== undefined && String(child.name) === poolName) return child;
    }
    return null;
}

/** number (string) -> name for every object that exists in preset pool `poolIndex` (1 = Dimmer ... 6 = Focus). */
export function ReadPresetPool(poolIndex: number): { [no: string]: string } {
    const result: { [no: string]: string } = {};
    const pool: any = GetPresetPool(poolIndex);
    if (pool === null) return result;

    let capacity = 0;
    try { capacity = Number(pool.Count(pool)); } catch (err) { capacity = 0; }
    if (capacity > MAX_POOL_SCAN) capacity = MAX_POOL_SCAN;

    for (let n = 1; n <= capacity; n++) {
        const item: any = pool[n];
        if (item !== null && item !== undefined) result[String(n)] = String(item.name);
    }

    return result;
}

/** Splits "5.1004" into { pool: 5, number: 1004 }; null when malformed. */
export function SplitPresetAddress(address: string): { pool: number; number: number } | null {
    const dot = address.indexOf(".");
    if (dot <= 0) return null;
    const pool = Number(address.substring(0, dot));
    const no = Number(address.substring(dot + 1));
    if (pool === null || no === null || pool !== pool || no !== no) return null;
    return { pool, number: no };
}
