# Cross-machine example cancellation in the production probe

Owner: Codex Media Lab continuation. Worktree: /tmp/bw-profile-picker-cancel.dKzmx8/app.
Base: 2cf8493de8cfbd241007b338aa8ddbc3abb3fe55. Branch: fix/profile-picker-cancel-dec7. Status: active.

Scope: repair the profile-picker production browser probe after adding the
Spectrum machine selection steps. Verify that cancelling preserves the live
machine, C run profile, and editor source. Keep the approved Uno transition.
Stack on Brickwright #2250. No application or workflow changes.

Status: DONE candidate. The Spectrum loop leaves ZX Spectrum 128K active
where the older cancellation assertion expected RISC-V. The probe now
captures the actual session and requires a fresh confirmation for each
click. An isolated Node replay passed and rejected five mutations: changed
machine, profile or source on cancel, stale confirmation, and no approved
transition. The browser rerun remains pending.
