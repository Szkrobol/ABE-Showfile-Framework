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

console.log("================================");
console.log("ABE SHOWFILE PACKAGE");
console.log("Plugin packaged successfully.");
console.log("XML Path fixed: /ABE_Showfile");
console.log("================================");