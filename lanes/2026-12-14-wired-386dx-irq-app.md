# Wire the 386DX timer interrupt lesson into Machines

- Owner: Codex.
- Base: tested wired COM1 app candidate bdbbca4 (PR #2781) and current main 835933d83a.
- Status: Claimed for an isolated source candidate.
- Scope: timer IRQ lesson capability and handoff, the 80386 Circuit-path Machines row, and passing the optional ROM factory to Circuit UI. Own only the wired 386DX hunks in the existing Code/Circuit host handlers and their focused checks. No dependency pins, lockfiles, native runtime, Arcade or Controller changes while #2759 coordinates landing.

## Combined source candidate

The `integrate/wired-386dx-lessons` branch applies the Machines, Circuit
and Controller changes for SRAM/POST, COM1 and timer IRQ to current app
main, preserving the Pico 2 gallery and supplier pins. It keeps both
app mirrors identical. This is a source candidate for the native
integration lane. The app needs the combined Board `c50e6bf` and Circuit
UI `9094ace` or their qualified successors before packaged validation.

Headless React exercised the 80386 Memory and IRQ rows, including the
Circuit filter, launch callback and modal close after acceptance. The
existing hosted COM1 verifier accepts `--irq` to qualify both lessons
in one run after pin adoption.
