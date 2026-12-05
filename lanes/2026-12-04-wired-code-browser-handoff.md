# Wired Code examples browser handoff

- Owner: Codex Media Lab continuation
- Worktree: /private/tmp/bw-esp-wire.lr6VJ6/app
- Base: 5bb9c937f09d4e5d64eee5439c0441c309ee7bd0
- Scope: `scripts/verify-code-wired-examples.mjs` the synchronous circuit start in `runStagePseudocode` (both importer mirrors), its regression in `test/code-notices.test.mjs`, and this lane record.
- Status: CLAIM

The [production check](https://github.com/CrispStrobe/brickwright/actions/runs/47382389573/job/145221571262)
reached the ESP8266 example and timed out waiting for its LED. The same
example lit its LED in the preceding production run. The browser probe now
waits for the project title that the app sets after the example compile
completes, then starts the circuit. Its existing brightness assertion still
checks the displayed Circuit Designer board. A timeout reports the board,
LED readings and run state.
