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
 * grandMA3 plugin context is passed through the component varargs:
 *   select(1, ...) = plugin name
 *   select(2, ...) = component name
 *   select(3, ...) = signal table
 *   select(4, ...) = component handle
 *
 * TSTL normally emits Main(displayHandle, argument). Our Main also needs
 * access to the MA3 plugin context for UI callbacks, so normalize the
 * generated function signature and context access at the final bundle
 * boundary.
 */
const luaPath = `${target}/main.lua`;
let lua = readFileSync(luaPath, "utf8");

const mainContext = /local function Main\(displayHandle, argument\)\s*\n([\s\S]*?)\n\s*local discovery = DiscoverPatch\(\)/m;
if (mainContext.test(lua)) {
    lua = lua.replace(
        mainContext,
        'local function Main(displayHandle, argument, ...)\n' +
        '    Echo(": =======================================")\n' +
        '    Echo(": ABE SHOWFILE")\n' +
        '    Echo(": =======================================")\n\n' +
        '    local signalTable = select(3, ...)\n' +
        '    local pluginComponent = select(4, ...)\n' +
        '    SetupConfigCallbacks(signalTable, pluginComponent)\n' +
        '    SetupGroupConfigCallbacks(signalTable, pluginComponent)\n\n' +
        '    local discovery = DiscoverPatch()',
    );
    writeFileSync(luaPath, lua, "utf8");
    console.log("main.lua plugin context normalized (select(3/4, ...)).");
} else {
    console.log("WARNING: could not locate Main context block.");
}

/*
 * grandMA3 expects the first return value of the ComponentLua file to be
 * the plugin Main function. With the TSTL plugin export syntax this should
 * already be a function. Keep this normalization as a compatibility guard
 * for older generated bundles that still expose { Main = Main }.
 */
const entryTail = /local ____entry = require\("ABE_Showfile\.plugin", \.\.\.\)\s*\nreturn ____entry\s*$/m;

if (entryTail.test(lua)) {
    lua = lua.replace(
        entryTail,
        'local ____entry = require("ABE_Showfile.plugin", ...)\n' +
        'if type(____entry) == "table" and ____entry.Main ~= nil then\n' +
        '    return ____entry.Main\n' +
        'end\n' +
        'return ____entry',
    );
    writeFileSync(luaPath, lua, "utf8");
    console.log("main.lua entry normalized (table.Main -> Main when needed).");
} else {
    console.log("WARNING: could not locate final bundle entry tail.");
}

console.log("================================");
console.log("ABE SHOWFILE PACKAGE");
console.log("Plugin packaged successfully.");
console.log("XML left untouched (original).");
console.log("================================");
