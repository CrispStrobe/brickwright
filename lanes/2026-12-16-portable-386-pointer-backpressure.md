## Standalone 386 retries mouse packets when the 8042 queue is full — DONE

Owner: Codex. Base: 3e91a19.
Scope: adopt the portable PC player mouse retry and document the installed
player and Worker qualification.

Adopted `bw-board@7d2a257333872516e78b3c255ba837d5be66e96b` (PC emulator 0.35.2).
All 97 assets staged from the pinned revision, matched the installed
package and were reused offline. Five Brickwright staging checks and
the full installed windowless WebKit probe passed, including a busy
response followed by a retried click in order.
