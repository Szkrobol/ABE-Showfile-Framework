# AI hand-off context — ABE Showfile Framework

Read this first when resuming work. Then read [Architecture](ARCHITECTURE.md), [Decisions](DECISIONS.md), [Status](STATUS.md), and [Development](DEVELOPMENT.md) as relevant.

## Mission and boundary

ABE is a grandMA3 plugin that builds an organized busking-oriented showfile structure from an existing patch. The operator patches fixtures manually; ABE must not patch fixtures. The patch is the source of truth.

Target flow: `Patch → Discovery → Validation → internal model → groups/presets/other objects → busking`. Not every stage/object type in this target flow is confirmed complete.

## Work rules

- Inspect current source and branch before making assumptions; historical chats and logs are context, not runtime evidence.
- Do not change application code during a documentation-only task.
- Prefer a dedicated feature/docs branch. Never merge working branches without explicit approval.
- Separate plan construction from command execution. Inspect commands and numbering before running mutating operations on a show.
- Keep generated Lua/XML consistent with the TypeScript build and packaging script.
- Never claim a console test passed unless a dated test result is available.
- Document uncertainty explicitly. Do not describe proposed layouts, phasers, MAtricks, sequences, or Live/Virtual busking as implemented without code evidence.

## Key implementation facts

- TypeScript source root: `src/ABE_Showfile`; central entry/orchestration: `src/ABE_Showfile/plugin.ts`.
- Build config: `tsconfig.json`; generated bundle: `dist/ABE_Showfile/main.lua`.
- Packaging script: `scripts/package.mjs`; target directory: `plugins/ABE_Showfile`.
- XML file: `plugins/ABE_Showfile/abe-showfile-framework.xml`; current XML DataVersion is 2.4.2.2 and plugin version 0.1.0.
- grandMA3 entry function must be returned as a callable function. Packaging currently patches TSTL output and adapts component varargs.
- Windows PowerShell workflow uses `npm.cmd` if `npm.ps1` is blocked.
- Zone configuration is in `Core/Zones`; setup UI is in `Core/ConfigUI`.
- Patch/discovery/model code is in `Fixtures/Patch`, `Fixtures/Discovery`, `Fixtures/Capabilities`, `Fixtures/Validation`, and `Fixtures/Types`.
- Group generation is in `Groups`; preset planning/execution is in `Presets`.
- `Presets/Color.ts` writes per-zone macro contributions to shared/global Preset 4.x objects using `/Merge`.
- Color appearance reference GlobalVar is `ABE_ColorAppearanceReference`; source supports `AUTO`, `FIXTURE:<number>`, and `MANUAL`. RGB reads use `ColorRGB_R/G/B`; wheel-only fallback remains a validation/design concern.
- Position code documents zone-specific calibration presets and derived global position presets.

## Important design rules

- Organize by fixture/capability category, with configurable zone subdivisions; do not group only by physical zone.
- Zone number blocks are shared across object pools; historical examples such as Z03 = 3000–3999 are not guaranteed current settings.
- Color presets should be global/merged, not duplicated per zone.
- Beam preset generation should be based on relevant Beam feature-group/channel data rather than broad optical-name guesses; Shutter1 was a prior requirement that needs current-code and console-test confirmation.
- RGB and color-wheel fixtures require an explicit, tested appearance strategy.

## Known unknowns / next checks

1. No clean build or grandMA3 console run was performed during the documentation review.
2. Current zone taxonomy, ranges and all generated group roles should be verified from source and an actual output.
3. Verify Beam behavior for Shutter1, prism wheels, effect wheels and rotation placeholders on representative fixtures.
4. Determine/implement/test the wheel-only color appearance fallback.
5. Confirm which MAtricks/phaser/sequence/macro/layout workflows are actually implemented end-to-end.
6. Update `STATUS.md` only with evidence from reproducible tests, not inferred success.

**Snapshot provenance:** source inspection of the repository's `main` branch on 2026-10-11. Consult GitHub for newer commits before coding.
