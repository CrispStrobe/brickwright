# Preserve compiler ownership through React's state commit

The [real Chromium job at b0dd382f](https://github.com/CrispStrobe/brickwright/actions/runs/46189885397/job/141118037096)
passed 15 focused browser cases, but the new successful Compile BASIC case
timed out. The refusal case passed. `compileCrispBasic` queued a functional
state update, then cleared `_basicCompileRequest` in `finally`; React's batched
updater therefore rejected its own valid result when it eventually ran.

The request is now released in the completion state callback, after the
queued projection update has committed. The updater checks its pending state
against a captured source/document/target/profile owner, so a queued user edit
still wins. The authored BASIC document and derived C remain separate.

The generated-browser-shell test fixture now has an explicit React-style queue
mode: updater functions receive pending state, `this.state` is published at
commit, and callbacks run afterwards. The successful compilation regression
fails against b0dd382f before this fix. Separate delayed-compiler cases cover
queued source, target, and profile changes.

Executed with Node v24.22.3:

```sh
node --test --test-reporter=tap test/crispbasic-browser-harness.test.mjs \
  test/crispbasic-compiler.test.mjs test/crispbasic-ui.test.mjs
```

**71 passed, zero failed or skipped.** [After](after.tap) and
[before](before.tap) logs preserve both observations. The source and checked-in
GUI mirror are identical. No browser predicate, timeout, compiler asset,
firmware handoff, or runtime implementation is changed by this repair.

The workspace cannot start Chromium because its managed socket policy blocks
the browser process. A new exact-head hosted browser result is still required;
the Node queue reproduction is not reported as a browser pass.
