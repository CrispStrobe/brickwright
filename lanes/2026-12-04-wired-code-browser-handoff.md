# Wired Code examples browser handoff

- Owner: Codex Media Lab continuation
- Worktree: /private/tmp/bw-esp-wire.lr6VJ6/app
- Base: 5bb9c937f09d4e5d64eee5439c0441c309ee7bd0
- Scope: `scripts/verify-code-wired-examples.mjs`, the synchronous circuit start in `runStagePseudocode` (both importer mirrors), its regression in `test/code-notices.test.mjs`, and this lane record.
- Status: DONE. Hosted production qualification pending.

Code Run now arms the Designer before starting Scratch hats in the wired VM fallback. The unit regression fails when this ordering is removed and covers runs already handled by the Debugger. Replaying a late reset with the pinned circuit model and the real GPIO primitive reproduced the dark ESP8266 and ATmega328P LEDs. Arming first preserved brightness at 0.083 and 0.163 respectively.

The focused suite passed 34 tests on the integration tree, including 72 GPIO programs executed in the real Scratch VM across six circuit machines. The importer mirrors are byte-identical.
