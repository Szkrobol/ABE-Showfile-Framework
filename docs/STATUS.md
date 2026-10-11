# Implementation status

**Status snapshot:** Based on a source inspection of the repository's `main` branch on 2026-10-11. This is a code-presence assessment, not a successful grandMA3 console test report.

Status labels:
- **Implemented in source** — relevant code exists.
- **Partial / needs validation** — code exists but coverage or runtime behavior is not established here.
- **Planned / unverified** — discussed as a goal, but not confirmed as working from the inspected source.

## Module inventory

| Area | Evidence in source | Assessment |
|---|---|---|
| TypeScript → Lua build | `package.json`, `tsconfig.json`, `scripts/package.mjs` | Implemented in source; actual build not run in this review |
| Plugin entry/package compatibility | packaging rewrite and packaged XML | Implemented in source; console launch still needs verification |
| Patch access and discovery | `Fixtures/Patch.ts`, `Fixtures/Discovery.ts` | Implemented in source; fixture-library coverage needs tests |
| Validation | discovery imports and calls `ValidateDiscovery` | Implemented in source; validation criteria/results need review |
| Fixture/subfixture model | `Fixtures/Types.ts`, discovery traversal/profile | Implemented in source; hierarchy edge cases need tests |
| Capability/semantic model | `Fixtures/Capabilities`, types | Partial / needs fixture-by-fixture validation |
| Configurable zones | `Core/Zones`, `Core/ConfigUI.ts` | Implemented in source; persistence and add/remove edge cases need runtime tests |
| Group generation | `Groups/Manager.ts`, group numbering/config modules | Implemented in source; exact roles and generated output need validation |
| Dimmer presets | `Presets/Dimmer.ts`, manager/executor | Implemented in source; console output needs validation |
| Position presets | position modules and `Presets/Manager.ts` | Implemented in source, including global derived-position plan; real fixture calibration/quality needs testing |
| Beam presets | `Presets/Beam.ts`, manager/executor | Partial / needs validation on diverse fixtures and channel hierarchies |
| Focus presets | `Presets/Focus.ts` and plugin orchestration imports | Code present; coverage/output not verified |
| Gobo and rotation presets | `Presets/Gobo.ts` and plugin orchestration imports | Code present; fixture wheel mapping and output not verified |
| Strobe/shutter discovery | capability types and strobe modules/debug routines | Partial / needs validation; native strobe and shutter paths are complex |
| Shared color preset generation | `Presets/Color.ts` | Implemented in source as per-zone macro contributions merged into global Preset 4.x; console execution not verified here |
| Color appearance reference setup | config UI and color module | Implemented in source with AUTO/FIXTURE/MANUAL settings; RGB and wheel-only behavior needs validation |
| MAtricks, phasers, sequences, busking layouts | No end-to-end implementation confirmed by this inspection | Planned / unverified; do not promise as current functionality |

## Known development emphasis

Recent commit history on the repository includes work on Color Appearance Reference modes, setup controls, persistence/debug, and documenting the reference implementation. This shows active implementation, but commit messages are not evidence of a successful console test.

Earlier Beam work aimed to derive preset candidates from Beam feature-group attributes and include Shutter1. Verify the exact current selection/filtering rules in `Presets/Beam.ts` and test against fixtures with different channel functions. Do not treat old debug logs or historic fixture counts as current baseline metrics.

## Priority follow-up checks

1. Run a clean dependency install, build, and package; inspect the generated entry function and XML path.
2. Test plugin launch on the target grandMA3 version and confirm GlobalVars persistence.
3. Capture a reproducible discovery/validation report for a known patch, including total fixtures, subfixtures, and validation warnings.
4. Exercise group generation on a mixed patch and inspect numbering collisions.
5. Test position, dimmer, beam, focus, gobo, strobe and color generators independently, starting with a plan/debug mode before execution.
6. Validate color appearance generation in AUTO, FIXTURE and MANUAL modes on both RGB-capable and color-wheel-only fixtures. Define and test the wheel-only fallback.
7. Update this file with dated evidence after each actual console test; record console version, patch/fixture profiles, expected result, actual result and logs.
