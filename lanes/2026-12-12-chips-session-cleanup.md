# Shut down CPC and C64 emulation on failure

Owner: Codex.
Scope: B8. Release the built-in chips machine, audio, and frame timer on
startup and scheduled frame failures. Report the error to the session owner.
Worktree: isolated sparse checkout.
Status: DONE. Hosted qualification pending.

Fault injection covered startup callbacks, audio setup, C64 quickload, and
frame delivery. The host rejects a failed session, drops the timer, destroys
the machine once, and ignores stale callbacks. The original implementation
failed the first three regression cases written for startup, quickload, and
frame delivery.

All 72 focused and real-emulator checks passed on the VPS, including the
open-ROM BASIC gallery, CPC assembly, keyboard, joystick, and file I/O.
The packaged native app idle measurement remains open under B8.
