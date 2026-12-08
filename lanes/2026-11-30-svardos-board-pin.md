# SvarDOS ATA and CP/M board pin

Owner: Codex Media Lab continuation. Status: DONE (pin superseded).
Base: `cba934854b9217584e2831eaf9ceccecc4466fa9`.
Implementation branch: `pin/svardos-ata-board`. Adoption: PR #1940, closed
unmerged because later bw-board pins already contain `7deea79d`. The
multi-sector ATA write regression check from that branch landed on main on
2026-12-08 in `test/i80386-freedos-vga-media.test.mjs`.

Advance the bw-board supplier to `7deea79d756af130ac8ec44c1a52b140a44eeb70`
and regenerate its package, firmware and catalog records. The board contains
the named 386 ATA write repair from #816 and the CP/M warm-boot vector repair
from #814. Only the two CP/M BIOS ROM payloads change. The Bochs and XT BIOS
payloads are identical. The concurrent bw-circuit-ui pin is retained.

[Exact supplier CI](https://github.com/CrispStrobe/bw-board/actions/runs/46474168686)
passed all four required jobs. Both Brickwright CP/M lessons ran BBC BASIC
against the bundled BIOS, and the VDP lesson produced a 256×192 framebuffer.
The named 386 HDD route writes multiple sectors. Using the old board code
produces ATA busy (80h) instead of write readiness (58h). An installed
SvarDOS disk booted through the updated board and reopened a guest-written
file after reboot. All local checks used the command line.
