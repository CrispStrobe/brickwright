# Code IDE Problems: source-bound build diagnostics

Owner: Codex.
Status: DONE for the first IDE-02 implementation slice; hosted qualification pending.
Base: `b6fa96fcb7b165997e9383708f1e05a023165414` (integration PR #2609).
Implementation branch: `feat/code-ide-problems-dec9`.
Work uses a separate isolated checkout.

## Scope

- A small shared diagnostic model/controller in the Code editor helpers:
  document, revision, language/profile, severity, source range and message;
  publication and navigation reject stale results.
- A keyboard-accessible Problems list and CodeMirror diagnostic decorations
  and range navigation, separate from execution-line highlighting.
- Bounded integration with existing compiler/parser error producers in
  `pseudocode-importer.jsx`; start with actual structured diagnostics or an
  explicitly supported producer format. Keep raw build output.
- Matching tracked `overlay/scratch-gui/` and `packages/scratch-gui/` files,
  focused model/editor/producer tests, a rendered browser check, measured
  GUI-scope declarations and the roadmap/history completion record.

Reuse the source-document and build ownership contracts. Preserve #2609's
machine handoffs, the wired-ROM restart lane and CrispBASIC supplier work.
No scheduler, compiler semantics, firmware, dependency pin or CI-gate repair
is claimed. No generated location is attributed to authored source without
an explicit mapping supplied by its producer.

## Qualification

A real failing build yields a clickable diagnostic on the correct source
range. Edits, document/profile changes and superseded asynchronous replies
cannot show or navigate stale results. A successful new build clears old
problems. Missing locations remain readable without inventing a line.
Exercise actual editor transactions, keyboard navigation and a browser
journey; preserve pause markers, undo history, raw output and mirror parity.
Carry the final tested slice into the existing integration PR, recording
which producers are qualified and which remain roadmap work.

## Delivered and verified

- Claim merged in [PR #2629](https://github.com/CrispStrobe/brickwright/pull/2629).
  Python → Blocks, pseudocode → Blocks and CrispBASIC compilation now publish
  source-bound diagnostics to an accessible Problems list, native CodeMirror
  lint markers and range navigation. Raw build logs remain available.
- Document/buffer identity, revision, profile and request ownership reject late
  results and stale clicks, including edit/revert during target selection.
  Diagnostic markers preserve execution highlighting, breakpoints and undo.
  Numbered BASIC uses physical line markers when exact columns are unavailable;
  generated C and other unmapped output remain readable without authored links.
- Node 22: **192/192** focused checks passed; the measured GUI-scope check passed.
  These exercise real compiler/parser failures and actual importer lifecycle,
  editor transactions, cancellation and queued React updates.
- Chromium: **10/10** focused browser checks passed with no console errors or
  warnings, including a real locked compiler failure, Problems navigation,
  keyboard access and preservation of editor/debug state.
- Declared `@codemirror/lint` 6.9.7 directly; that version was already resolved
  in the lock. No resolved dependency version or supplier pin changed.

Additional compiler/parser providers and legacy runtime error-highlight
migration remain in [IDE-02](../docs/CODE-IDE-ROADMAP.md#ide-02--problems).
These are local focused checks, not assembled-app or deployment evidence.
Landing and hosted qualification remain with
[integration PR #2609](https://github.com/CrispStrobe/brickwright/pull/2609).
