## Portable 386 WASM boot and ATA export — DONE

Owner: Codex. Base: 69ffb83. Worktree: /Volumes/PortableSSD/agent-work/bw-pc-ata-native.Yevuuv/app.
Scope: adopt the upstream portable 386 WASM boot and ATA export
release in the standalone player pin and emulator notes.
Upstream: `da4e0058a024a069aeecfa9913f4cae11af371a1`.
Five staging checks passed. All 97 pinned files matched the installed
tarball after a live GitHub fetch and offline cache reuse. The installed
player passed the windowless WebKit probe with WASM selected for ATA writes
and export. Hosted CI was skipped.
