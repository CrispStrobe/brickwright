# Native Bluetooth reconnect test

Owner: Codex Media Lab continuation. Worktree: /tmp/bw-lego-reconnect-gate.YABOsj/app.
Base: 76aa71b9cdc783be31d281417934ff70fed358b5. Branch: fix/native-reconnect-fixture-dec7. Status: DONE candidate.

Scope: replace the stale LEGO reconnect source assertion in
test/native-bluetooth.test.mjs with a behavioral check of the shipped
extension's connect and retirement path. No product, extension pin or
workflow changes. The test is blocking the Spectrum Machines integration.

All 212 tests in test/native-bluetooth.test.mjs passed on Node 22.23.5.
The previous assertion failed on the shipped Powered Up connect method.
Both deliberate regressions failed the replacement: ignoring a change of
transport, and starting the next scan before disconnect settles. No
browser, Bluetooth radio or bridge service was required.
