# Stage `machine` extension: the design question (2026-12-19)

Lane: `lanes/2026-12-19-stage-machine-bus-extension.md`. Written before any code, as
the brief requires. **Outcome: blocked on an owner decision**; the options are at
the bottom.

## The opcodes

The emitter (`overlay/scratch-gui/src/lib/sb3-creator.js`, sb3-creator 9e2dd07e)
emits eleven machine-bus opcodes, eight commands and three reporters:

| opcode | args | the C it compiles to | chip model (cw-board) |
|---|---|---|---|
| `machine_ay_write` | REG, VALUE | `BW_AY_SELECT = reg; BW_AY_DATA = val` | `AY38912` (`select`/`write`) |
| `machine_vdp_reg` | REG, VALUE | ctrl = val, ctrl = 0x80 or reg | `TMS9918` |
| `machine_vdp_vram` | ADDR, VALUE | ctrl = lo, ctrl = 0x40 or hi, data = val | `TMS9918` |
| `machine_via_write` | TARGET (port a/b, ddr a/b), VALUE | `BW_VIA_ORA/ORB/DDRA/DDRB = val` | `W65C22` regs 1/0/3/2 |
| `machine_via_ira` (reporter) | none | `BW_VIA_IRA` (reg 15, no handshake) | `W65C22` |
| `z80_crtc_write` | REG, VALUE | `OUT (crtc), reg; OUT (crtc+1), val` | `MC6845` |
| `z80_acia_write` | VALUE | `OUT (acia+1), val` | `MC6850` (TX) |
| `z80_input_read` (reporter) | none | `IN (buf)` | 74HC244 input buffer |
| `machine_mem_write` | ADDR, VALUE | `*(volatile u8 *)addr = val` | Z80 RAM (the MC6845's VRAM window) |
| `machine_mem_read` (reporter) | ADDR | `*(volatile u8 *)addr` | Z80 RAM |

`machine_mem_read` is the tenth opcode the brief did not list; it is emitted, so it
is covered. `scripts/gen-part-profiles.mjs` MACHINE_BUS names the same nine emitter
flags.

## Finding 1: two extension ids, not one

A Scratch opcode is `<extensionId>_<method>`, and the gate resolves the owner by
prefix (`test/helpers/bw-vm.mjs` `ownerOf`). `z80_acia_write`, `z80_crtc_write` and
`z80_input_read` therefore need an extension whose id is **`z80`**; a `machine`
extension cannot define them. The lane says "a new `machine` extension" and "does
not change sb3-creator's emitter", which cannot both hold. Either ship two gallery
extensions (`machine` and `z80`), or rename the three opcodes upstream to
`machine_*` (an emitter change, and any saved `.sb3` with the old names would lose
those blocks).

## Finding 2: nothing on the Stage holds these chips today

- On the board (`runtime.circuitBoard`, cw-board `BoardImpl`), `w65c22`, `ay8912`,
  `mc6850`, `74hc244`, `tms9918` and `mc6845` are **bare pin surfaces**
  (`src/devices/retro-dips.js`). The TMS9918/MC6845 surfaces hold `_video: null`.
- The chip models live only inside an `M6502Machine` / `Z80Machine`, which exists
  only while the Debug pane's runner has booted a machine
  (`createM6502Adapter`/`createZ80Adapter` then `attachBoard`, which sets
  `state._video = machine.chips[name]`).
- There is no board bus API in cw-board (checked at the pin 41f70fff and at
  master 78719c9): no `busWrite`, nothing that maps an address to a chip outside a
  machine. The brief's "go through the board's bus API" has nothing to go through.
- A gallery extension is a self-contained script (`makeExt(source)`); it cannot
  import cw-board classes. So the chip models must reach it through the runtime,
  which means new host code in CrispWright (or new API in cw-board), whichever
  option is chosen.

## Finding 3: in the browser, one green flag already runs BOTH

For a `kind: "full"` example with `rom.bin`, the toolbar green flag dispatches
`bw-green-flag` with `runMachine: true` (`containers/controls.jsx`) and then runs
`vm.greenFlag()`. The Debug pane's `onGreenFlag` starts the runner for every
`eater6502` and `z80` target (`runnerCompilesProjectBlocks` returns false for them),
which boots `rom.bin`. So the Stage program and the CPU running the ROM start on
the same click. That is the existing state for `eater6502-blink` too (stc12 writes
`via1.pb*` while the ROM's VIA drives the same pins).

The ROM of both examples is the compiled form of the same program
(`profiles.json`: the same ordered AY/VDP/VIA write trace). If the Stage blocks
wrote the running machine's chips, an AY select from the Stage could land between
the CPU's select and data writes: that is the fight the brief rules out.

## What can be settled from the code

- The Stage blocks must never write a machine whose CPU is running. Going through
  the live machine's bus (`M6502Machine._write`) with the CPU running is rejected.
- The address decode should be the machine's own: build the chip models from the
  program's own `CHIP` lines (`runtime.stc.machine`, the config the emitter already
  stores) and write through that machine's decode at the declared address, so a
  Stage write and a ROM write reach the same register by the same route. The CPU
  in that machine is never stepped (absent on the Stage). Tests assert each write
  against the cw-board chip's register state.

## What cannot: the owner decision

Who owns the chips when a full example has both a Stage program and a ROM, and
where the Stage's CPU-less machine comes from.

**Option A: the Stage runs a CPU-less machine; the ROM wins while it runs.**
The GUI host (circuit tab, which already imports bw-board) publishes a factory on
the runtime, e.g. `runtime.machineBus`, that builds a CPU-less `M6502Machine` /
`Z80Machine` from `runtime.stc.machine`, attaches its VDP/CRTC to the designer
board's `_video` the way `attachBoard` does, ticks its chips on the VM clock, and
feeds the AY to the audio widget. While the Debug runner has a booted machine, the
Stage's machine blocks are inert (they write nothing and warn once), so the ROM
owns the chips. Changes: two gallery extensions, CrispWright host code, the
`_video`/audio hand-off, and a browser check. Result: the toolbar green flag on these
two examples shows the ROM (as today); the Stage blocks take over only when nothing
is booted (Code-tab Run, `runMachine: false`, or an edited program).

**Option B: the Stage wins; the green flag does not boot the ROM for a program
that has machine-bus blocks.** As A, but `onGreenFlag` skips boot media when the
project's blocks contain machine-bus opcodes; the ROM runs only from the Debug
pane's own Start. A product change to what Run means on these examples.

**Option C: hold the CPU of the booted machine and write through its bus.**
The runner's machine gains a "CPU held" mode in which its chips still advance;
the Stage writes `machine._write(addr, val)`. One machine, no second copy of the
chips, but it needs cw-board API (`_advanceChips` is private), and a held CPU on a
full example means the ROM does not run at all during a Stage run.

**Option D: Stage-only chip state inside the extension.** The extension keeps its
own register mirror, with no cw-board model. Cheapest, passes the gate, but
nothing appears on the VDP screen or the audio widget, and "asserted against the
chip model's register state" would be asserted against a copy. Not recommended.

Recommendation, if asked: **A**, with two extensions (`machine`, `z80`) and no
emitter change. It never fights the CPU, keeps today's Run behaviour, and adds
Stage behaviour where nothing runs now.

Plus the id question from Finding 1: two extensions, or rename `z80_*` upstream.
