// Runs the compiled unit tests (tsconfig.test.json -> node_modules/.cache/abe-tests) with node:test.
// Absolute file paths are passed explicitly: node --test does not resolve relative paths under dot-directories.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const testDir = path.join(root, "node_modules", ".cache", "abe-tests", "tests", "unit");

if (!fs.existsSync(testDir)) {
    console.error("[ABE] No compiled unit tests in " + testDir + " (run tsc -p tsconfig.test.json first).");
    process.exit(1);
}

const files = fs.readdirSync(testDir)
    .filter((name) => name.endsWith(".test.js"))
    .map((name) => path.join(testDir, name));

const result = spawnSync(process.execPath, ["--test", ...files], { stdio: "inherit" });
process.exit(result.status ?? 1);
