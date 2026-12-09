# Code IDE Problems: source-bound build diagnostics

Owner: Codex.
Status: CLAIMED; first IDE-02 slice.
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
