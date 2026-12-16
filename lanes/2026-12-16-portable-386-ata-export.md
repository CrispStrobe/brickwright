# Ship standalone 386 ATA disk export

- Owner: Codex.
- Base: a8df938.
- Status: DONE.
- Scope: pin the independent 386 player with ATA export and record the qualification in the emulator notes. Managed machines, wired 386 lessons and the global board pin stay in their lanes.
- Verification: five staging tests, cache-only restaging and 94 byte-for-byte package matches passed. Windowless WebKit ran the busy ATA refusal and successful export probe against the app-staged player. Hosted CI and a native app build were skipped.
