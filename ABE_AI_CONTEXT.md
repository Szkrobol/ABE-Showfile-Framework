# ABE AI Project Context

> Living technical context for the ABE Showfile Framework. Keep this file updated when a project decision, verified MA3 behavior, architecture rule, debug result, or important implementation detail changes.
>
> This file is intentionally tracked in GitHub so future work can read it directly. It is not a substitute for inspecting current source code before modifying code.

## Project

**ABE Showfile Framework** — Adaptive Busking Engine for grandMA3.

Goal: automatically build an organized showfile structure for busking from an already-patched grandMA3 showfile.

Fixture patching is NOT an ABE goal. The existing patch is the source of truth.

Pipeline:

`grandMA3 Patch → Discovery → Validation → ABE internal model → Groups / Presets / MAtricks / Phasers / Sequences / Macros → Busking`

## Development rules

- TypeScript → TypeScriptToLua → Lua → grandMA3.
- TypeScriptToLua 1.37.1.
- TypeScript 6.0.2.
- Node 24.20.0.
- npm 11.19.0 via `npm.cmd` on Windows.
- `grandma3-types` and `grandma3-tstl-plugin` are used.
- Build: `npm.cmd run build`.
- Package: `npm.cmd run package`.
- MA3 plugin entrypoint must return the entry function:
  `local function Main(...) ... end; return Main`.
- Do NOT use a TypeScriptToLua bundle exporting `Main` as `____exports.Main`; MA3 then reports no reference to main function found.
- Before modifying code, inspect the current repository file/branch state. Do not guess current code.
- Never invent an `ABE_Debug` number. Only use a debug number verified in the current `src/ABE_Showfile/plugin.ts`.

## Repository / branch state

Repository: `Szkrobol/ABE-Showfile-Framework`

Default branch: `main`

Current working branch during Beam development: `fix/beam-preset-generator`

Current Beam branch head before merge work: `4564690c7072e9b902a3f4adbacbd7113f28f775`

At the time this context was created, Beam branch was 11 commits ahead of main and 0 behind.

## Numbering rule

ABE uses the same 1000-number zone block in every MA3 object pool.

Do NOT subdivide a zone's 1000 by object type.

Examples:
- Z01: 1001–1999
- Z02: 2001–2999
- Z03: 3001–3999
- Z04: 4001–4999
- Z05: 5001–5999
- Z06: 6001–6999

Zone names must eventually be configurable through GUI and stored in GlobalVars.

## Current fixture test patch

Known discovery set:

- Z01 Viper: 15 fixtures / 15 cells, 1001–1015, MAC Viper.
- Z02 BMFL: 20 fixtures / 20 cells, 2001–2020, BMFL Spot.
- Z03 Pointe: 10 fixtures / 10 cells, 3001–3010.
- Z04 Robin 600: 20 fixtures / 80 cells, 4001–4020, 4 cells each.
- Z05 B-EYE: 10 fixtures / 380 cells, 5001–5010, 38 cells each.
- Z06 ColorStrikeM: 12 fixtures / 540 cells, 6001–6012, 45 cells each.
- PxLIP112 has appeared as fixture 7001 in Focus-related debugging; do not assume further details without current discovery evidence.
- Earlier total: 1045 cells.

## Groups

Groups are primarily organized by fixture type, with zone concepts inside the fixture-type grouping.

Desired subgroup concepts:
- GRID — physical 3D arrangement.
- LINEAR — sequential arrangement, as symmetric as possible.
- PIXEL MASTER — main movers for pixel fixtures.
- PIXELS — pixel instances.
- SPECIAL 1 / SPECIAL 2 — empty named placeholders.
- Pixel/pattern subgroups such as Ring 1/2/3, Odd/Even, Left/Right, Up/Down, 1/3–3/3.

A previous Robin pixel-group build encountered:
`Illegal object:Fixture 4011.4`.
The build continued and later stored valid Robin pixel groups.

## Preset pool decisions

- Position = Preset 2.x.
- Gobo = Preset 3.x.
- Color = Preset 4.x.
- Beam = Preset 5.x.
- Focus = Preset 6.x.

Do not confuse Beam and Gobo numbering.

## Position — DONE / stable

`src/ABE_Showfile/Presets/Position.ts`

Position modes:
- ABSOLUTE
- ALIGN
- MAGIC
- MANUAL

Targets include:
- STRAIGHT LOW/MID/HIGH
- FAN IN LOW/MID/HIGH
- FAN OUT LOW/MID/HIGH
- CENTER LOW/MID/HIGH
- X LOW/MID/HIGH
- 3 FAN LOW/MID/HIGH
- BACKLIGHT
- BACKLIGHT 2
- SPECIAL 1
- SPECIAL 2

Position uses calibration/resolver support and Preset 2.x.

Do not revisit unless a new problem requires it.

## Gobo — current direction

`src/ABE_Showfile/Presets/Gobo.ts`

- Gobo uses Preset 3.x.
- Rotation slots:
  - STOP
  - SLOW
  - MID
  - FAST
  - SYMMETRICAL
- Gobo rotation presets are manual empty placeholders.
- Current philosophy: fixture-type-specific calibration is preferable where fixture-native ChannelSets are unreliable.

## Focus — DONE / stable

`src/ABE_Showfile/Presets/Focus.ts`

- Automatic Zoom presets: Narrow / Mid / Wide.
- Focus Ambient = empty placeholder.
- Empty Focus placeholder for every Gobo × Zoom combination.
- Zoom uses discovered ChannelSets.
- Focus placeholders are intentionally empty for manual calibration.
- Focus uses Preset 6.x.

Verified `ABE_Debug=15` previously produced:
- Viper 1001: Zoom 6.1000–1002, Ambient 6.1003, Gobo1/2/3 × Zoom 6.1004–1012.
- BMFL 2001: Zoom 6.2000–2002, Ambient 6.2003, Gobo1/2 × Zoom 6.2004–2009.
- Pointe 3001: Zoom 6.3000–3002, Ambient 6.3003, Gobo2/Gobo1 × Zoom 6.3004–3009.
- Robin 600 4001: Zoom 6.4000–4002, Ambient 6.4003.
- B-EYE 5001: Zoom 6.5000–5002, Ambient 6.5003.
- ColorStrikeM / PxLIP112: no Focus targets.
- Total operations: 41.

Do not keep returning to Focus; it is already considered done.

## Beam — current direction

`src/ABE_Showfile/Presets/Beam.ts`

Beam is Preset 5.x.

Current intended semantics:

### Automatic
- Frost: automatically generate actual ChannelSet presets when the fixture has Frost.
- Prism: automatically generate Prism OFF and actual prism selections when the fixture has a prism.

### Manual placeholders
- Iris: NEVER automatically trust fixture-native ChannelSets. Generate three empty calibration placeholders:
  - BEAM_IRIS_OPEN
  - BEAM_IRIS_MID
  - BEAM_IRIS_CLOSED
- Prism rotation is placeholder-only:
  - STOP
  - SLOW
  - MID
  - FAST
  - SYM

### Excluded from generic Beam
- Shutter1 / strobe.
- Zoom / Focus.
- Technical Effect / Rate / Speed attributes.

Shutter/Strobe belongs to the Strobe subsystem.

Current Beam definitions include:
- key
- attribute
- name
- channelSetIndex
- channelSetName
- offset
- optional valueCommand

ChannelSet discovery resolves UI channel index to the main attribute and uses numeric ChannelSet indices where appropriate.

Prism uses FixtureType.Wheels and recognizes relevant prism/open/off slots.

Important Iris decision: Iris placeholders are calibration placeholders, not automatic values.

## Verified Beam tests

Previously verified `ABE_Debug=13` was the Beam preset build execute test.

Before the Iris-placeholder change it produced:
- Viper: 10/10
- BMFL: 19/19
- Pointe: 16/16
- Total: 45 planned / 45 created / 0 failed.
- All Store Preset 5.x operations returned OK.
- Full grandMA3 TRU completed without errors.
- Preset inits made: 35.

Because Iris behavior has since changed, do NOT assume these counts are still identical. Re-run the verified debug when testing the current code.

Verified prism mapping debug:
- `ABE_Debug=14` — Prism Wheel Mapping.
- Viper Wheel E: open + 4 facet prism; rotation UI attrs included EFFECTMACRORATE / EFFECTINDEXROTATE.
- Pointe Wheel E: open + 6 facet linear prism + narrow horizontal shaping + 8 facet prism.
- BMFL: open + 6 facet linear prism + 6 facet prism.
- Prism rotation mapping is unreliable, hence manual rotation placeholders.

## Strobe — current direction

`src/ABE_Showfile/Presets/Strobe.ts`

Native strobe:
- Shutter1 open ChannelSet = OFF.
- Shutter1Strobe N = STROBE.
- Shutter1StrobeRandom N = RANDOM.

Fallback:
- Dimmer 100 = OFF.
- Phaser Dimmer 100/0 = STROBE.
- Randomized 100/0 = RANDOM.

Verified `ABE_Debug=22`:
- Viper: OFF open, STROBE Shutter1Strobe 2, RANDOM Shutter1StrobeRandom 4.
- BMFL: STROBE 2, RANDOM 7.
- Pointe: STROBE 2, RANDOM 7.
- Robin 600: STROBE 3, RANDOM 8.
- B-EYE: STROBE 2, RANDOM 6.
- ColorStrikeM / PxLIP112: fallback phaser.
- Plan complete: 21 steps.
- Rate is still to be calibrated.

## Current verified debug router

Current known debug IDs in `src/ABE_Showfile/plugin.ts`:

- 1 — discovery/debug baseline
- 2 — Dimmer preset build
- 3 — Global Position build plan
- 4 — Derived Global Position build execute
- 5 — Position Macro build
- 6 — Position Macro build
- 7 — Gobo preset build
- 8 — Gobo ChannelSet plan
- 9 — Gobo preset build execute
- 10 — Gobo rotation placeholder build
- 11 — Registry debug
- 12 — Beam preset build
- 13 — Beam preset build execute
- 14 — Prism wheel mapping
- 15 — Focus preset build
- 16 — Prism wheel mapping
- 17 — Zoom preset build execute
- 18 — Focus placeholder build execute
- 19 — Shutter discovery
- 20 — Shutter hierarchy
- 21 — Native strobe discovery
- 22 — Strobe plan
- 23 — Strobe command
- 24 — Strobe hierarchy
- 25 — Full channel hierarchy
- 26 — Advanced channel hierarchy
- 27 — Fixture/subfixture hierarchy
- 28 — Capability hierarchy
- 29 — Semantic capability
- 30 — Semantic roles
- 31 — Viper capability hierarchy

Only use IDs verified against current plugin.ts. If plugin.ts changes, refresh this section.

## Color — NEXT subsystem

Color is the next major subsystem.

Color uses Preset 4.x.

Decision: Color remains inside ABE as a modular subsystem, not a separate plugin. Suggested module:
`src/ABE_Showfile/Presets/Color.ts`

The old TSZ Color Picker is a reference for behavior, not architecture.

### TSZ Color Picker reference

Reference path:
`wiedza referencyjna z programowania ma3/Stare pluginy/TSzkrobol DEV/TSZ Color Picker/MA3 1.8`

Files:
- main.lua
- main_colorpicker.lua
- tsz color picker v2_0_0.xml

Important finding: TSZ does create macros/sequences as part of its color system.

Normal color path concept:
`Macro Color → Go Sequence → Recipe → Preset 4.x`

FX Color path:
`Macro → Copy Preset 4.<source> At Preset 4.<group.startPreset> /Overwrite → relabel target`

TSZ reads actual RGB values using:
- ColorRGB_R
- ColorRGB_G
- ColorRGB_B

It can select a group, apply a Preset 4.x, inspect programmer/phaser values and obtain RGB.

TSZ creates appearance variants:
- ALL ACTIVE
- ALL INACTIVE
- SINGLE ACTIVE
- SINGLE INACTIVE
- FX ACTIVE
- FX INACTIVE

TSZ also builds later busking functions:
- Main Color
- FX Color
- Split
- Sweep
- Fade
- Delay
- timing controls
- Layout

These later busking functions should NOT all be placed into Color.ts. ABE should keep Color Discovery/Preset generation separate from the busking UI/control layer.

### Known Color fixture evidence

ColorStrikeM 6001:
- root: Dimmer, Tilt, Control1
- Plate: Dimmer, StrobeDuration, StrobeRate, ColorMacro, ForegroundDimmer, ColorMacro2, BackgroundDimmer, Effects...
- Plate_Pixel_Group_N: Dimmer, ColorRGB_R, ColorRGB_G, ColorRGB_B

PxLIP112:
- instances include Dimmer + ColorRGB_R + ColorRGB_G + ColorRGB_B

Therefore ABE Color must be able to represent:
- RGB
- CMY
- Color Wheel
- Color Macro
- hybrid color systems
- master color vs pixel/instance color

Do not implement Color from assumptions. First inspect the current repository structure and discovery APIs, then design the model against actual current code.

## Busking / UI direction

Desired eventual busking workflow includes:
- per-main-group controls for static values such as color / position / gobo
- effects
- virtual busking
- live busking
- alternate layout view
- impact look
- copy virtual → live
- swap live / virtual
- grid color scheme similar to MBL/MA2
- main color per group
- effects color
- bump/flashy color

Layouts should be implemented later, after core presets are correct.

## Multi-instance rules / observations

Robin 600:
- 4001 = main device / pixel master.
- 4001.1, 4001.2, 4001.3 = ring cells.
- Similar structures exist for other multi-instance fixtures.

B-EYE and ColorStrikeM have many subfixtures/cells.

Do not assume a subfixture object is always addressable in the same way as a normal Fixture object. Previous error:
`Illegal object:Fixture 4011.4`

## Important historical corrections

- Gobo is Preset 3.x.
- Color is Preset 4.x.
- Beam is Preset 5.x.
- Focus is Preset 6.x.
- Zoom belongs to Focus, not Beam.
- Iris is currently manual calibration placeholders, not automatic.
- Prism and Frost are the intended automatic Beam features when the fixture actually has them.
- Shutter/Strobe is not generic Beam.
- The ABE zone numbering block is shared across object pools.

## Current status

DONE / stable:
- Discovery foundation
- Groups foundation
- Position subsystem
- Gobo core / rotation placeholders
- Focus / Zoom subsystem
- Strobe discovery / planning
- Beam subsystem is functioning enough to move forward, with Iris intentionally converted to manual calibration placeholders.

NEXT:
1. Color discovery/model.
2. Color Preset 4.x generation.
3. Later color busking layer (macros/sequences/FX/split/sweep/etc.).
4. Layouts after core preset systems are complete.

## Update policy for this file

When a new fact is verified:
1. Add the fact here.
2. Mark old behavior as historical if it changed.
3. Record the exact debug ID when applicable.
4. Record fixture-specific findings.
5. Keep architectural decisions explicit.
6. Do not claim a test result that has not actually been run.
7. If the source code contradicts this document, source code/current runtime is authoritative; update this document immediately after confirming the new behavior.


## COLOR SYSTEM — 2026-10-06

### Architecture decision: global Color Presets
Color is a global semantic Preset system, following the same principle as Position.

Important:
- Do NOT create a separate Color Preset set for each Zone.
- All Zones merge their compatible color values into the SAME global Preset 4.x objects.
- Example:
  - Z01 White → `Store Preset 4.1 /Merge`
  - Z02 White → `Store Preset 4.1 /Merge`
  - Z03 White → `Store Preset 4.1 /Merge`
- Therefore Preset 4.1 contains the White values for every compatible Zone.
- The same applies to all 18 base colors.
- Color preset numbers are semantic/global: 1..18.
- This is intentionally different from zone-local Beam/Gobo preset numbering.

### Base palette
ABE base palette mirrors the established 18-color macro:
1 White — MA
2 Scarlet — Lee
3 Red — MA
4 Surprise Peach — Lee
5 Orange — MA
6 Light Amber — Lee
7 Yellow — MA
8 Lime Green — Lee
9 Green — MA
10 Soft Green — Lee
11 Summer Blue — Lee
12 Blue — MA
13 Pale Violet — Lee
14 Violet — MA
15 Rose Pink — Lee
16 Pink — MA
17 Zircon Warm Amber 2 — Lee
18 Zircon Cool Blue 6 — Lee

### Current implementation
Color is now integrated into the existing Presets architecture:
- `src/ABE_Showfile/Presets/Color.ts`
- Color definitions live in `Presets/Definitions.ts`.
- Global Color preset numbers live in `Presets/Numbers.ts`.
- Temporary `src/ABE_Showfile/Color/` prototype files were removed.
- `plugin.ts` imports Color from `./Presets/Color`.

Current generation model:
- One generation macro is still created per Zone with color capability because each Zone must resolve `At Gel` against its own fixture set.
- This does NOT create separate Color Presets.
- Every Zone macro writes to the same global Preset 4.1..4.18 numbers using `/Merge`.
- The Zone's ALL group is the selection domain.
- Macro offset remains +50 inside the Zone's Macro block.
- Color preset labels are stored with the color name.
- Global Color Appearance numbers are currently 1..18, matching the semantic color definitions.

### Appearance reference decision
Appearance generation will use a global Color Appearance Reference configuration:
- Mode: AUTO / FIXTURE / MANUAL.
- FIXTURE mode lets the user select one concrete fixture as the RGB/reference source.
- AUTO will prefer:
  1. RGB
  2. CMY
  3. Color Wheel
  4. Gel Definition fallback
- This is necessary because Color Wheel fixtures may have no RGB channels.
- The reference fixture is a source for Appearance metadata only; it does not determine which fixture values are merged into the global Preset.
- The reference fixture is global, not one reference per Zone.

The GUI configuration for Appearance Reference is NOT implemented yet.

### Readback status
The current test implementation still performs temporary readback per Zone and takes the first successfully readable RGB result for each color. This is only a transitional test mechanism.

Do NOT treat this as final Appearance behavior.

The next Color implementation step is to replace this temporary per-Zone readback with the configured global Appearance Reference fixture and then add the AUTO fallback chain.

### MA3 reference behavior
The old TSZ Color Picker workflow remains the reference:
- Base colors are NOT hardcoded RGB values.
- Use `At Gel "Book"."Gel"`.
- Store the resulting color as Preset 4.x.
- RGB can be read from programmer attributes `ColorRGB_R`, `ColorRGB_G`, `ColorRGB_B`.
- MA3 RGB percentages (0..100) are converted to Appearance ImageR/ImageG/ImageB (0..255).
- Later busking variants (All/Single/FX Active/Inactive, Split, Sweep, Fade, Delay) remain future work.

### Debug
Existing Color debug IDs remain:
- `ABE_Debug=32` — report global Color merge plan.
- `ABE_Debug=33` — execute Color generation/readback test.

These IDs must be verified against current `plugin.ts` before use, as always.


### Color Appearance Reference — implementation update 2026-10-06

- Verified MA3 API: `GlobalVars()`, `GetVar()`, `SetVar()`, and `DelVar()` are the correct Lua variable APIs.
- Global variable used by ABE: `ABE_ColorAppearanceReference`.
- Stored values: `AUTO`, `FIXTURE:<fixture number>`, `MANUAL`.
- Added persistence helpers in `Presets/Color.ts`.
- Fixed reference-fixture lookup to use `ABEFixture.number`.
- Added Color Appearance controls to the existing ABE Config UI:
  - MODE cycles AUTO → FIXTURE → MANUAL → AUTO.
  - FIXTURE cycles through discovered color-capable fixtures.
  - SAVE persists the selected reference to GlobalVars.
- Added `ABE_Debug=34` as a read-only reference debug.
- GUI behavior has not yet been runtime-tested on the MA3 desk.
