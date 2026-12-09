# Controller serial input and Linux console lifetime

- Owner: Codex
- Status: Done
- Base: 9e1629ac73cb77e1dd0d362e884de391421f7a38
- Worktree: /tmp/bw-terminal-intake.sV9esY/app
- Scope: ready-gated serial queue, Linux console intake and runner lifetime hook, terminal text encoding, tracked mirrors, focused tests and roadmap receipt.

- Integration: latest Brickwright main at start was `9e1629ac7`. The integration includes PR #2574 at `b59a21e92`, which contains PR #2561, and the previous Controller PC input branch.
- Negative proof: 15 regression assertions failed on the previous helpers. The sustained queue-ordering test also passes across compaction.
- Combined headless checks passed 124 cases. The three Pico firmware cases skipped by the default command passed separately against the published PicoBB, PiccoloBASIC, and Stefan’s BASIC UF2s in RP2040 emulation. The suite also exercised live RISC-V Linux, xv6, and OpenSE BASIC guests.
