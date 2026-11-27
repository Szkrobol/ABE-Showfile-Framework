# Decisions and design constraints

This file records established project rules and implementation constraints. A decision being recorded does not mean every related feature is complete.

## D-001 — The existing patch is the source of truth

**Decision:** ABE does not patch fixtures. The operator patches the show manually; ABE discovers and organizes that patch.

**Why:** The framework should automate repeatable showfile preparation without taking ownership of fixture patching or inventing fixture configuration.

## D-002 — Capability-driven discovery

**Decision:** Discover fixture attributes, channel sets, hierarchy and capabilities from grandMA3 objects. Avoid assuming that a fixture's marketing category fully describes its available controls.

**Why:** Fixtures differ in attribute naming, channel functions, instances and hierarchy. The model includes semantic roles and source information to support resolution.

## D-003 — Organize primarily by fixture/use category, with zones inside it

**Decision:** Grouping should not rely exclusively on physical stage zones. A physical area can contain different fixture types; use category/capability grouping with configurable sub-zones where appropriate.

**Status:** Architectural intent. Verify exact current zone taxonomy and generated group roles in code before adding new categories.

## D-004 — Zone number blocks are shared across object pools

**Decision:** A zone's numeric block represents that zone across grandMA3 pools; do not subdivide the zone block into independent per-pool ranges. Example from earlier design: Z03 WASH RIGG uses 3000–3999 in each pool.

**Caveat:** The example is historical, not a declaration of the current configured zones or every implemented object number. Use `Core/Zones`, `Groups/Numbers`, and `Presets/Numbers` as the source of truth.

## D-005 — Zone names are configurable and persisted

**Decision:** Zone names are configurable from setup UI and persisted in GlobalVars by the zone subsystem. Keep names independent from hard-coded user-facing labels where practical.

## D-006 — Plan before execute

**Decision:** Preset workflows should construct explicit plans/capture steps and then execute them through shared builders where possible.

**Why:** Debugging and validating intended commands is safer than embedding command mutation throughout discovery code.

## D-007 — Position presets include a shared/global layer

**Observed implementation:** `Presets/Manager.ts` builds direct zone-specific position capture steps and derived global position presets. Four calibration presets (straight low/mid/high and center mid) are documented as user-maintained per-zone master-group presets; derived global positions are resolved across fixtures.

## D-008 — Color presets are globally merged, not duplicated per zone

**Decision and observed implementation:** Color macro generation writes to shared Preset 4.x objects using `/Merge`; there are deliberately no zone-local color preset numbers. Each zone contributes via its group and a generated macro. Review the current color definitions and macro commands before changing offsets.

## D-009 — Color appearance reference must support explicit modes

**Observed implementation:** The color module defines `AUTO`, `FIXTURE`, and `MANUAL` modes and stores the setting under `ABE_ColorAppearanceReference`. FIXTURE mode stores a fixture number. RGB reads target `ColorRGB_R/G/B` attributes. Wheel-only fixtures do not inherently provide those RGB values, so fallback behavior must be verified and tested before calling the feature complete.

## D-010 — grandMA3 plugin entry must return a function

**Decision:** The packaged plugin entry must return the callable entry function expected by grandMA3, rather than only exposing a module/export table.

**Observed implementation:** `scripts/package.mjs` rewrites generated Lua entry handling for a returned table containing `Main`, and adapts the generated `Main` signature to use the plugin component varargs. This is a packaging compatibility workaround; verify after TSTL or grandMA3 API changes.

## D-011 — Layout/busking concepts are not implementation claims

Live/Virtual views, Virtual → Live copy/swap, Impact Look, MA-style color coding, pixel patterns (rings, odd/even, directions, thirds), and SPECIAL subgroups are planning concepts unless a corresponding implementation is confirmed in source. Do not document them as available features without verification.
