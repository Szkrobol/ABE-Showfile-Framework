// Structural snapshot of the pools ABE writes to, and a diff between two snapshots.
// Content = pool/number/name only (see ops.snapshot in handler.lua): creation, deletion and rename are
// detected, value changes inside an object are not.
import fs from "node:fs";
import path from "node:path";
import { CONFIG, call } from "./bridge.mjs";

export const SNAP_DIR = path.join(CONFIG.ipcDir, "snapshots");

const stamp = () => new Date().toISOString().replace(/[-:]/g, "").replace(/\..+/, "").replace("T", "-");

/** Take a snapshot from MA3 and save it. */
export async function takeSnapshot(label = "") {
    const r = await call("snapshot", {}, 15000);
    if (!r.exec?.ok) return { ok: false, error: r.exec?.error ?? r.error ?? "snapshot failed", raw: r };
    const kv = r.plugin ?? {};
    const items = [];
    const containers = {};
    for (const [k, v] of Object.entries(kv)) {
        if (k.startsWith("obj.")) {
            const [container, no, ...name] = String(v).split("|");
            items.push({ container, no: Number(no), name: name.join("|") });
        } else if (k.startsWith("container.")) {
            containers[k.slice("container.".length)] = v;
        }
    }
    const snap = { taken: new Date().toISOString(), label, containers, items };
    fs.mkdirSync(SNAP_DIR, { recursive: true });
    const safe = String(label).replace(/[^\w-]/g, "").slice(0, 30);
    const file = path.join(SNAP_DIR, `snap-${stamp()}${safe ? "-" + safe : ""}.json`);
    fs.writeFileSync(file, JSON.stringify(snap, null, 1), "utf8");
    return { ok: true, file, snap };
}

export function loadSnapshot(file) {
    return JSON.parse(fs.readFileSync(file, "utf8"));
}

/** Newest snapshot files first. */
export function listSnapshots() {
    if (!fs.existsSync(SNAP_DIR)) return [];
    return fs
        .readdirSync(SNAP_DIR)
        .filter((n) => n.startsWith("snap-") && n.endsWith(".json"))
        .sort()
        .reverse()
        .map((n) => path.join(SNAP_DIR, n));
}

const key = (i) => `${i.container}|${i.no}`;

export function diffSnapshots(before, after) {
    const a = new Map(before.items.map((i) => [key(i), i]));
    const b = new Map(after.items.map((i) => [key(i), i]));
    const added = [];
    const removed = [];
    const renamed = [];
    for (const [k, i] of b) {
        if (!a.has(k)) added.push(i);
        else if (a.get(k).name !== i.name) renamed.push({ container: i.container, no: i.no, from: a.get(k).name, to: i.name });
    }
    for (const [k, i] of a) if (!b.has(k)) removed.push(i);
    const perContainer = {};
    for (const i of added) (perContainer[i.container] ??= { added: 0, removed: 0, renamed: 0 }).added++;
    for (const i of removed) (perContainer[i.container] ??= { added: 0, removed: 0, renamed: 0 }).removed++;
    for (const i of renamed) (perContainer[i.container] ??= { added: 0, removed: 0, renamed: 0 }).renamed++;
    return {
        identical: !added.length && !removed.length && !renamed.length,
        counts: { added: added.length, removed: removed.length, renamed: renamed.length },
        per_container: perContainer,
        added: added.slice(0, 100),
        removed: removed.slice(0, 100),
        renamed: renamed.slice(0, 100),
    };
}
