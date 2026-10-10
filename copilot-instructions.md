# Copilot instructions

- ABE is a grandMA3 plugin written in TypeScript and compiled to Lua with TypeScriptToLua. The entry point is `src/ABE_Showfile/plugin.ts`.
- `npm run build` compiles the project. `npm run package` rebuilds, then deletes and recreates `plugins/ABE_Showfile` from generated output. Do not run packaging without explicit user approval.
- Never run build, packaging, deployment, Git mutation, or other potentially destructive commands without explicit user approval. Do not overwrite, discard, stage, unstage, commit, or revert user changes.
- Treat generated Lua as output, not the primary place to fix behavior. Investigate and fix TypeScript source unless the user explicitly requests otherwise.
- Preserve the plugin entry-point contract: the generated grandMA3 Lua must ultimately return the plugin entry function correctly. A previous implementation caused “no reference to main function found”; do not casually change `export` or entry-point handling.
- The manually patched grandMA3 showfile is the source of truth for fixture patching. Discover and validate the existing patch; do not create or replace it.
- Preserve the existing architecture and modularity. Before modifying implementation files, inspect the relevant code and explain the planned changes.
- Do not invent grandMA3 API behavior. Separate verified behavior from assumptions and propose safe tests when uncertain.
- Work incrementally: make one focused change at a time, inspect diffs, and report files changed, checks performed, and remaining risks.
