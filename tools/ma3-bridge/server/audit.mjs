// Append-only audit trail of everything the bridge sends to MA3 (one JSON object per line).
import fs from "node:fs";
import path from "node:path";
import { CONFIG } from "./bridge.mjs";

export const AUDIT_FILE = path.join(CONFIG.ipcDir, "audit.jsonl");
const MAX_FIELD = 300;

const clip = (v) => {
    const s = typeof v === "string" ? v : JSON.stringify(v);
    return s.length > MAX_FIELD ? s.slice(0, MAX_FIELD) + `...(+${s.length - MAX_FIELD})` : s;
};

/** Last `n` audit records (parsed), oldest first. */
export function readAuditTail(n = 10) {
    try {
        const lines = fs.readFileSync(AUDIT_FILE, "utf8").split("\n").filter((l) => l.length > 0);
        return lines.slice(-n).map((l) => {
            try {
                return JSON.parse(l);
            } catch {
                return { raw: l };
            }
        });
    } catch {
        return [];
    }
}

export function audit(entry) {
    try {
        fs.mkdirSync(CONFIG.ipcDir, { recursive: true });
        const rec = { t: new Date().toISOString() };
        for (const [k, v] of Object.entries(entry)) rec[k] = v === undefined ? undefined : clip(v);
        fs.appendFileSync(AUDIT_FILE, JSON.stringify(rec) + "\n", "utf8");
    } catch {
        // auditing must never break a bridge call
    }
}
