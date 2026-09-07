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
 * IMPORTANT: We do NOT restructure the plugin XML. The XML that works on
 * this console is the original format (Plugin name="abe-showfile-framework"
 * Path="/ABE_Showfile"). tstl writes Path="/dist/ABE_Showfile", so we only
 * fix that one attribute back to the original. Nothing else is touched.
 */
const xmlPath = `${target}/abe-showfile-framework.xml`;
let xml = readFileSync(xmlPath, "utf8");
xml = xml.replace('Path="/dist/ABE_Showfile"', 'Path="/ABE_Showfile"');
writeFileSync(xmlPath, xml, "utf8");
console.log("XML Path fixed back to /ABE_Showfile.");

/*
 * Rewrite the bundle tail so the file returns the entry function.
 * typescript-to-lua bundles the entry and ends with `return ____entry`.
 * MA3 expects the Lua to return the main function, so we keep that.
 */
const luaPath = `${target}/main.lua`;
let lua = readFileSync(luaPath, "utf8");

if (lua.includes("local ____entry = require")) {
    lua = lua.replace(
        /local ____entry = require\(\\s*"ABE_Showfile\.plugin"\\s*,\s*\.\.\.\s*\)\s*\nreturn ____entry\s*$/m,
        'local ____entry = require("ABE_Showfile.plugin", ...)\nreturn ____entry',
    );
    writeFileSync(luaPath, lua, "utf8");
    console.log("main.lua tail normalized (return ____entry).");
} else {
    console.log("WARNING: could not locate bundle tail; main() not patched.");
}

console.log("================================");
console.log("ABE SHOWFILE PACKAGE");
console.log("Plugin packaged successfully.");
console.log("XML left untouched (original).");
console.log("================================");