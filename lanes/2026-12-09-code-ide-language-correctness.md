# Code IDE roadmap and language correctness

Owner: Codex.
Status: CLAIMED; first IDE-01 slice planned.
Base: `2875c0cc98f49eb78ea8ebd094a10c4d7475838b`.
Implementation branch: `feat/code-ide-language-foundation-dec9`.
Work uses an isolated checkout.

## Scope

- The eight-task [Code IDE roadmap](../docs/CODE-IDE-ROADMAP.md), its short
  PLAN/ROADMAP indexes and the interpreter/compiled-BASIC distinction.
- IDE-01 mode selection and indentation in `codemirror-editor.jsx` and
  `codemirror-languages.js`, a new Pascal mode and any bounded editor helper
  needed by that slice, in `overlay/scratch-gui/src/lib/` and its tracked
  `packages/scratch-gui/src/lib/` mirror.
- Focused language/editor tests, a rendered editor check where needed, and
  `scripts/lib/gui-scope-allowed.json` entries for the new app-owned files.

The previous shared-IDE and source-debug branches are ancestors of main.
Preserve integration PR #2609's importer, machine handoff and debugger work,
and PR #2615's CrispBASIC supplier adoption. No importer, compiler, runtime,
firmware or dependency pin change is claimed.

## Qualification

Exercise real CodeMirror language/transaction behavior, delayed mode selection,
language-specific indentation, editing/undo and breakpoint preservation.
Keep both GUI copies identical and run the applicable source/scope checks and
CI gate. Record the implemented subset and remaining IDE-01 work; passing this
slice does not complete later roadmap tasks or qualify untested runtimes.
