## Portable 386 native execution and debugger — DONE

Owner: Codex. Base: `6f7af73`. Worktree: `/Volumes/PortableSSD/agent-work/bw-pc-native.JnLuKo/app`.
Scope: standalone portable player pin and reusable emulator notes for
the upstream functional 386 native dispatch and debugger changes.
Upstream: `61dc7fd493ee0bc261ccaeb5d9f3bb176ebb28c5`.
Five staging tests passed. All 97 pinned files matched the installed
tarball after a live GitHub fetch and offline cache reuse. A windowless
WebKit probe retired the protected-mode loop with the installed WASM
and stopped before the next instruction at the newly set breakpoint.
