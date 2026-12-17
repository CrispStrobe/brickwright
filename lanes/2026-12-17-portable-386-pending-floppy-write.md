## Standalone 386 guards pending floppy writes — DONE

Owner: Codex. Base: efdb501.
Scope: adopt bw-board@3381291881fe558eb547f543682606efeb6bec12 (PC emulator 0.36.5).
The player protects an in-progress write or format before the first
sector commits and preserves the guest when a replacement is refused.

Passed 59 focused bw-board, 13 installed package and five Brickwright tests.
All 97 player assets matched the installed package and were reused offline.
The headless player check with a simulated DOM and the installed Worker
reproduced the unintended replacement on the previous package. With
the fix, the guest completed the protected transfer and the downloaded
image contained the correct sector. The full WebKit rerun was deferred
due to sustained high Mac load.
