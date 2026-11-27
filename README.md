# ABE (Adaptive Busking Engine)

ABE is a grandMA3 plugin that automatically generates a consistent, busking-oriented showfile structure from an existing, manually prepared patch. 

In live concert and event lighting, stage rigs vary from venue to venue. Instead of rebuilding groups, presets, and color/beam layouts from scratch for every show, ABE inspects the patched fixtures and builds a ready-to-use control structure around them. Fixture patching is intentionally out of scope—the console's patch remains the single source of truth.

## Data Flow & Core Model

`grandMA3 Patch → Discovery → Validation → ABE Internal Model → Generated Groups, Presets & Show Objects → Busking`

The architecture is **capability-driven**: ABE dynamically discovers what attributes and capabilities each patched fixture actually exposes (e.g., color mixing type, zoom, gobo wheels, strobe channels) rather than assuming all fixtures of a nominal category behave identically.

## Current State

- **Implemented:** TypeScript → TypeScriptToLua → Lua build pipeline, patch discovery and validation engine, configurable fixture zones, group-building logic, preset modules (dimmer, position, beam, focus, gobo, strobe, color), and setup UI (zone naming and color-appearance references).
- **Status:** Under active development. Implementation observations reflect codebase state; check [`docs/STATUS.md`](docs/STATUS.md) before assuming a specific module is verified on physical grandMA3 hardware.

## Verification & Testing

Because live console environments are stateful and hard to mock completely, ABE relies on automated offline verification alongside unit tests:
- **59 unit tests** covering core logic, data transformations, and zone/preset generation.
- **1,883 automated verification checks** validating generated show structures, edge-case fixture profiles, and internal model invariants.

## Documentation

- [`Architecture`](docs/ARCHITECTURE.md) — code structure, module boundaries, and data flow
- [`Decisions`](docs/DECISIONS.md) — architectural design rules and domain rationale
- [`Status`](docs/STATUS.md) — observed implementation vs. planned/unverified hardware work
- [`Development`](docs/DEVELOPMENT.md) — toolchain, build, packaging, installation, and test workflow
- [`AI Context`](docs/AI_CONTEXT.md) — compact hand-off notes, invariants, and guardrails for AI coding agents

## Build & Packaging

Install dependencies, then run the build and packaging scripts in Windows PowerShell:

```powershell
npm.cmd install
npm.cmd run build
npm.cmd run package
