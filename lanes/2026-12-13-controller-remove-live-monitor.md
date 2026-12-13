# Remove a live Controller monitor in Play

- Owner: Codex
- Status: Done
- Base: 3ef565e0fec3008db681020c17cbe8af43cfa05e
- Worktree: /Users/christianstrobele/code/local/bw-monitor-remove.WqLVcG/app
- Scope: mirrored VGA monitor removal in the Controller view and GUI, header action, mirrors and focused tests. Code-owned CPC and C64 screen sessions are outside this lane.

- Verification: 83 checks passed with no skips on the VPS against main through `fec76831d` and the pinned Board source, including the live, checksum-verified OpenSE BASIC guest.
- Five checks failed with the original code. They cover Play and Edit removal, stale widget and mirror ownership, and the rendered header action. The removal fixture verifies real frame scheduling stops and Undo restores the layout.
