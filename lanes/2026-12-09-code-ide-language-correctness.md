# Code IDE roadmap and language correctness

Owner: Codex.
Status: DONE for the first IDE-01 implementation slice; integration CI pending.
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

## Delivered and verified

- Roadmap and claim merged in [PR #2628](https://github.com/CrispStrobe/brickwright/pull/2628).
  Code checkpoint: [c9322ce](https://github.com/CrispStrobe/brickwright/commit/c9322ce004b6e098b81158ce5e8467734d3fd539).
- Added the common Pascal lexical mode, ACK BASIC alias and explicit plain-text
  fallback. Moved pseudocode Enter indentation into its language extension;
  preserved normal undo, literal paste and paired-bracket indentation.
- Node 22: 36/36 checks in `codemirror-editor`, `codemirror-ide`,
  `codemirror-languages` and `code-editor-state` passed. Tests use actual
  CodeMirror state/parsers and the rendered React wrapper, including real
  deferred language modules. Both GUI copies and measured scope edges agree.
- Chromium 158.0.8127.0: 12/12 focused shipping-component check groups passed.
  Actual pointer/keyboard input, delayed Python chunk arrival, Pascal syntax,
  source/selection/breakpoint/history preservation and cached-mode offline
  edits passed, with no browser exceptions or console errors. The pre-existing
  ASM/CARDIAC label tag warning remains in IDE-01's follow-up scope.
- A separate review caught the paired-bracket Enter case; the fix and its
  regression test passed before the code checkpoint. No production dependency
  was added. These checks do not qualify the assembled app or first-load PWA.

Landing follows the existing [integration PR #2609](https://github.com/CrispStrobe/brickwright/pull/2609).
Hosted results belong to its final combined head. The existing all-claims test
fails on five unrelated claim files already present at the base; this claim's
own shape passes. No unrelated claim or CI gate was weakened.
