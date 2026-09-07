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
 * MA3 UserPlugin XML is not produced correctly by the grandma3 tstl
 * plugin (it emits a bare <Plugin>). Write the proper <UserPlugin>
 * wrapper directly.
 */
const xmlContent =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<GMA3 DataVersion="2.4.2.2">\n` +
    `    <UserPlugin Name="ABE Showfile Framework" Version="0.1.0" Author="ABE">\n` +
    `        <ComponentLua Name="Main" FileName="main.lua"/>\n` +
    `    </UserPlugin>\n` +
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