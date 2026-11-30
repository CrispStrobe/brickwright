# Code guest qualification tests

Owner: Codex, branch fix/code-guest-qualification. Status: DONE in this candidate.

Scope: existing 386 language-matrix expectations and the CrispBASIC
focused test harness, which fail before the CP/M-65 Code changes.
Production editor behavior and gallery assets are outside this scope.

Worktree: bw-code-baseline-qualification.WU0buh.
Base: 6492f9d4c594871a63e82eaccabe14b584424e38.

The clean base reproduced all six failures from the language-matrix and
CrispBASIC checks. The test-only candidate passed 85 focused tests. The
generated harness now binds the production BASIC label and checks that
removing that binding still fails. The Pico probe still verifies the actual
deploy handler and its language predicates. Hosted qualification is pending.
