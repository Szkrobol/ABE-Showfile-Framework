// Regression summary: typecheck + unit tests (run here) and the LAST Verify All result found in the MA3 System Monitor log.
// Read-only for MA3: Verify All itself is started separately (ABE_Debug=41 / ma3_run_test mode=41); this script only reads its result.
// Usage: node scripts/regression.mjs [--skip-build]   -> writes docs/REGRESSION_LAST.md
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SYSMON = "C:\\ProgramData\\ABE_MA3_Bridge\\sysmon.log";
const npm = process.platform === "win32" ? "npm.cmd" : "npm";

function run(args) {
    const r = spawnSync(npm, args, { cwd: root, encoding: "utf8", shell: process.platform === "win32" });
    return { ok: r.status === 0, out: String(r.stdout || "") + String(r.stderr || "") };
}

const typecheck = run(["run", "typecheck"]);
const tests = run(["run", "test"]);
const pass = /(?:# |ℹ )pass (\d+)/.exec(tests.out);
const fail = /(?:# |ℹ )fail (\d+)/.exec(tests.out);

let verify = "brak pliku sysmon.log (MA3 nie uruchomione / listener wyłączony)";
const failedSections = [];
if (fs.existsSync(SYSMON)) {
    const lines = fs.readFileSync(SYSMON, "utf8").split(/\r?\n/);
    let last = -1;
    for (let i = lines.length - 1; i >= 0; i--) {
        if (/\[ABE\] VERIFY: (PASS|FAIL) passed=\d+ failed=\d+/.test(lines[i])) { last = i; break; }
    }
    if (last < 0) verify = "w sysmon.log nie ma linii `VERIFY: PASS|FAIL` (Verify All nie był uruchamiany od startu MA3)";
    else {
        verify = lines[last].replace(/^.*\[ABE\] /, "");
        const stamp = /^\S+/.exec(lines[last]);
        verify += " (czas od startu MA3: " + (stamp ? stamp[0] : "?") + ")";
        for (let i = last - 1; i >= 0 && i > last - 3000; i--) {
            if (/\[ABE\] VERIFY ALL/.test(lines[i])) break;
            const m = /\[ABE\] VERIFY (.+?) -> passed=(\d+) failed=([1-9]\d*)/.exec(lines[i]);
            if (m) failedSections.push(m[1] + ": failed=" + m[3]);
        }
    }
}

const md = [
    "# Ostatnia regresja",
    "",
    "Wygenerowano `node scripts/regression.mjs` (" + new Date().toISOString() + ").",
    "",
    "- Typecheck: " + (typecheck.ok ? "OK" : "BŁĄD"),
    "- Testy jednostkowe: " + (tests.ok ? "OK" : "BŁĄD") + " (pass=" + (pass ? pass[1] : "?") + ", fail=" + (fail ? fail[1] : "?") + ")",
    "- Verify All (ostatni wynik z System Monitor): " + verify,
    "",
];
if (failedSections.length > 0) {
    md.push("Sekcje z failed>0 w ostatnim Verify All:", "");
    for (const s of failedSections.reverse()) md.push("- " + s);
    md.push("");
}
md.push("Uwaga: Verify All jest uruchamiany osobno (mode 41); skrypt tylko czyta jego ostatni wynik, więc może być starszy niż bieżący kod.", "");
fs.writeFileSync(path.join(root, "docs", "REGRESSION_LAST.md"), md.join("\n"), "utf8");
console.log(md.join("\n"));
process.exit(typecheck.ok && tests.ok ? 0 : 1);
