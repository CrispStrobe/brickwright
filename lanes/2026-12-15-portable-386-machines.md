# Standalone 386 player in Machines

- Owner: Codex.
- Base: 37c4bfb37.
- Status: DONE.
- Scope: pin and stage browser assets from the independent 386 package, share staging with the existing CPU runner, open the player from the general Machines dialog, and verify both paths. Own the dialog toolbar and mirror, build and integration hooks, isolated asset pins, tests, and reusable emulator note. Board pins, the wired-386 entries from #2781, and managed firmware launches stay in their lanes.
- Verification: five source tests, both cached packages verified offline, and all 93 staged 386 files matched the upstream tarball. The rendered Machines component with a fixture store passed the windowless WebKit probe for both players, 386 guest video/input/floppy capture, Back, search retention, firmware filtering and Escape. The probe supplied a timer for refresh. Full app build and installed native UI remain unverified.
