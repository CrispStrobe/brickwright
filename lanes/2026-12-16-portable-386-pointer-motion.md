## Standalone 386 preserves large pointer motion — DONE

Owner: Codex. Base: 9e5ec2b.
Scope: adopt the portable PC player motion splitting and record the
installed player and Worker qualification.

Adopted `bw-board@07b11a49a8a2ffe9e4158a6b93227bce750cf0c9` (PC emulator 0.35.4).
All 97 assets staged from the pinned revision, matched the installed
package and were reused offline. Five Brickwright staging checks and
the full installed windowless WebKit probe passed, including large
movement, busy-click retry with intervening keyboard input, and resume.
