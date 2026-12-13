# Adopt the existing BASIC browser harness repair

- Owner: Codex native application contracts integration task.
- Branch: `feat/native-app-contracts`; isolated checkout `/tmp/brickwright-na-work`.
- Base: `d49582a`.
- Status: CLAIMED.
- Scope: the concrete PicoBB browser qualification failure on PR #2759, after all 70 emulator tests passed. Adopt and review the already published harness and regression repair from PR #2747 (`8d1cbf6f467376a3d15caa97ce16627536213d10`), preserving production route bindings and imports in the generated BASIC test shell. Also adopt that same branch's Pico browser audio observation-order fix: start sampling before the short note can end, retaining the existing amplitude threshold, note text and timeout.
- Paths: `scripts/lib/crispbasic-editor-harness.mjs`, `test/crispbasic-browser-harness.test.mjs`, `scripts/verify-electron-pico.mjs`, the existing source-suite registration if required, and this claim.
- Coordination: this is integration reuse of the existing TFT lane's repair, not a second implementation. PR #2747 retains ownership of its supplier pins, provenance, DOS qualification and other pending changes. No production Code component or runtime behavior is changed by this repair.
- Qualification: execute the actual generated route bindings for BBC, PicoBB, SDL Stage and PyBadge; prove removal of the SDL declaration reproduces the observed ReferenceError; run the focused browser-harness checks and the exact-head hosted qualification.
