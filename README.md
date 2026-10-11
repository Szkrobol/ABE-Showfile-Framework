# ABE Showfile Framework

ABE (Adaptive Busking Engine) is a grandMA3 plugin intended to generate a consistent, busking-oriented showfile structure from an existing, manually prepared patch. **Fixture patching is out of scope**: the patch is the source of truth.

## Current state

The repository contains a TypeScript → TypeScriptToLua → Lua plugin project, patch discovery and validation, configurable zones, group-building code, and preset modules for dimmer, position, beam, focus, gobo, strobe, and color-related work. The setup UI includes zone-name controls and color-appearance reference settings. These are implementation observations, not a claim that every workflow has been validated on a physical grandMA3 console.

The project is under active development. Check [docs/STATUS.md](docs/STATUS.md) before assuming a module is production-ready.

## Data flow

`grandMA3 Patch → Discovery → Validation → ABE internal model → generated groups/presets and related objects → busking`

The intended model is capability-driven: discover what each patched fixture exposes rather than assume all fixtures of a nominal type have identical attributes.

## Documentation

- [Architecture](docs/ARCHITECTURE.md) — code structure and data flow
- [Decisions](docs/DECISIONS.md) — design rules and rationale
- [Status](docs/STATUS.md) — observed implementation vs. planned/unverified work
- [Development](docs/DEVELOPMENT.md) — toolchain, build, packaging, installation and test workflow
- [AI context](docs/AI_CONTEXT.md) — compact hand-off notes for AI coding assistants

## Build

Install dependencies, then run `npm.cmd run build` and `npm.cmd run package` in Windows PowerShell. See [Development](docs/DEVELOPMENT.md) for details.

## Safety when developing

Do not patch fixtures from ABE. Do not treat historical console logs as current test results. Prefer a read-only plan/debug step before any command that changes console objects. Work on a dedicated branch and do not merge branches without the maintainer's approval.
