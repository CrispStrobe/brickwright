# Ship standalone 386 COM1 input

- Owner: Codex.
- Base: 3205239.
- Status: DONE.
- Scope: advance the independent 386 player pin after the upstream COM1 input checks and record browser qualification. Managed machine, global board pin, and build-policy work stay in their lanes.
- Verification: five staging tests, cache-only restaging and 93 byte-for-byte package matches passed. Windowless WebKit ran the installed COM1 probe against the app-staged player. Hosted CI and a native app build were skipped.
