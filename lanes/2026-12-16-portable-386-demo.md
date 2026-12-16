# Ship standalone 386 demo boot

- Owner: Codex.
- Base: 4053aa0.
- Status: DONE.
- Scope: pin the independent 386 player with its built-in demo and record the qualification in the emulator notes. Managed machines, wired lessons and the global board pin stay in their lanes.
- Verification: five staging tests, cache-only restaging and 96 byte-for-byte package matches passed. Windowless WebKit checked the media-free demo, COM1 echo and reset in the app-staged player. Hosted CI and a native app build were skipped.
