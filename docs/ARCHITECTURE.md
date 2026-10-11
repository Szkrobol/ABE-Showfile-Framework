# Architecture

## Scope and system boundary

ABE operates on an existing grandMA3 patch. It does not create or repair the patch. The patch is the authoritative source for fixture numbers, names, object hierarchy, attributes, channel sets and available capabilities.

Target pipeline:

`Patch → patch access → discovery → validation → internal fixture model → object builders/executors → showfile`

The repository currently implements parts of this pipeline. The full intended pipeline should not be mistaken for a completed end-to-end workflow.

## Runtime and build structure

- `src/ABE_Showfile/plugin.ts` is the TypeScript plugin entry module and central orchestration/debug entry point.
- `tsconfig.json` configures TypeScriptToLua (TSTL), Lua 5.4 output, a bundle at `dist/ABE_Showfile/main.lua`, and the grandMA3 TSTL plugin.
- `scripts/package.mjs` copies the bundle into `plugins/ABE_Showfile`, adjusts the XML plugin path, and applies compatibility edits to the generated Lua entry function.
- `plugins/ABE_Showfile/main.lua` and `plugins/ABE_Showfile/abe-showfile-framework.xml` are packaged artifacts. Prefer changing TypeScript source and rebuilding rather than hand-editing generated Lua.

## Source areas observed in the repository

### Core

- `Core/Zones`: zone configuration and naming persistence.
- `Core/ConfigUI`: setup UI, callbacks, zone names and color-appearance reference settings.
- `Core/UI`: UI object types, builder and object helpers.
- `Core/Registry`: object registry helpers.

### Fixture model and discovery

- `Fixtures/Patch`: access to the grandMA3 patch, grouping fixtures, child objects and patched fixture identity.
- `Fixtures/Discovery`: walks fixture/subfixture hierarchies, records subfixture addresses and leaf status, reads available position metadata, detects capabilities and calls validation.
- `Fixtures/Capabilities`: capability and semantic-attribute discovery, including nested/hierarchical sources and strobe/shutter-related debugging.
- `Fixtures/Types`: the internal data contracts. The model includes fixture number/name/zone, subfixtures, capabilities, discovered attributes, channel count, multi-instance/hierarchy profile, and position metadata.
- `Fixtures/Validation`: validation is called by discovery; inspect its implementation before changing validation rules.

Discovery represents missing position data as nullable fields. Multi-instance and hierarchical fixture profiles are explicitly modeled; do not assume one fixture equals one controllable cell.

### Groups

- `Groups/Manager`: group-building entry point.
- `Groups/Numbers`: group numbering helpers and role constants.
- `Groups/ConfigUI`: group configuration UI.
  
Inspect these modules before extending group roles or numbering; the high-level subgroup ideas in earlier planning are not proof that every subgroup exists.

### Presets

- `Presets/Definitions` and `Presets/Numbers`: preset definitions and numbering.
- `Presets/Builder`: executes capture steps.
- `Presets/Manager`: builds and executes plans for position, dimmer and beam presets and derived global positions.
- `Presets/Position*`: position capture, geometry, resolution, calibration and engine-related helpers.
- `Presets/Dimmer`, `Beam`, `Focus`, `Gobo`, `Strobe`: separate capability/preset workflows.
- `Presets/Color.ts`: color macro generation and color appearance reference handling.

A recurring pattern is to separate planning/capture-step construction from execution. Preserve that separation for new generators so plans can be inspected before console mutation.

## Zone model and numbering

Zones are configured through `Core/Zones`; the setup UI exposes zone naming and add/remove controls. Zone ranges and names should be read from code rather than copied from historical examples. Group and preset numbering have separate helpers; color presets are a special shared/global set rather than zone-local color presets.

## Color appearance reference

The color module defines reference modes `AUTO`, `FIXTURE`, and `MANUAL`, with a GlobalVar named `ABE_ColorAppearanceReference`. The documented storage formats in source are `AUTO`, `FIXTURE:<fixtureNo>`, and `MANUAL`. Fixture RGB is read via the `ColorRGB_R/G/B` attributes and current programmer phaser values. This path inherently needs validation for color-wheel fixtures that do not expose RGB attributes; do not assume a wheel-only fixture can supply RGB appearance data.

## Entry point compatibility

grandMA3 expects the plugin component entry to return a callable entry function. The packaging script currently patches the generated Lua entry and adapts varargs for the signal table and plugin component. Keep generated Lua and XML synchronized with the build/package process.
