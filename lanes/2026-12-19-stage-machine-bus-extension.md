# Stage extension for the machine-bus blocks

Claude (CI repair session) claims a Stage VM extension that defines the
machine-bus blocks sb3-creator 04bfa317 added (`machine_via_*`, `machine_vdp_*`,
`machine_ay_write`, `machine_mem_*`, `z80_acia_write`, `z80_crtc_write`,
`z80_input_read`), on branch `feat/stage-machine-bus`.

The lane covers a new `machine` extension, authored in the CrispStrobe
`extensions` repo and vendored into `overlay/scratch-vm/src/extensions/crispstrobe`
as `devices` was (extensions #83). It routes each register write or read
to the chip model the example's circuit declares (cw-board `ay-3-8912`,
`tms9918`, `w65c22`, `mc6850`, `mc6845`, `buffer244`), and its tests. It does
not change sb3-creator's emitter or the compiled ROM route.

**Qualification** Both `w65c02-music-workstation` and `z80-text-terminal` run in
the real-VM gate with no undefined opcodes, their `compileOnly` marker is
removed upstream (sb3-creator), and each chip write is asserted against the
chip model's register state.

**Status** Claimed 2026-12-19. Interim: the two examples are marked
`compileOnly` (sb3-creator #314) until this lands.

2026-12-19: design written first (`notes/stage-machine-bus-design.md`).
Blocked on an owner decision before code: who owns the chips when a full
example runs both the Stage program and the ROM on one green flag, where the
Stage's CPU-less chip models come from (cw-board has no board bus API), and
whether the `z80_*` opcodes get their own `z80` extension (a `machine`
extension cannot define them).
