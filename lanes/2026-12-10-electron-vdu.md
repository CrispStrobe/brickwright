# Electron Starter display

- Owner: Codex, Electron Starter session
- Status: DONE
- Worktree: isolated electron-vdu
- Base: 7d4da0ff7fb1ea54a4aa447636ac5a015d9fc716
- Scope: the mirrored tw-pseudocode/vdu-terminal.jsx under overlay and packages, and test/crispbasic-ui.test.mjs. Preserve the pinned board decoder and the other profiles. Render MODE 1 and 9 with 32 text rows and the drawing commands used in CrispStrobe/crispbasic#156.
- Qualification: terminal tests including bounds, palette and geometry, mirror check, and English and German browser journeys using the external starter runtime.

Local results on Linux with the pinned bw-board decoder: 62 tests passed in test/crispbasic-ui.test.mjs. Both renderer copies match. The external runner check with the #156 workspace passed all 36 English and German journeys in Chromium, including 640 × 512 dimensions, nonblank lower halves, and no unsupported operations on the sampled paths. Out-of-range text, unsupported PLOT and unsupported raster actions still produce diagnostics.

CI follow-up on this branch. The same editor dependency was missing in the shared Node fixture and the generated browser shell. Both now bind the real isRetroProfile export, including the browser test's module map. All 116 UI, portable preference, conversion and browser harness tests passed locally.

The browser shell also needs the editor's CPC frame predicate for the text fallback and functional state updates for the Circuit fixture. The staged browser test now checks row 32 and the interior of a PLOT 153 circle in both enlarged modes before switching to MODE 0. PLOT 161 and GCOL 3 still exercise visible diagnostics. All 117 focused Node checks and all 17 staged Chromium tests passed with the locked compiler and a fresh interpreter build.
