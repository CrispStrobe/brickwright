## Standalone 386 pauses pending input frames — DONE

Owner: Codex. Base: 4baf8d7.
Scope: adopt pause-safe input frames for the portable PC player and
document the installed player's pause and resume behavior.

Adopted `bw-board@9805b1004950b1e0d5aedbb74eea7cabbb1a9e93` (PC emulator 0.35.3).
All 97 assets staged from the pinned revision, matched the installed
package and were reused offline. Five Brickwright staging checks and
the targeted installed WebKit pause and resume test passed. The full
rerun timed out at the busy-click fixture before the pause check.
