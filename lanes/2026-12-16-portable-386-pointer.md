# Ship standalone 386 PS/2 pointer input

- Owner: Codex.
- Base: 16ee671.
- Status: DONE.
- Scope: pin the independently tested 386 player pointer update and record the qualification in the emulator notes. Managed PC input and the global board pin stay in their lanes.
- Verification: five staging tests, cache-only restaging and 94 byte-for-byte package matches passed. Windowless WebKit ran the installed VGA pointer probe against the app-staged player. Hosted CI and a native app build were skipped.
