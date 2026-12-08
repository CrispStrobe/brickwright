# G-Pascal serial transfer and monitor input

- Owner: Codex
- Status: Done locally
- Base: 721391e1761f3fcffaa7643defcb3384cc6ed575
- Worktree: /tmp/bw-gpascal-serial.tpuHBy/app
- Scope: G-Pascal source validation and resident-ROM serial transfer in gpascal.js, focused protocol and guest tests and workbench roadmap receipt. Excludes debug-runner, machine launch and Code editor controls.


All 21 regressions passed with the fix and failed against the original serial
module. The pinned v4.07 ROM ran all 12 published lessons, rejected a failed
compile, recovered after Stop and reset, and completed a partially transferred
Controller listing before the next Code run. The combined suite passed 346
checks with no skips after merging the Robot Lab palette update.

`node --test test/gpascal-serial.test.mjs test/gpascal-code.test.mjs test/bw-machines.test.mjs test/code-language-profiles.test.mjs test/code-source-document-bundle.test.mjs test/pascal-p5-code.test.mjs test/machine-library-launch.test.mjs test/overlay-packages-pairs.test.mjs test/bw-sim-catalogue-retry.test.mjs test/bw-sim-thumbnail-cache.test.mjs test/robot-lab-example-preparation.test.mjs`
