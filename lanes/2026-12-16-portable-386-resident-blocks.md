## Portable 386 resident WASM instruction blocks — DONE

Owner: Codex. Base: ca06468.
Scope: standalone PC player pin and emulator notes for prepared instruction
block residency and board ownership.

Adopted `bw-board@34b736e6f556f25edb8e2ddec40403e424f8df7d` (PC emulator 0.34.0).
All 97 assets staged from the pinned revision, matched the installed
package and were reused offline. Five Brickwright staging checks and
the full installed windowless WebKit probe passed. The probe also
verified shared program reuse and reload after raw replacement.
