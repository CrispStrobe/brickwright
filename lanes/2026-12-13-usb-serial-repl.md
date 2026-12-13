# Repair SPIKE USB sessions and native serial selection

- Owner: Codex.
- Worktree: isolated checkout.
- Base: 312ba3212623f02f5ae20e22bf5d41b7f4e7ab31.
- Status: Done.
- Scope: SPIKE direct USB REPL and browser bridge replies, Pico and SPIKE native USB selection, and native serial stream decoding. Excludes firmware formats, vendored flashers, Bluetooth, and app packaging.
- Qualification: Replay split serial input, stale prompts, device selection, cancellation, and bridge replies with mocked transports and focused native unit tests.
- Evidence: 106 focused Node tests and five focused Rust tests passed. Ten regression checks failed against the previous JavaScript implementation. USB conversations used transport fixtures.
