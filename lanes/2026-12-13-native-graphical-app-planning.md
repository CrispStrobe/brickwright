# Native graphical application compilation plan

- Owner: native application compilation planning task.
- Branch: `docs/native-graphical-app-plan-20261213`; isolated checkout.
- Base: `9ed0d10ac9735265ee9e749e81957660536ae216`.
- Status: DONE; documentation only, authorized by the repository owner.

## Scope

Trace the current MakeCode Arcade compiler, authored-source/pseudocode/Blocks
boundaries and CrispBASIC/BBCSDL application hosts. Record executable scoped
tasks for ahead-of-time graphical applications on macOS, Windows, Linux,
Android, iOS and WebAssembly. LGPL dependencies are accepted by the owner.

Owned paths: this claim, `PLAN.md`, `ROADMAP.md`,
`docs/NATIVE-APP-COMPILATION-ROADMAP.md`,
`docs/CODE-RUNTIME-AND-GAME-EXPORT.md`, `docs/LLVM-WASM-ROADMAP.md` and the
`docs/README.md` index. CrispBASIC supplier planning is coordinated separately
in its owning repository. This claim makes no compiler/runtime implementation,
supplier pin, generated mirror, workflow or platform-qualification change.

## Qualification and landing

Claim merged in [#2752](https://github.com/CrispStrobe/brickwright/pull/2752)
before the documentation update. The new roadmap records NA-00 through NA-11,
existing PXT firmware/VM/SDL boundaries, authored-source ownership, all six
platforms and the coordinated CrispBASIC CBAPP tasks. Existing plans link to
it, and the owner's LGPL acceptance resolves the older pygame policy question.

Source paths and ownership were audited and the architecture/task scope was
independently reviewed without blockers. The review's source-retention and
SDL-version clarifications and concrete replay/test anchors are incorporated.
All 32 new local links resolve against the repository tree, task IDs are
complete and ordered, and `git diff --check` passes. The diff contains only
the seven claimed Markdown paths. Follow the docs-only `[skip ci]` policy;
no compiler/runtime behavior, supplier pin, generated mirror, workflow or
platform qualification changed. Existing pending gates remain open.
