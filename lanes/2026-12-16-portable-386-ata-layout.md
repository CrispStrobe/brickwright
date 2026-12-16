# Ship standalone 386 explicit ATA layouts

- Owner: Codex.
- Base: 6b9f0d854.
- Status: DONE.
- Scope: pin the independent 386 player with explicit ATA layout support and record validation in the emulator notes. Managed machines, wired lessons and the global board pin stay in their lanes.
- Verification: five staging tests, cache-only restaging and 95 byte-for-byte package matches passed. Windowless WebKit checked rejection of wrong geometry, export and reopen in the app-staged player. Hosted CI and a native app build were skipped.
