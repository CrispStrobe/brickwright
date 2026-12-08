# Controller PC keyboard and pointer input

- Owner: Codex
- Status: Done
- Base: d5a73ccca63c755b609bc5162f78f31d34cca60f
- Worktree: /tmp/bw-pc-input.aMFV0c/app
- Scope: PC UART input queue, PC scancodes and Controller VGA input, focused tests and roadmap receipt.

- Integration: latest Brickwright main at `d5a73ccca`, both current PR heads (#2574 at `b59a21e92` includes #2561), and the previous Controller media branch. Board and Media Lab supplier heads were reviewed.
- Negative proof: all 17 new regression cases failed with the original input code.
- Combined headless suite: 133 passed with no skips. It included the guest-facing AT keyboard FIFO, rendered Controller input, the live OpenSE BASIC keyboard and the pinned xv6 and RISC-V Linux guests.
