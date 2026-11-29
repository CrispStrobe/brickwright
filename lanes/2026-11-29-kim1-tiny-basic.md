# Tiny BASIC for KIM-1

Owner: Codex, branch `feat/kim1-tiny-basic`. Status: DONE in this candidate.
Worktree: `brickwright-retro-integration-main-reconcile-guests`.
Base: `c2eaffc2e`.

Scope covers the hosted KIM-1 Tiny BASIC entry, Controller terminal wiring,
its focused source and emulator tests, and the Media Lab roadmap. The
corresponding project is `projects/kim1-tiny-basic` in Media Lab.

The corresponding build and source are in [Media Lab #58](https://github.com/CrispStrobe/brickwright-media-lab/pull/58).
The packed binary was reproduced byte for byte with 64tass. The same
hosted bytes ran through the real Controller terminal API, including
numeric INPUT and resuming the prompt. The independent emulator proof
covers signed arithmetic, divide-by-zero recovery, LIST and RUN.
