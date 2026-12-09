# ABE (Adaptive Busking Engine)

ABE is a grandMA3 plugin that generates and maintains the structure of a showfile for an existing, manually patched lighting rig: groups, presets (dimmer, colour, position, gobo, beam, focus/zoom), position macros and an object registry. It also builds the busking layer on top of them: a configurable colour palette and picker, dimmer, colour and movement effects, operator layouts and a preselect mode. Generated objects can be verified from the console; see the status section for what has been checked on a real system.

The plugin is written in **TypeScript** and compiled to Lua with [TypeScriptToLua](https://typescripttolua.github.io/). It runs inside grandMA3 (onPC or console).

## Design principles

- **The patch is the source of truth.** ABE never creates or replaces the fixture patch. It discovers the patch made by the operator, validates it and builds objects on top of it.
- **Capability-driven.** Fixture attributes, channel sets and hierarchy are read from grandMA3 objects instead of being assumed from a fixture's category.
- **Plan, then execute.** Presets are described as explicit capture plans (selection → value → store → clear) and run through one shared builder, which makes the generated commands easy to inspect and test.
- **Idempotent and verifiable.** A second run produces an empty diff; a *Verify All* mode checks the generated objects against the object registry.

## Pipeline

```
grandMA3 patch → discovery → validation → sections (plan / run / verify) → presets & groups → object registry
```

Source layout (`src/ABE_Showfile/`): `Core/` (zones, registry, numbering), `Fixtures/` (discovery, capability model, validation), `Groups/`, `Presets/`, `Sections/`, `UI/`, `Debug/`. The entry point is `plugin.ts`.

## Status

Work in progress (version `0.1.0`). The project was started on grandMA3 2.4.2.2; later console checks were made on onPC 2.5.1.1, while `package.json` and the plugin XML still declare 2.4.2.2. Several features (preselect, movement effects, newer layouts) have not yet been confirmed on real fixtures. See [`docs/CURRENT_STATUS.md`](docs/CURRENT_STATUS.md) for what is verified on a real grandMA3 and what is still open. Statements in the docs are tagged `[FAKT]` (confirmed), `[HIPOTEZA]` (unverified) or `[TEST]` (needs a check on the console).

## Tests

```powershell
npm.cmd run typecheck   # tsc --noEmit
npm.cmd run test        # unit tests of the pure logic (node:test)
```

`npm run test` reports **142 passing tests, 0 failures** (stan 2026-12-09, Node 24). Checks that need a running grandMA3 (Build All / Verify All) are described in [`docs/BUILD_AND_TEST.md`](docs/BUILD_AND_TEST.md); they cannot be run without the console.

## Build and packaging

```powershell
npm.cmd install
npm.cmd run build      # TypeScript -> Lua (dist/)
npm.cmd run package    # rebuilds and recreates plugins/ABE_Showfile
```

`npm run package` deletes and recreates `plugins/ABE_Showfile/`. The generated Lua is output, not source: fix behaviour in the TypeScript. Details, including the plugin entry-point contract (`export = [Main]` plus the wrapper in `scripts/package.mjs`), are in [`docs/BUILD_AND_TEST.md`](docs/BUILD_AND_TEST.md) and [`docs/DECISIONS.md`](docs/DECISIONS.md).

## Documentation

Most of the project documentation is written in Polish.

| File | Content |
|---|---|
| [`docs/PROJECT_OVERVIEW.md`](docs/PROJECT_OVERVIEW.md) | goal, architecture, numbering of zones, groups and presets |
| [`docs/CURRENT_STATUS.md`](docs/CURRENT_STATUS.md) | what works, what is unfinished, known problems |
| [`docs/DECISIONS.md`](docs/DECISIONS.md) | confirmed design decisions (see also [`docs/DECISIONS_ARCHITECTURE.md`](docs/DECISIONS_ARCHITECTURE.md)) |
| [`docs/BUILD_AND_TEST.md`](docs/BUILD_AND_TEST.md) | build, packaging, debug modes |
| [`docs/GRANDMA3_REFERENCE.md`](docs/GRANDMA3_REFERENCE.md) | verified grandMA3 API behaviour and Lua/TSTL pitfalls |
| [`docs/REQUIREMENTS.md`](docs/REQUIREMENTS.md), [`docs/TASKS.md`](docs/TASKS.md) | requirements and task queue (finished early tasks: [`docs/TASKS-archive.md`](docs/TASKS-archive.md)) |
| [`docs/USER_GUIDE.md`](docs/USER_GUIDE.md) | short operator guide: building, layouts, preselect, fade |
| [`docs/NUMBERING_CHECK.md`](docs/NUMBERING_CHECK.md), [`docs/ICONS.md`](docs/ICONS.md) | object numbering check, icon map |
| [`docs/REVIEW_2026-11-06.md`](docs/REVIEW_2026-11-06.md) | code review notes and open findings |
| [`docs/EFFECTS_DESIGN.md`](docs/EFFECTS_DESIGN.md) | design of colour and movement effects |

`tools/ma3-bridge/` contains a small development bridge (MCP server plus Lua handler) used to deploy the plugin to a running grandMA3 and read its state.
