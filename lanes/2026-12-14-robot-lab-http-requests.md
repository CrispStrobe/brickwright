# Repair Robot Lab virtual HTTP requests

- Owner: Codex.
- Worktree: isolated checkout.
- Base: 32eac6191fe46d39f997da4b4452f17344bbd19e.
- Status: Done.
- Scope: Virtual HTTP request and reply handling, virtual BLE HTTP lifecycle, and ev3dev request validation. Excludes real networks, app packaging, and guest motor semantics.
- Qualification: Replay Fetch input, cancellation, endpoint retirement and malformed device requests, then exercise the simulated routes headlessly.
- Evidence: 205 headless tests passed, including bundled ev3dev, Powered Up and BOOST programs. All 10 selected regression checks failed in the baseline replay.
