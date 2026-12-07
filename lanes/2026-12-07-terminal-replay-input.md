# Isolate Controller terminal replay from live guest input

Active. Codex Code and Media Lab session.
Isolated worktree /tmp/bw-terminal-replay-input.BnuXjl/app. Base c98c6133a827a1f99307561804faad5f12248393.

MACHINE-04. Scope is the serial output replay boundary and the raw Controller
terminal's handling of historical terminal reports. Preserve live input.

Verification used Node 22 and the pinned xterm 6 parser. All 26 UI and
terminal transport checks passed. The cold-boot Linux guest passed all five
terminal checks. Hosted qualification is pending.
