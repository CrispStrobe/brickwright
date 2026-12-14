# Qualify the combined wired 386DX supplier pins

- Owner: Codex.
- Worktree: isolated app and supplier checkouts.
- Base: app main 535076e6e2937d25465b7d3c8e72ca5d3d8a1441 and integrate/wired-386dx-lessons at 9f45dc953e.
- Status: DONE on integrate/wired-386dx-lessons.
- Scope: combine the existing wired 386DX Board and Circuit UI changes with their current default branches, verify the exact package pair and adopt those pins on the existing wired lessons integration branch. Excludes native-app PR #2759 and default-branch landing of the combined app.

Board `fae044dcff0ceb6ae62a9545c3e10f293f4c3638` retains the qualified Pico 2 GPIO source and combines the wired 386DX interrupt branch. Circuit UI `b5b714f2fe5bf3c07e851b2e2d836945c7f8caea` retains the current Pico 2 language picker and keypad layout, adds the wired timer lesson, and records the exact Board package integrity. Both supplier commits are published on their integrate/wired-386dx-irq-pico2 branches.

The app manifests, lockfiles, notices and derived provenance agree with the exact pins. The package check matched 13,966 Board files and 1,551 Circuit UI files to their Git/npm-pack payloads. The GUI copies are byte-identical and resolve a single Board engine. The BIOS and demo ROM bytes did not change.

214 Board checks, 37 Circuit UI checks and 511 Brickwright app checks passed headlessly. The installed-pair test opens all three lessons and verifies memory POST 0x5A, UTF-8 COM1 echo and timer IRQ POST 0x86. A focused webpack bundle resolved and loaded both supplier chunks without warnings. The branch is ready for packaged qualification when the native integration lane selects its next candidate.
