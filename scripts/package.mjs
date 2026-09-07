import {
    cpSync,
    mkdirSync,
    readFileSync,
    rmSync,
    writeFileSync,
} from "node:fs";

const source = "./dist/ABE_Showfile";
const target = "./plugins/ABE_Showfile";

rmSync(target, {
    recursive: true,
    force: true,
});

mkdirSync(target, {
    recursive: true,
});

cpSync(source, target, {
    recursive: true,
});

// Fix MA3 plugin XML path.
// The plugin is imported from the user's plugins directory,
// therefore Path must be relative to that directory.
const xmlPath = `${target}/abe-showfile-framework.xml`;

let xml = readFileSync(xmlPath, "utf8");

xml = xml.replace(
    /Path="[^"]*"/,
    'Path="/ABE_Showfile"',
);

writeFileSync(
    xmlPath,
    xml,
    "utf8",
);

/*
 * MA3 expects a global `main` function for a library plugin
 * (<Plugin> in datapools/plugins). typescript-to-lua bundles the entry
 * and ends with `return ____entry` (a local), so the console reports
 * "no reference to main function found".
 *
 * We rewrite the tail to expose `main` as a global alias.
 */
const luaPath = `${target}/main.lua`;
let lua = readFileSync(luaPath, "utf8");

if (lua.includes("local ____entry = require")) {
    lua = lua.replace(
        /local ____entry = require\(\s*"ABE_Showfile\.plugin"\s*,\s*\.\.\.\s*\)\s*\nreturn ____entry\s*$/m,
        'local ____entry = require("ABE_Showfile.plugin", ...)\nmain = ____entry\nreturn main',
    );
    writeFileSync(luaPath, lua, "utf8");
    console.log("MA3 main() exposed (global alias added).");
} else {
    console.log("WARNING: could not locate bundle tail; main() not patched.");
}

console.log("================================");
console.log("ABE SHOWFILE PACKAGE");
console.log("Plugin packaged successfully.");
console.log("XML Path fixed: /ABE_Showfile");
console.log("================================");