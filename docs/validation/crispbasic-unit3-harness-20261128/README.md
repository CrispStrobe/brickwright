# Unit 3 production-source harness repair

Base: `3f1f9a41d6d986027b41bcec9eb29e55ac1d8331` (board prerequisite).
This branch changes seven test files, with no production source, vendored
CrispBASIC package, compiler lock, workflow, or corpus expectation changes.

## Hosted failure reproduced

The [integration unit 3 job](https://github.com/CrispStrobe/brickwright/actions/runs/46185877744/job/141108613680)
ran at `a8073ac67107d3ffcc15c479fb524c92832f94c9`. Its artifact
`15280722070` has SHA-256
`d82b14b27a81bc2d620649ab42c4eac132f3b89e1fe867dd8dcdc962ee7088e1`.
The relevant failures occur before their intended assertions: missing imports
in isolated fixtures, obsolete method signatures, or absent adjacent state.

## Changes

- The React CAD lifecycle fixture imports the real editor overflow stylesheet
  and admits a style element at its existing DOM/WebGL boundary double. The
  actual CAD React host, SDK documents, sessions, cancellation, save, undo and
  navigation checks remain in use.
- Both 8086 mutation fixtures symlink the real `sb3-creator-crispbasic-mode.js`
  alongside their existing real dependencies. The compiler mutations and
  refusal assertions are unchanged.
- The LabWired test executes the generalized `mirrorRunnerDisplay` method,
  extracted with the existing balanced-scope helper. It retains micro:bit
  background display, ordinary focus, and placed S040 ownership assertions.
- The DOS data-URL fixture includes the real grayscale, Pico flash, Pico source
  and uBASIC helper sources. Its raw-disk JSX capture accepts the current line
  break. The real close handler receives its controller-request ref; closing
  must also revoke that request. All ZIP, media, cancellation and cross-action
  assertions remain active.
- The lazy compiler policy captures the complete current `renderActionMenu`
  signature with the balanced-scope helper. All deferred loading, retry and
  race-safety assertions remain active.
- The S040 publication fixture executes the real `selectKim1` body against
  the fixture's actual part list and restores its temporary window. It checks
  the unchanged S040 publication counts and absence of unrelated selection
  events.

## Executed validation

Node `v24.22.3`, on 2026-11-28. React `16.14.0`, react-test-renderer `16.14.0`,
Babel core `7.26.0`, preset-react and CommonJS transform `7.25.9` match the
checked-in GUI dependency lock. `BW_INTEGRATED_ROOT` selects that isolated
dependency installation; ordinary checked-in production source is loaded.

```sh
node --import ./scripts/lib/register-gui-scope.mjs --test --test-reporter=tap \
  test/cad-tab-lifecycle.test.mjs \
  test/i8086-reach-long-classifier.test.mjs \
  test/labwired-display-dock.test.mjs \
  test/pseudocode-compiler-load-policy.test.mjs \
  test/s040-selector-publication.test.mjs \
  test/local-dos-package.test.mjs
```

**75 passed, 0 failed, 0 skipped.** See [focused.tap](focused.tap).
This is Node source/React/SDK validation, not a browser execution claim.

The commented-zero timer mutant now loads and runs the actual compiler. Its
unchanged audit stops at an independent stale corpus count (`728 !== 699`),
before the expected exact emitted-set assertion. That census is owned by the
coordinating repair; no expectation is weakened here. The failed intermediate
result is preserved in
[wait-mutant-before-census.tap](wait-mutant-before-census.tap). Rerun the same
mutant after composing the separately reviewed census repair.

No claim is made that these focused results replace the full hosted unit,
build, WASM, or production gates required for the final merged candidate.
