# Development workflow

## Toolchain observed in repository

The project uses TypeScript compiled to Lua through TypeScriptToLua (TSTL), with grandMA3 type definitions and Lua 5.4 types.

Declared dependencies in `package.json` include:
- `typescript` (`^6.0.2`)
- `typescript-to-lua` (`^1.36.0`)
- `grandma3-types` (`^0.11.0`)
- `grandma3-tstl-plugin` (`^0.7.1`)
- `@typescript-to-lua/language-extensions`
- `lua-types`

These are package ranges; the installed/resolved versions may differ. Use the lockfile and `npm.cmd ls` to establish exact installed versions.

## Windows / PowerShell

PowerShell may block `npm.ps1` depending on execution policy. Use `npm.cmd` commands:

```powershell
npm.cmd install
npm.cmd run build
npm.cmd run package
```

For watch mode:

```powershell
npm.cmd run dev
```

The scripts in `package.json` are:
- `build`: `tstl`
- `dev`: `tstl --watch`
- `package`: build, then `node scripts/package.mjs`

## Build outputs and packaging

- TSTL bundle output: `dist/ABE_Showfile/main.lua` (configured in `tsconfig.json`).
- Packaging copies `dist/ABE_Showfile` to `plugins/ABE_Showfile`.
- The package script rewrites the XML plugin path from `/dist/ABE_Showfile` to `/ABE_Showfile`.
- The packaged XML is `plugins/ABE_Showfile/abe-showfile-framework.xml` and currently declares grandMA3 DataVersion `2.4.2.2` and plugin version `0.1.0`.

The package script removes and recreates `plugins/ABE_Showfile` before copying. Do not keep hand-maintained source files in that generated target directory unless they are intentionally regenerated or copied during packaging.

It also patches the generated `main.lua`:
- adds `...` to the generated `Main(displayHandle, argument)` signature;
- obtains signal table and plugin component from varargs at positions 3 and 4;
- includes compatibility handling if the generated entry returns a table with a `Main` property.

This behavior exists to satisfy grandMA3's plugin entry/component calling convention. Re-check it whenever changing TSTL configuration or entry exports.

## Installation

Historical install target used during development:

`C:\ProgramData\MALightingTechnology\gma3_library\datapools\plugins\ABE_Showfile\`

Copy the packaged plugin directory there according to the local grandMA3 installation/library layout. Confirm the exact target for the installed grandMA3 version and datapool. Restart/reload as required by the console, then verify the plugin is listed and callable.

## Testing checklist

1. Build and package from a clean working tree.
2. Inspect `plugins/ABE_Showfile/abe-showfile-framework.xml` and the tail/entry of `main.lua`.
3. Launch on the intended grandMA3 version; record exact version.
4. Run discovery/debug without generating objects first.
5. Validate a mixed fixture patch, including multi-instance and nested fixtures.
6. Inspect planned commands/numbers before execution.
7. Test each generator in isolation and inspect created objects in grandMA3.
8. Record console logs and exact patch composition. Do not use old logs as evidence for a new build.

No claim is made that these steps were executed as part of this documentation change.
