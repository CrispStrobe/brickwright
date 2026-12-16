# Ship standalone 386 boot priority

- Owner: Codex.
- Base: 069f234.
- Status: DONE.
- Scope: pin the independent 386 player with VGA boot order and record validation in the emulator notes. Managed machines, the global board pin, and workflow policy stay in their lanes.
- Verification: five staging tests, cache-only restaging and 96 byte-for-byte package matches passed. Windowless WebKit checked both boot orders and reset in the app-staged player. Hosted CI and a native app build were skipped.
