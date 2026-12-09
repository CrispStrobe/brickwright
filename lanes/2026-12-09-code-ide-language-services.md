# Code IDE language services: JavaScript console

Owner: Codex.
Status: CLAIMED.
Base: `c68fbb64ff4957a2f0e9750de87a30c9988bd375` (integration PR #2609).
Implementation branch: `feat/code-ide-language-services-dec9`.
Work uses a separate isolated checkout.

## Scope

- A shared, capability-declared language-service interface for completion,
  hover/signatures, outline and go-to-definition, with lazy providers and
  source/revision/profile/request ownership.
- The first offline provider: JavaScript console, reusing the packaged parser
  for local symbols and an explicit catalogue of supported console APIs.
  Suggestions follow the selected runtime; simulator and guest APIs are not
  inferred from the JavaScript label.
- CodeMirror integration and keyboard-accessible outline/navigation controls;
  minimal source/profile plumbing in `pseudocode-importer.jsx`.
- Matching tracked `overlay/scratch-gui/` and `packages/scratch-gui/` files,
  focused service/editor/importer tests, rendered browser qualification,
  measured GUI-scope declarations and Code IDE roadmap/history updates.

Preserve the execution owners, IDE-01 language modes and IDE-02 diagnostics.
No compiler/runtime semantics, supplier pins, scheduler, firmware or unrelated
integration fixes are claimed. Keep supplier #2615's helper changes intact.
Fold the verified implementation into integration PR #2609.

## Qualification

Exercise real parser positions, local scopes and shadowing, ignored comments
and strings, nested call signatures, selected-runtime API filtering and
explicit unavailable capabilities. Late loads/results, edits including undo,
source/profile replacement and hidden/unmounted editors must not revive stale
completion, hover or navigation. Verify actual editor transactions, keyboard
access, offline operation with packaged assets, responsive layout, preserved
undo/breakpoints/diagnostics and mirror parity. Record the first provider's
supported syntax and remaining limitations without implying a full type checker.
