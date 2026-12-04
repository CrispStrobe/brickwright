# Choose and verify a Brickwright test run

Use the Node version from [`.nvmrc`](../.nvmrc). Start in the repository root.
The [development guide](DEVELOPMENT.md) explains how to prepare root
dependencies and the integrated GUI.

## Run a focused check

Use a named test file when debugging a specific change. The GUI scope loader
lets imports from the owned overlay find the prepared GUI dependencies when
needed.

```sh
node --import ./scripts/lib/register-gui-scope.mjs \
  --test --test-reporter=spec test/code-example-selection-handoff.test.mjs
```

Add `--test-name-pattern` before the file name to run a matching case.
Check the output for the case you intended to run. When reporting a result,
include the file and test name or pattern.

## Choose a test set

| What you want to check | Command |
| --- | --- |
| The bounded source suite from `test/source-suite.json` | `npm run test:source` after the root dependency install |
| All regular root-level tests apart from the corpus walks | `npm run test:fast` after preparing the integrated GUI |
| The long lesson corpus walks | `npm run test:corpus` |
| The full root-level test glob | `npm test` after preparing the integrated GUI |

Use `npm run check:setup` to check the source prerequisites and
`npm run check:setup -- --integrated` to check the GUI setup as well.
The integrated GUI is normally `packages/scratch-gui`. A developer who
already has a compatible prepared GUI elsewhere can set
`BW_INTEGRATED_ROOT` for helpers and dependencies that support that override.
Owned module imports still come from the current checkout's overlay.

## Reproduce a shard and audit its results

Copy the failing run's shard index and total. Here `1/6` is an example.
Use the same revision when comparing file membership.

```sh
node scripts/list-tests.mjs fast --shard 1/6
mkdir -p test-results
BW_TEST_SHARD=1/6 npm run test:fast:shard > test-results/fast-1.tap 2>&1
```

Run the audit with the same shard and files from that run.

```sh
npm run check:test-run -- --set fast --shard 1/6 \
  --tap test-results/fast-1.tap --census test-results/fast.census.json
```

The test command reports execution failures. The audit checks that all
selected files produced test results, that the TAP summary agrees with the
outcomes, and that skips and TODOs have evidence or a documented reason.
Read both exit statuses. Keep results from repeated shards in separate files
if you need to compare them. The default `fast.census.json` is reused by each
fast run.

When a test aborts during import or creates no tests, fix its setup or first
error before investigating later failures. When the test passes but the
feature still fails in the app, reproduce the actual route and record the
machine, profile, and artifact. Use the
[browser verification reference](BROWSER-VERIFICATION.md) for editor
interaction checks that require a running app.
Use the [diagnostic log](DIAGNOSTIC-WORKFLOWS.md) to capture the app's
actions during a reproduction.
