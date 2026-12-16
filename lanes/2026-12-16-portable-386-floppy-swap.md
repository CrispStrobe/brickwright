# Standalone 386 live floppy swap

Status: DONE. Owner: Codex. Base: 5088e37.
Worktree: /Volumes/PortableSSD/agent-work/bw-pc-swap.pF4219/app.

Advance the standalone PC player pin after the upstream floppy swap lands.
Scope includes the portable player pin and reusable emulator operator notes.

Verification: five local staging tests passed. All 96 assets were fetched
from the immutable supplier revision, matched the installed package byte
for byte and staged again offline without a download. The installed player
passed the windowless WebKit probe. Hosted CI was skipped.
