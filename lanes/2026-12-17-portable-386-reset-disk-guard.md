## Standalone 386 guards pending disk writes on reset — DONE

Owner: Codex. Base: f0113b3.
Scope: adopt bw-board@9297cbd4b6d3aaab10be61652c2efff7311f079a (PC emulator 0.36.7).
Reset checks both drives after any in-flight guest slice and refuses
to cancel an active write unless discarding it was explicitly allowed.
Committed writes remain mounted across reset.

The old package sent Reset while an ATA write was pending. The full
windowless WebKit probe passed on the updated package, including pending
ATA and floppy resets, explicit ATA discard, and retention of committed
floppy writes. Thirteen installed package tests and five Brickwright tests
passed. All 97 player assets matched the package and were reused offline.
