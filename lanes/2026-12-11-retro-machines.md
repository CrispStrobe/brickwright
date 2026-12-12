# Retro machines: simulated CPC 6128 and C64 with open ROMs

- Owner: Claude
- Status: Checkpoint 2026-12-11. Handoff in [docs/RETRO-MACHINES.md](../docs/RETRO-MACHINES.md)
- Branch / PR: feat/retro-followups (#2647, contains #2641 and #2638); #2639 to rebase or close
- Scope: `overlay/scratch-gui/src/lib/retro-chips.js` and its `packages/` twin, the `cpc6128`/`c64` devices and profiles,
  the Controller machine faces (`controller-machine-faces.js`, `screen-session.js`), `static/{chips,cpc-open,c64-open}`,
  `scripts/vendor-retro-machines.mjs`, `test/retro-chips.test.mjs`, `test/controller-screen-faces.test.mjs`.
- Excludes: Electron starter gallery and runtime lanes (#2646, #2666–#2668), Code IDE, CrispBASIC WASM runtime.
- Upstream sources: CrispStrobe/chips (`bw-web`), open-cpc-firmware, crispbasic (`rom/cpc`, `compact/`),
  Pascuals-BASIC, Pascual_DOS-1541.

Next tasks with definitions of done: T-B1 to T-B10 in [docs/RETRO-MACHINES.md](../docs/RETRO-MACHINES.md#3-tasks).
