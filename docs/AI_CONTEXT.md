# AI hand-off context — ABE Showfile Framework

Read this first when resuming work. Then consult [Architecture](ARCHITECTURE.md), [Decisions](DECISIONS.md), [Status](STATUS.md), and [Development](DEVELOPMENT.md) as needed.

## Mission and non-negotiable boundary

ABE (Adaptive Busking Engine) builds an organized, busking-oriented grandMA3 showfile structure from an existing manually patched show. **ABE must not patch fixtures. The existing patch is the source of truth.**

Target flow: `Patch → Discovery → Validation → internal model → groups/presets/other objects → busking`. This is the intended architecture, not a claim that every stage is complete end-to-end.

## Rules for AI-assisted development

- Inspect the current branch and source before editing. This file is a map, not a substitute for code review.
- Keep technical implementation documentation in this `docs/` set; keep this file concise and hand-off focused.
- Separate verified facts, historical test evidence, current implementation observations, and plans.
- Never report a grandMA3 console test or clean build as passed unless it was actually run and its evidence recorded.
- Prefer read-only discovery/planning before commands that mutate show objects. Inspect generated commands and object numbers before execution.
- Do not merge branches or make unrelated code changes during documentation-only work.
- Do not invent debug IDs. Confirm them against the current `src/ABE_Showfile/plugin.ts` before using them.
- If source code contradicts this document, current source wins; verify the discrepancy and then update the docs.
- Never add credentials, tokens, private account data, or other secrets to repository documentation.

## Code map observed during documentation review

- TypeScript source root: `src/ABE_Showfile`; orchestration/entry module: `src/ABE_Showfile/plugin.ts`.
- Build configuration: `tsconfig.json`; TSTL output: `dist/ABE_Showfile/main.lua`.
- Packaging: `scripts/package.mjs`; packaged plugin: `plugins/ABE_Showfile`.
- Zone configuration: `Core/Zones`; setup UI: `Core/ConfigUI`.
- Patch/discovery/model: `Fixtures/Patch`, `Fixtures/Discovery`, `Fixtures/Capabilities`, `Fixtures/Validation`, `Fixtures/Types`.
- Group creation: `Groups`; preset planning/execution: `Presets`.
- Color generation and appearance-reference logic: `Presets/Color.ts`; definitions and numbering are in the corresponding Presets modules.
- The package script includes compatibility edits to the generated Lua entry point. Avoid hand-editing generated Lua as the primary source of a fix.

## Toolchain and build

The repository declares TypeScript, TypeScriptToLua, `grandma3-types`, `grandma3-tstl-plugin`, Lua types, and TSTL language extensions. Check `package.json` and the lockfile for current versions.

Windows PowerShell commands:
```powershell
npm.cmd install
npm.cmd run build
npm.cmd run package
```

The `npm.cmd` form avoids environments where PowerShell blocks `npm.ps1`. The packaged grandMA3 entry must resolve to a callable entry function; the packaging script currently adapts generated entry handling. Re-check the actual generated output and test against the target console version after toolchain changes.

## Architectural decisions to preserve

- **Capability-driven discovery:** use actual patch hierarchy, attributes, channel sets, and fixture capabilities; do not infer support solely from a fixture's marketing category.
- **Fixture/use category first, zones within it:** physical areas can contain different fixture types, so do not organize only by stage location.
- **Shared zone number blocks across pools:** a zone's 1000-number block is shared across grandMA3 object pools, not split into per-pool subranges. Historical examples include Z01 1001–1999, Z02 2001–2999, Z03 3001–3999; read current ranges from source rather than assuming these examples are current configuration.
- **Configurable zone names:** setup configuration persists zone naming in GlobalVars; verify behavior in current source and runtime.
- **Plan then execute:** keep plan/capture-step construction separate from mutating execution wherever practical.
- **Preset pool semantics:** Position = Preset 2.x, Gobo = 3.x, Color = 4.x, Beam = 5.x, Focus = 6.x. Verify current number helpers before making changes.
- **Global color presets:** compatible fixtures/zones contribute to shared semantic Preset 4.x objects using merge behavior; do not create a separate color palette per zone.
- **Color appearance reference:** source defines AUTO / FIXTURE / MANUAL and GlobalVar `ABE_ColorAppearanceReference`; FIXTURE mode stores a fixture number. RGB readback uses `ColorRGB_R/G/B`. Wheel-only fixtures may not expose RGB, so appearance fallback must be explicitly verified rather than assumed.
- **Beam/Strobe separation:** historical design puts Frost and prism selection in Beam, while shutter/strobe belongs to the Strobe subsystem. Zoom/Focus belongs to Focus. Verify current code before relying on detailed mappings.
- **Manual calibration placeholders are intentional where values cannot be generalized**, including historically discussed iris and prism-rotation slots. Confirm current implementation before changing their behavior.

## Historical test context — not current proof

Earlier project notes recorded a mixed test patch with Viper, BMFL, Pointe, Robin 600, B-EYE, ColorStrikeM, and later PxLIP112. Historical discovery notes included 1,045 cells for one patch snapshot. These counts are **not a current baseline**; fixture profiles, zone taxonomy, and patch composition can change.

Earlier notes also recorded successful console checks for parts of Position, Focus, Beam, and Strobe, including a historical Beam run with 45 planned/created operations and a Strobe plan of 21 steps. Those results predate some subsequent changes and must not be presented as verification of current code. Historical debug IDs are not reliable until checked against the current `plugin.ts`.

## Known gaps to keep visible

1. No clean build or full grandMA3 end-to-end run was performed as part of the documentation review.
2. Validate discovery and group generation against mixed, nested, and multi-instance fixture profiles.
3. Test Beam mappings, shutter/strobe behavior, and manual placeholders on representative fixtures.
4. Define and test color appearance behavior for RGB/CMY, color-wheel, color-macro, and hybrid fixtures.
5. Confirm MAtricks, phasers, sequences, layouts, and Live/Virtual busking end-to-end before describing them as available.
6. Record reproducible test evidence: date, console version, patch/profile, operation, expected result, actual result, and relevant logs.

## Where to update knowledge

- Design rule/rationale → [DECISIONS.md](DECISIONS.md)
- Implementation vs. planned work and test evidence → [STATUS.md](STATUS.md)
- Code structure and flow → [ARCHITECTURE.md](ARCHITECTURE.md)
- Build/install/test procedure → [DEVELOPMENT.md](DEVELOPMENT.md)
- This file → concise AI hand-off rules, source map, critical constraints, and unresolved questions.
