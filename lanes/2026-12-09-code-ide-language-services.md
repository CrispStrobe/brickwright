# Code IDE language services: JavaScript console

Owner: Codex.
Status: DONE for the first IDE-03 implementation slice; hosted qualification pending.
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

## Delivered and verified

- Claim merged in [PR #2631](https://github.com/CrispStrobe/brickwright/pull/2631).
  The shared session and lazy JavaScript console provider implement completion,
  hover, signatures, outline and definition navigation. Existing packaged
  CodeMirror/Lezer dependencies supply the parser; no dependency or supplier
  pin changed.
- The provider covers ordinary lexical declarations/functions/parameters,
  bounded scope and shadowing, and explicit console/Math/input/prompt metadata.
  Owned task APIs follow the selected profile. Unsupported binding forms block
  misleading outer answers; class constructs, imported symbols and dynamic
  scopes do not acquire guessed definitions. This is declaration-based
  analysis, without general type or assignment-flow inference.
- The editor has English/German controls, automatic and Ctrl+Space completion,
  hover/keyboard symbol help, Ctrl+Shift+Space signatures, F12 definitions and
  Ctrl/Cmd+Shift+O outline navigation. Completion is an ordinary undoable edit;
  navigation preserves source, undo, Problems and paused/debug markers.
- Node 22: **252/252** focused checks passed across the new provider/session,
  real editor transactions, importer context selection, existing Problems,
  source/debug ownership and JavaScript worker contracts. The measured GUI
  dependency boundary passes; new parser tests declare their existing
  `@codemirror/lang-javascript` dependency explicitly.
- Chromium: **15/15** reproducible component checks passed, with no exceptions,
  console errors, browser warnings or webpack warnings. These include real
  delayed chunk/reply races, source identity changes on every typed edit,
  retained completion callbacks, navigation with debug/diagnostic decorations,
  cached offline operation and a 380-pixel German keyboard journey.
  Run `node scripts/verify-code-language-service-browser.mjs` after integration
  and dependency setup; the script writes its report and screenshots.
- The three new modules pass the existing ESLint rules when its node resolver
  includes `.cjs`/`.mjs`. The unchanged default resolver cannot resolve the
  already installed CodeMirror `.cjs` package entry points. No repository rule
  or configuration was changed to suppress this baseline tooling limitation.

The focused browser build loads local packaged assets and blocks external
requests. Offline replay uses already loaded chunks; fresh-launch service
worker caching, assembled-app deployment, native packages and physical devices
are separate qualification. The [roadmap](../docs/CODE-IDE-ROADMAP.md#ide-03--completion-and-navigation)
retains provider expansion and the [contract](../docs/CODE-IDE.md#language-tools-first-ide-03-provider)
records the lexical and resource limits. Landing and hosted qualification
remain with [integration PR #2609](https://github.com/CrispStrobe/brickwright/pull/2609).
