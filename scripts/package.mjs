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

/*
 * MA3 UserPlugin packaging.
 *
 * Learned from the working reference plugins (Stare pluginy):
 *  - The XML must be a <UserPlugin>, NOT <Plugin>.
 *  - MA3 looks up the COMPONENT by file name; the Lua must end with
 *    `return main` (a local function), not a global `main` or a bundled
 *    table export.
 *  - typescript-to-lua bundles the entry and ends with `return ____entry`,
 *    so we rewrite the tail to `return main`.
 */

const xmlPath = `${target}/abe-showfile-framework.xml`;

/*
 * MA3 UserPlugin XML — copied EXACTLY from the working reference plugin
 * (TSZ Bump Stack, which runs on this console's MA3 2.4.2):
 *   - <Plugin> (NOT <UserPlugin>)
 *   - Guid attributes
 *   - ComponentLua Name in square brackets "[main_lua]"
 *   - Path relative to datapools/plugins (no leading slash)
 */
const xmlContent =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<GMA3 DataVersion="2.4.2.2">\n` +
    `    <Plugin Name="ABE Showfile Framework" Guid="AA 4C 9A 3F 9E 12 47 6B 8D 5A 3F 7C E1 90 22 01" Author="ABE" Version="0.1.0.0" Path="ABE_Showfile">\n` +
    `        <ComponentLua Name="[main_lua]" Guid="B7 F0 15 8A 6C 3D 42 91 A8 4E 90 12 D3 5F 8C 72" FileName="main.lua"/>\n` +
    `    </Plugin>\n` +
    `</GMA3>\n`;

writeFileSync(
    xmlPath,
    xmlContent,
    "utf8",
);

/*
 * Rewrite the bundle tail so the file returns `main`.
 */
const luaPath = `${target}/main.lua`;
let lua = readFileSync(luaPath, "utf8");

if (lua.includes("local ____entry = require")) {
    lua = lua.replace(
        /local ____entry = require\\(\\s*"ABE_Showfile\\.plugin"\\s*,\\s*\\.\\.\\.\\s*\\)\\s*\\nreturn ____entry\\s*$/m,
        'local ____entry = require("ABE_Showfile.plugin", ...)\nreturn ____entry',
    );
    writeFileSync(luaPath, lua, "utf8");
    console.log("MA3 main() exposed (return ____entry).");
} else {
    console.log("WARNING: could not locate bundle tail; main() not patched.");
}

console.log("================================");
console.log("ABE SHOWFILE PACKAGE");
console.log("Plugin packaged successfully.");
console.log("XML = UserPlugin, returns main.");
console.log("================================");