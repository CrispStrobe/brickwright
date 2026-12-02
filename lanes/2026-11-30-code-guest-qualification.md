# Code guest qualification tests

Owner: Codex, branch fix/code-guest-qualification. Status: DONE in this candidate.

Scope: existing 386 language-matrix expectations, the CrispBASIC
focused test harness, and the CP1 example-load fixture. These checks
fail before the CP/M-65 Code changes.
Production editor behavior and gallery assets are outside this scope.

Worktree: bw-code-baseline-qualification.WU0buh.
Base: 6492f9d4c594871a63e82eaccabe14b584424e38.

The clean base reproduced all six failures from the language-matrix and
CrispBASIC checks. The test-only candidate passed 85 focused tests. The
generated harness now binds the production BASIC label and checks that
removing that binding still fails. The Pico probe still verifies the actual
deploy handler and its language predicates. Hosted qualification is pending.

The CP1 fixture also failed on the clean base because it omitted the
production gallery request owner. It now executes that owner and confirms
that a revoked request publishes no CP1 source. All 90 focused tests passed.

The hosted browser fixture timed out because its rendered Compile BASIC
button referenced a missing micro:bit source-download predicate. The harness
now uses the production predicate. The focused Node tests and a CLI render of
the generated JSX pass for both the Scratch stage and micro:bit.

The next hosted run still timed out before mounting. A Node VM loaded the
browser module graph without a Node process global and reproduced the
actual failure in the RISC-V assembler route. The browser fixture now
substitutes the same compile-time property as webpack, with the endpoint
disabled for the local BASIC fixture. The graph and 20 targeted tests pass.

The subsequent hosted run mounted and passed both Compile BASIC cases.
Run BASIC still stopped at a missing diagnostic import in the test shell.
A focused test now calls the production Run handler and observes its
interpreter dispatch with the real diagnostic binding.

The retained screenshot from production run 46588228523 shows that opening the
authored BASIC listing cleared the prior document's portable mode. The test
now enables portable mode after opening the new document and checks that it
remains active before conversion. All 110 focused BASIC, Code and CP1 controls
passed locally. The rendered round trip awaits the next exact hosted run.
