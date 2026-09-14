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

const xmlPath = `${target}/abe-showfile-framework.xml`;
let xml = readFileSync(xmlPath, "utf8");
xml = xml.replace('Path="/dist/ABE_Showfile"', 'Path="/ABE_Showfile"');
writeFileSync(xmlPath, xml, "utf8");

const luaPath = `${target}/main.lua`;
let lua = readFileSync(luaPath, "utf8");

/*
 * TSTL generates Main(displayHandle, argument). grandMA3 supplies the
 * plugin/component context through the component varargs. Make those
 * varargs available and use the documented positions:
 *   select(3, ...) -> signal table
 *   select(4, ...) -> component handle
 */
lua = lua.replace(
    'local function Main(displayHandle, argument)\n',
    'local function Main(displayHandle, argument, ...)\n',
);
lua = lua.replace(
    'local signalTable = {}\n    local pluginComponent = CurrentPlugin()\n',
    'local signalTable = select(3, ...)\n    local pluginComponent = select(4, ...)\n',
);

/*
 * Compatibility guard for bundles generated before export = [Main].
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
}

writeFileSync(luaPath, lua, "utf8");

console.log("================================");
console.log("ABE SHOWFILE PACKAGE");
console.log("Plugin packaged successfully.");
console.log("================================");
