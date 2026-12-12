# Code IDE language services: Python console

Owner: Codex.
Status: Active.
Status: DONE for implementation and local qualification; stacked landing pending.
Base: `cc44183db88f62afac0d1d89e11adcac0fcd7d0f` (integration PR #2609).
Implementation branch: `feat/code-ide-python-dec9`.
Work uses a separate isolated checkout.

## Scope

- Add an on-demand Python/Skulpt provider to the existing IDE-03 boundary:
  completion, hover, signatures, outline and local definitions from the
  packaged Python parser and a verified in-app built-in catalogue.
- Select eligibility through the actual Python run profile. MicroPython,
  boards, guest interpreters and simulator-specific APIs stay separate.
- Preserve Python binding/scope semantics conservatively; imported members,
  type inference and unsupported dynamic constructs receive no guessed answers.
- Own the new `code-language-services/python.js` module, service registry,
  the importer's small `codeLanguageServiceContext` adapter, matching tracked
  GUI mirrors, focused provider/profile/editor tests, browser fixture/script,
  measured GUI-scope declarations and Code IDE plan/contract/history updates.
- Reproduce and correct the IDE-03 controlled-completion test failure observed
  in hosted debugger workflow 48353421382; include editor changes only if the
  failing behavior requires them.

## Boundaries and landing

Keep existing source identity, diagnostic ownership, undo and execution owners.
No runtime/compiler semantics, supplier pins, scheduler, firmware or unrelated
CI repairs. Respect the main-green lane's push freeze: do not push to
`integrate/main-green-20261209`. Publish a separate PR based on that branch;
land after #2609 according to the shared qualification policy.

## Qualification

Use real parser positions and editor transactions. Cover function scopes,
shadowing, comments/strings, parameter signatures and nested arguments,
unsupported bindings, profile gating, delayed loading/replies and edit/undo
invalidation. Check actual keyboard completion/navigation, preserved
breakpoints/Problems/history, loaded-assets offline use and compact German
layout in Chromium. Verify source mirrors and measured dependency scope.
Keep assembled-app, fresh-launch offline and deployment qualification explicit.

## Delivered and verified

- Claim merged in [#2635](https://github.com/CrispStrobe/brickwright/pull/2635).
  Implementation is saved independently in
  [#2636](https://github.com/CrispStrobe/brickwright/pull/2636), with checkpoint
  `5328635bd978aa7e2732d49d5ea7e4c984f86c0d` and exact local/remote tree parity.
  Current integration `3998125aec89549027dcae7b0a002c7622615fc4` was then
  merged into this candidate, preserving its C64/CPC changes without conflicts.
- All five language operations use the existing shared editor controls and
  source/request guards. Python module/function bindings, parameters, defaults,
  ordinary/starred assignment targets, loop/with/exception aliases and local
  import aliases are qualified. Reassignment withholds an earlier callable
  signature; module members and runtime values are not inferred.
- Signatures preserve keyword-only separators and default text, count nested
  arguments correctly, map keyword arguments and select the `range` overload.
  An earlier unknown `*args` expansion withholds positional parameter help
  when its position cannot be established. A length-preserving parser-input
  adapter prevents the packaged grammar's Python 2 `print` tokenizer from
  inventing a statement for Python 3 bindings; original text and offsets remain
  authoritative, including Unicode, CRLF and distinct `print`/`prInt` names.
- The provider's **26 checks** include executing all **17 catalogued built-ins**
  through the production Python worker and locked Skulpt distribution, including
  real asynchronous console input. Class bodies, comprehensions, lambdas,
  redirected/dynamic scopes and unsupported bindings remain explicit limits.
- The final combined source passed **207/207 focused tests on Node 22.23.5**,
  with zero failures or skips. This includes both providers, the real lazy
  registry, actual importer profile selection, CodeMirror/editor behavior,
  Problems, document persistence and Python execution/debug ownership. The
  measured GUI-scope gate, all three edited source mirror pairs and installed
  lock/pin verification passed. No production dependency or supplier pin changed.
- The final component build and real Chromium suite passed **25/25 checks**:
  all 15 JavaScript checks plus 10 Python journeys. These exercise delayed
  provider loading, completion/undo through controlled parent renders,
  hover/signatures, F12/outline with preserved Problems and debugger markers,
  retained/stale replies, cached-assets offline use and the 380-pixel German
  layout. Browser exceptions, console errors, browser warnings and webpack
  errors/warnings were all zero. Screenshots were visually reviewed.

The system Chromium launcher referenced a missing executable and the standard
Playwright browser download returned HTTP 403. The browser proof therefore
used the separate test-only npm package `@sparticuz/chromium@158.0.1`, observed
Chromium **158.0.8127.0**, with the unchanged harness launch options. Its npm
integrity is
`sha512-Dke+49EVhHZTFiaNV65V7+U0WCQMvQp1cDSs14zy5lSPu5hQgkv0Z13L9JOCfTKMGImHEhN9R/BlOugLE+G5Vw==`;
the extracted browser SHA-256 is
`78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121`.
The package was extracted with Node 24, and final verification ran under Node
22.23.5. This tool is not a Brickwright dependency or shipped asset.

### Reproduce the focused qualification

After the repository's normal integration and verified dependency setup, use
Node 22 and the GUI scope hook:

```sh
BW_GUI_SCOPE_LOG=artifacts/ide-python.gui-scope.tsv node \
  --import ./scripts/lib/register-gui-scope.mjs --test --test-concurrency=4 \
  test/code-language-javascript.test.mjs test/code-language-python.test.mjs \
  test/code-language-service.test.mjs test/code-language-service-profile.test.mjs \
  test/codemirror-ide.test.mjs test/codemirror-languages.test.mjs \
  test/codemirror-editor.test.mjs test/code-editor-state.test.mjs \
  test/code-problems.test.mjs test/code-problems-importer.test.mjs \
  test/python-conversion-diagnostics.test.mjs test/code-source-document.test.mjs \
  test/code-source-document-record.test.mjs test/code-source-document-bundle.test.mjs \
  test/code-execution-session.test.mjs test/python-source-debug.test.mjs
node scripts/check-gui-scope.mjs --log artifacts/ide-python.gui-scope.tsv
node scripts/verify-code-language-service-browser.mjs
```

The browser command accepts `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` for an
installed compatible Chromium. It writes its report, build result and
screenshots under `artifacts/code-language-services/`.

### Existing hosted completion failure

The older `19d930367` hosted debugger run failed the controlled-completion
case while its child process captured `console.error`, hiding the assertion.
That failure did **not** recur on the current combined source, including
Node 22.23.5, so no speculative production editor fix is claimed. The test
host now writes assertion stacks directly to stderr. A negative control fails
with the old reporter and passes with this repair; new controlled-source
coverage verifies current diagnostics, pause markers, read-only state and undo.

### Landing and remaining qualification

Keep #2636 draft while #2609's push freeze is active. After #2609 lands,
retarget #2636 to `main` and qualify the resulting head before merging.
Loaded-assets offline behavior is verified; assembled-app deployment,
fresh-launch offline caching, native packages and physical devices retain
their separate gates. The full language/runtime syntax is not validated by
lexical assistance. See the [usage and limits](../docs/CODE-IDE.md#python--skulpt-console)
and [remaining IDE stages](../docs/CODE-IDE-ROADMAP.md).
