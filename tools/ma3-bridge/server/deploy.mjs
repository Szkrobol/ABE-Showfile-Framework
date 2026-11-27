// One-call deploy of the ABE plugin into grandMA3:
//   typecheck -> build (tstl) -> package -> verify entry contract -> backup deployed -> copy -> hash check -> ReloadUI All
// Only fixed commands are run (no user-supplied arguments, no shell). Showfile data is never touched; the only
// destructive step is replacing <datapools>/plugins/ABE_Showfile, which is backed up first and restored on failure.
import { execFile } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CONFIG } from "./bridge.mjs";
import { reloadPlugins } from "./reload.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const DEPLOY_ROOT =
    process.env.MA3_PLUGIN_DIR || "C:/ProgramData/MALightingTechnology/gma3_library/datapools/plugins";
const DEPLOY_DIR = path.join(DEPLOY_ROOT, "ABE_Showfile");
const BACKUP_ROOT = path.join(CONFIG.ipcDir, "backup");
const PACKAGED = path.join(REPO, "plugins", "ABE_Showfile");
const FILES = ["main.lua", "abe-showfile-framework.xml"];
const KEEP_BACKUPS = 10;

let running = false;

function run(file, args, timeoutMs = 240000) {
    return new Promise((resolve) => {
        execFile(
            process.execPath,
            [file, ...args],
            { cwd: REPO, timeout: timeoutMs, windowsHide: true, maxBuffer: 8 * 1024 * 1024 },
            (err, stdout, stderr) => resolve({ ok: !err, code: err?.code ?? 0, out: (stdout + stderr).trim() }),
        );
    });
}

const sha = (f) => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");
const tailText = (s, n = 25) => s.split(/\r?\n/).slice(-n).join("\n");

function verifyPackage() {
    const problems = [];
    for (const f of FILES) if (!fs.existsSync(path.join(PACKAGED, f))) problems.push(`missing ${f}`);
    if (problems.length) return problems;
    const xml = fs.readFileSync(path.join(PACKAGED, "abe-showfile-framework.xml"), "utf8");
    const lua = fs.readFileSync(path.join(PACKAGED, "main.lua"), "utf8");
    if (!xml.includes('Path="/ABE_Showfile"')) problems.push('xml Path is not "/ABE_Showfile"');
    if (!/return ____entry\.Main/.test(lua)) problems.push("main.lua does not return ____entry.Main (entry-point contract)");
    return problems;
}

/** @param {{dry_run?: boolean}} opts dry_run: stop after verifying the package, touch nothing in MA3. */
export async function deploy({ dry_run = false } = {}) {
    if (running) return { ok: false, error: "another deploy is already running" };
    running = true;
    const steps = [];
    const step = (name, ok, extra = {}) => {
        steps.push({ step: name, ok, ...extra });
        return ok;
    };
    try {
        const tsc = await run("node_modules/typescript/bin/tsc", ["--noEmit"]);
        if (!step("typecheck", tsc.ok, tsc.ok ? {} : { output: tailText(tsc.out, 40) })) return { ok: false, steps };

        const tstl = await run("node_modules/typescript-to-lua/dist/tstl.js", []);
        if (!step("build", tstl.ok, tstl.ok ? {} : { output: tailText(tstl.out, 40) })) return { ok: false, steps };

        const pkg = await run("scripts/package.mjs", []);
        if (!step("package", pkg.ok, pkg.ok ? {} : { output: tailText(pkg.out) })) return { ok: false, steps };

        const problems = verifyPackage();
        if (!step("verify_package", problems.length === 0, { problems })) return { ok: false, steps };
        const size = fs.statSync(path.join(PACKAGED, "main.lua")).size;
        steps[steps.length - 1].main_lua_bytes = size;
        if (dry_run) return { ok: true, dry_run: true, steps };

        // backup the currently deployed plugin outside the plugins path (MA3 must not load it)
        let backup = null;
        if (fs.existsSync(DEPLOY_DIR)) {
            const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\..+/, "").replace("T", "-");
            backup = path.join(BACKUP_ROOT, `ABE_Showfile-deployed-${stamp}`);
            fs.mkdirSync(backup, { recursive: true });
            fs.cpSync(DEPLOY_DIR, backup, { recursive: true });
            const old = fs.readdirSync(BACKUP_ROOT).filter((n) => n.startsWith("ABE_Showfile-deployed-")).sort();
            for (const n of old.slice(0, Math.max(0, old.length - KEEP_BACKUPS))) {
                fs.rmSync(path.join(BACKUP_ROOT, n), { recursive: true, force: true });
            }
        }
        step("backup", true, { backup });

        try {
            fs.rmSync(DEPLOY_DIR, { recursive: true, force: true });
            fs.mkdirSync(DEPLOY_DIR, { recursive: true });
            fs.cpSync(PACKAGED, DEPLOY_DIR, { recursive: true });
            const mismatched = FILES.filter((f) => sha(path.join(PACKAGED, f)) !== sha(path.join(DEPLOY_DIR, f)));
            if (mismatched.length) throw new Error("hash mismatch: " + mismatched.join(", "));
            step("copy", true, { target: DEPLOY_DIR, sha256_main_lua: sha(path.join(DEPLOY_DIR, "main.lua")).slice(0, 16) });
        } catch (e) {
            let restored = false;
            if (backup) {
                try {
                    fs.rmSync(DEPLOY_DIR, { recursive: true, force: true });
                    fs.cpSync(backup, DEPLOY_DIR, { recursive: true });
                    restored = true;
                } catch {
                    restored = false;
                }
            }
            step("copy", false, { error: String(e?.message ?? e), restored_from_backup: restored });
            return { ok: false, steps };
        }

        const reload = await reloadPlugins();
        step("reload", reload.accepted === true, {
            accepted: reload.accepted,
            verified: reload.verified,
            updated_files: reload.updated_files,
            note: reload.note,
        });
        return { ok: steps.every((s) => s.ok), steps, backup };
    } finally {
        running = false;
    }
}
