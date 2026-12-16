# Ship standalone 386 text entry

- Owner: Codex.
- Base: e8a063a.
- Status: DONE.
- Scope: pin the standalone player with text and navigation input and record its checks. Managed machines, the global board pin, and workflow policy stay in their lanes.
- Verification: five staging tests, cache-only restaging and 96 byte-for-byte package matches passed. Windowless WebKit checked the guest scan codes and input controls in the app-staged player. Hosted CI and a native app build were skipped.
