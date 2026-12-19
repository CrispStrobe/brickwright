# Hardware and debugger surfaces, 8086 tier, extensions — notes

Detail for the `hardware-debugger` lane. Open tasks with their definition of done are in
[PLAN.md](../PLAN.md); finished work is in [HISTORY.md](../HISTORY.md). The sections below
were moved here verbatim from the old PLAN.md and ROADMAP.md (ROADMAP.md was removed on
2026-12-15); they are context and evidence, and any status they state is as of their own date.

## Task detail (triage of 2026-12-15)

The fuller wording of the tasks that PLAN.md condenses, as extracted from the
sections below when PLAN.md and ROADMAP.md were restructured.

- Owner chooses and versions a complete 8051 checkpoint ABI (CPU microstate, timers/interrupts, UART queues, program time, input latches) before enabling checkpoint/reverse.
  *Done when:* decision recorded in notes; checkpoint/reverse stays refused until a versioned ABI is implemented.
- Owner approves a W65C02 cycle provider (JSMoo is the evaluated candidate) after hosted bus-trace, mid-instruction snapshot, hook and browser-cost receipts.
  *Done when:* decision recorded in notes with the four receipt run ids.
- Re-measure debugger surface coverage (ROADMAP 3.1) and decide whether PLAN Milestone 5 "one run and debug model" subsumes it.
  *Done when:* notes list surfaces lacking run control with evidence, or section 3.1 deleted as subsumed.
- Execute the M68K lanes in order, starting with M68K0: Moira WASM feasibility build in CI with pinned hash, size/load/throughput receipts and a SingleStepTests-shaped loader on project-authored fixtures.
  *Done when:* M68K0 receipts recorded and wrong-hash mutation fails closed; M68K1-M68K5 tracked as separate lanes (licensed 680x0 corpus still blocks production selection).
- Tang Nano 20K: identify the board's USB-JTAG bridge (FTDI vs BL702/BL616) before TN4, then continue TN3 hosted synthesis with GPL/unlicensed-core refusal at submission.
  *Done when:* bridge recorded in `docs/TANG-NANO.md`; TN3 refuses GPL cores by name with a pointer to the local route, tested.
- Flasher ESM package (ROADMAP 3.6 F1-F4): extract `@brickwright/flasher` from `stc-compiler/docs/flash.js`, adopt it in Lite at an exact SHA, then retire both generated `flasher.js` mirrors and `sync-flasher.mjs`.
  *Done when:* Lite imports package subpaths, identical flash command transcripts proven, mirrors and `stc-compiler-flasher` vendor pin removed, `docs/VENDORING-REGIME.md` updated.
- Circuits/8086 follow-ups: re-vendor bw-board/bw-circuit-ui after upstream landings with bundle-grep; fix `pc84-led-herz` VCC/GND short and add a static rail-short corpus check; vendor bw-board `ne2000.js`; reconcile `VdpScreen.jsx`/`BoardCanvas.jsx`/`CircuitDesigner.jsx` divergence; wire i8086 asm symbols into disassembler labels (§E6.8.2).
  *Done when:* pc84 short fixed and corpus gate catches rail shorts statically; `ne2000.js` present in overlay; divergence doc shows zero unowned files; disassembly shows learner labels (verified 2026-12-19, see below).
- 74*/retro example wave (owner-requested 2026-08-23) gated on PLAN Milestone 0 review debt and bw-board E5 + E4.1a gate propagation delay.
  *Done when:* both gates recorded as cleared in notes and the examples owner has a claimed lane in `LANES.md`.

<!-- moved verbatim from ROADMAP.md on 2026-12-15 -->
## 3. Hardware / debugger surfaces

### AVR device event breakpoints — LANDED 2026-09-08

The pinned AVR target now publishes reconstructed TWI/SPI device facts and recorded instruction
retires, and explicitly advertises `eventBreakpointBoundary: 'instruction-retire'`. The runner
admits event-breakpoint dispatch from that capability rather than an i8086 kind exception; device
matches join memory/port/interrupt as interior facts and halt only at the following retire. This
does not add cycle stepping, recording, checkpoints, reverse execution, or replay support to AVR.
Upstream producer `bc0ae45`; Lite integration `4540cef3`; focused receipt
`34254732092`, final Build `34255736047`.

### Z80 port/memory event-breakpoint parity — LANDED 2026-09-08

The instruction-atomic Z80 producer already emitted real ordered port and memory accesses followed
by a recorded retire. Its target now advertises that existing boundary explicitly, so the same
capability-owned runner path used by AVR and 8086 can defer a matching access and halt only after
the instruction completes. The proof runs `LD A,$2a; OUT ($10),A; LD ($2000),A`, checks the full
Z80 immediate-port address `$2a10`, exact retire PCs, and replay suppression. It does not claim
cycle placement or add a target-name exception.
Landed as `e64f24f5`; Build `34257773471`.

### 6502 RAM/MMIO event-breakpoint parity — LANDED 2026-09-08

The existing instruction-atomic 6502 producer now has the same explicit
`eventBreakpointBoundary: 'instruction-retire'` admission contract. A real
W65C02 program writes both RAM and a VIA mapped at `$6000`; each reconstructed
access is observed before its recorded retire and any halt is delivered at the
post-instruction PC. The shared `mem` space is deliberately non-passive because
RAM and MMIO cannot be distinguished by the capability descriptor. Replay does
not repeat actions or consume one-shot state. Halt-history admission additionally
requires checkpoint and restore capabilities plus an existing checkpoint; no
CPU-name exception was added and no cycle-level fidelity is claimed.
Landed as `bd58c196`; Build `34259750895`.

### Code-tab debugger discoverability — LANDED 2026-09-08

The full Circuit `DebugPanel` already survives Code/Circuit and dock changes through one
persistent host owned by `CircuitTab`; creating another panel in the Code editor would create a
second runner and split debugger truth. The Code toolbar now has one presentation-only Debugger
button. It calls the same neutral `showCircuitDebugger()` transaction as the stage-header control,
opening the existing right pane without adding panel, runner, portal or Redux state. Focused tests
pin the complete setting/event transaction and ownership boundary; the existing hosted debugger-
dock journey now enters through Code, reopens a hidden pane, asserts exactly one host and panel,
and proves their identity and running phase survive a dock round trip.
Landed as `a6d5e31c`; Build `34252014184`.

### Debugger architecture decisions still pending owner

- **8051 checkpoint ABI:** the current WASM ABI cannot capture in-flight CPU microstate,
  timers/interrupts, UART queues, program time and input latches. Keep checkpoint/reverse refused
  until the owner chooses and versions a complete ABI; do not infer completeness from RAM/SFR dumps.
- **W65C02 cycle provider:** the instruction-atomic target now has safe retire-boundary event
  breakpoints, but that does not select or ship a cycle core. JSMoo remains an evaluated candidate;
  provider choice still needs owner approval plus hosted bus-trace, mid-instruction snapshot, hook
  and browser-cost receipts.

### 3.1 Debugger surface — LARGELY RESOLVED (2026-08-21 tranche), verify before reopening
`debug-panel.jsx` exists and the 2026-08-21 regression pass landed dock controls, right-dock
opening the optional pane without remounting, and browser proof that the debugger keeps running
while hidden and across view/dock changes (`5e044cf03`, `062f57290`, `c15b75cf1`).

What this entry claimed — "the Code tab has no debugger controls at all", "not started" — is no
longer the measured state. Anyone reopening it must re-measure first and say what is missing, in
the file's own evidence style. The remaining question is coverage, not existence: which surfaces
still lack run control, and does Milestone 5's "one run and debug model" (see `PLAN.md`) subsume
this entry entirely? If it does, delete this section rather than maintaining it twice.

### 3.2 Pane-slots full routing — DEFERRED
The reducer models `upper`/`lower` content slots per column; `gui.jsx` reads only `.size`. The
content swap works. Full slot decomposition was judged not worth the risk (it would mean breaking
Scratch's `<Tabs>` apart). See `BLOCKED.md`. The `PaneColumn` renderer written for it is gone
(§1.1) — it was ~40 lines of flex divs and cheap to write again if this is ever revived; what
would be expensive is the `<Tabs>` decomposition, and that was never started.

### 3.3 ASM tab examples — RESOLVED 2026-08-28 (`lib/bw-asm/examples.js`)
The ASM tab has a reference panel and a working assemble path but no examples, and an empty
assembly editor is a wall for anyone who has not written 8051/6502 assembly before (owner,
2026-08-14: "To make it more intuitive, we need a couple of examples in the end"). A small
per-device set — blink, button poll, a delay loop — selectable like the code-tab examples, each
one assembling green against the hosted `/assemble` before it ships.


Five programs, three shapes: drive a pin, read one, waste a measured amount of time. 8051 gets
blink / button / count, the 6502 bench and the Z80 bench get a blink each; a device with no
`/assemble` path is offered none, because a picker that loads something the ▶ button cannot
build is worse than an empty editor.

**They are gated by assembling, not by review.** `test/asm-examples.test.mjs` posts each one to
the same hosted assembler the ▶ button uses. An example that does not build leaves the reader
unable to tell whether they mistyped it or it was always wrong. The gate skips when the network
is unreachable rather than reporting a pass it did not earn, and its structural checks (both
locales, unique ids, a comment at the top, no examples for devices without a toolchain) always
run.

### 3.4 Long-horizon tracks — NOT STARTED
All specified in `CLAUDE.md`; not repeated here.
- **`stc12live`** tethered extension — blocked on chip-side firmware (`10-live-firmware`), step 2
  of `stc/docs/ROADMAP.md`. The compiled path (`generateC()`) is done; the flashing path is not.
- **On-device TTS** — replace cloud AWS text2speech with CrispASR's WASM engines (MIT). Needs
  COOP/COEP, which interacts with the gallery fetch.
- **Hardware visualisation surface** — S4A-style live board view, simulated and live, riding the
  existing `RUNTIME_EXTENSIONS` driver contract (no emitter changes).
- **Simulator / debugger view** — `emu8051-stc` is MIT and can ship here;
  `CrispStrobe/ucsim-stc` is our GPL-2 oracle and remains CI/local-only.
  `avr8js` is the shipped AVR path; `simavr` is an external AVR hardware
  oracle. The MIT `cemeyer/avr-emu` and `Gregwar/avrel` projects are optional
  CPU/reference cross-checks only, not board runtimes.

#### M68K — Motorola 68000, SBC first — PLANNED, UNCLAIMED

The project can support a 68000 cleanly, but the name is a scope trap. The first
machine is **not** an Amiga, Macintosh, or Mega Drive. It is a small serial SBC:
MC68000 + ROM + RAM + memory-mapped MC6850, with the existing latch/buffer parts
available for a visible output/input exercise. The surrounding machine, serial,
debug-session, media and checkpoint seams already exist; the CPU and its honest
24-bit bus semantics are the new work.

Evaluated upstream inputs (2026-09-08; re-pin their exact heads when a lane is
claimed, never float on a branch name):

| Input | What it can contribute | Scoped disposition |
| --- | --- | --- |
| [`dirkwhoffmann/Moira`](https://github.com/dirkwhoffmann/Moira) | MIT C++20 68000/010/020 CPU core; WebAssembly-compatible; precise pre-access synchronization for 68000/010, address-error option, disassembler and a host callback boundary | **Preferred M68K0 runtime spike.** Build only the `Moira/` core in GitHub CI and fetch the resulting full-SHA/content-hash-pinned WASM on demand. Do not vendor the 300+ MB repository or inherit `Cputester`/its Musashi and GNU-binutils licences. Selection waits for compressed-size, cold-load, heap, throughput, precise-mode callback-cost and deterministic-state receipts. Configure and expose only MC68000 in M68K1. |
| [`SingleStepTests/ProcessorTests`](https://github.com/SingleStepTests/ProcessorTests) and its [`SingleStepTests/680x0`](https://github.com/SingleStepTests/680x0) successor | Large language-neutral single-instruction vectors with initial/final CPU and memory state plus bus activity | **Preferred independent correctness oracle, legally blocked today.** Use the split 680x0 repository rather than the archived multi-CPU monorepo, but neither repository declares a licence at the audited heads. Until an explicit licence or permission exists, do not vendor, cache, redistribute, or add an automatic fetch. Build the loader and corruption mutation from small project-authored fixtures; then pin the licensed corpus by commit and test a bounded deterministic shard per push plus the full set on scheduled CI. |
| [`74hc595/68k-nano`](https://github.com/74hc595/68k-nano) | BSD-3-Clause real 68HC000 SBC: 12 MHz CPU, 1 MB RAM, 64 KB ROM, NS16C550 UART, schematic, vasm sources, serial loader, trap API and trace-bit debugger | **Machine-level reference and later compatibility fixture.** After the minimal MC6850 SBC works, add a separately named profile that boots its source-built ROM far enough to prove reset SSP/PC, big-endian byte lanes, NS16C550 output and level-1 autovector behavior. CompactFlash, RTC, FAT16, mirrored/forbidden decode regions and the full shell are separate opt-in follow-ons, not M68K2 acceptance. Preserve BSD notices for any reused source or binary. |
| [`AmiBlitz3`](https://github.com/AmiBlitz/AmiBlitz3) | Actively maintained 68K BASIC compiler, IDE, debugger, examples and Amiga libraries | **Not an M68K5/SBC toolchain.** The IDE requires AmigaOS 2.x and a 68020; generated programs and runtime libraries target the Amiga environment, and bundled libraries/tools have component-specific licences despite the repository-level Apache-2.0 file. Do not ship its IDE, binaries or libraries. Re-evaluate only after a separately scoped Amiga machine exists, for source/compiler compatibility with a per-component provenance audit. |

Those facts were audited at Moira `426e4a37957d`, AmiBlitz3 `5dd815f880d7`,
archived ProcessorTests `bb11756436da`, split 680x0 `e0d5ece96702`, and 68k-nano
`87066cffcea6`. These are evidence anchors, not dependency pins; a claiming lane
must re-read the then-current trees and record the exact commits it actually uses.

Execute as separately reviewable lanes, in order:

1. **M68K0 — Moira/evidence feasibility, no product entry.** In GitHub CI,
   compile the MIT Moira core to a separately downloadable WASM artefact with a
   minimal C ABI for reset, execute, memory callbacks, registers, interrupts,
   disassembly and deterministic state. Pin source SHA, build recipe, toolchain
   image and output hash; measure raw/gzipped bytes, cold fetch/instantiate,
   steady instruction throughput, heap, normal-mode callback cost and
   precise-timing callback cost. A mutation must substitute the wrong artefact
   hash and fail closed. In parallel, implement a SingleStepTests-shaped loader
   using project-authored fixtures: one passes and corrupting final registers,
   memory, cycles or a bus edge fails by name. Production selection stops until
   a licensed independent corpus can run. No picker entry, bundled payload or
   production dependency in this lane.
2. **M68K1 — MC68000 core only.** Implement the original 68000 contract, not an
   unnamed mixture of 68000/68010/68020: D0–D7, A0–A7, PC, SR, USP/SSP,
   supervisor/user transitions, reset and exception vectors, traps, interrupt
   levels 1–7, STOP, and big-endian byte/word/long accesses. The external
   address bus is 24-bit while data/address registers remain 32-bit. Odd word or
   long accesses must take the address-error path rather than being rounded or
   accepted. Each opcode family needs vector receipts and a mutation that
   changes architectural state or timing and turns the gate red.
3. **M68K2 — composable serial SBC.** Add a machine config with 24-bit decoded
   ROM/RAM regions and an MC6850 on the correct upper or lower byte lane. Reuse
   the existing MC6850 behavior; add only the bus-width/byte-enable bridge it
   actually needs. Boot a source-built ROM through the reset SSP/PC pair, print
   through the ACIA, and drive/read a latch/buffer fixture. Mutations cover
   endianness, byte lane, ROM write protection, reset vectors, and interrupt
   delivery.
   - **M68K2b — 68k-nano reference profile, after M68K2.** Reuse the existing
     NS16C550 model and the BSD board's source-built ROM to prove reset and
     serial output against a real schematic/software pair. Model only the
     address regions and interrupt behavior the bounded boot proof reaches.
     CF/IDE, RTC/SPI, FAT16, aliased selects and the full monitor/debugger remain
     separately measured candidates; an absent device must read/refuse honestly,
     never be replaced by a success stub.
4. **M68K3 — neutral debugger and checkpoint contract.** Add an adapter/target,
   target metadata, disassembly/register views, run/pause/step, memory access,
   breakpoints, interrupt/event attribution, capabilities, and versioned state
   save/restore. The acceptance proof drives the common debug runner; the shared
   GUI must not branch on `m68000`. Default execution absent new options must
   retain the existing one-instruction-step behavior.
5. **M68K4 — program route and teaching bench.** Ship a minimal assembler/ROM
   route with source and a reproducibility check before offering the target in a
   picker. Add one serial hello, one LED/input program and one exception lesson;
   each runs on the extracted machine, not a hand-built test double. C support
   is not a prerequisite for the first honest target.
6. **M68K5 — optional downloadable compiler and performance tiers.** Measure a
   browser-capable m68k compiler before selecting it. If viable, deliver it as a
   separately downloaded, full-SHA/content-hash-pinned, cached WASM artefact,
   following the SDCC manager's visible download/progress/offline-refusal shape;
   keep it out of the initial bundle and never hide its failure behind a hosted
   fallback. Keep instruction-level wall-budgeted execution as the default.
   Exact CPU/bus-cycle deadlines are a later user-selectable machine mode only
   after edge-sequence tests distinguish it from instruction stepping.
   AmiBlitz3 is explicitly excluded from this lane: an Amiga-hosted IDE and
   Amiga-runtime output do not satisfy the standalone, browser-downloadable SBC
   compiler boundary.

Explicit non-goals for M68K0–M68K5: 68010/020 instructions, MMU/FPU, floppy or
disk controllers, a commercial ROM, and any named home computer/console custom
chipset. Those are dependency-complete follow-ons, not acceptance shortcuts for
the SBC.


#### Tang Nano 20K — FPGA execution tiers — TN0/TN1/TN2/TN2b LANDED 2026-09-15

Full decisions, rationale, phase plan and CURRENT STATUS in
[`docs/TANG-NANO.md`](../docs/TANG-NANO.md) — which carries the status table, not
this entry, so the two cannot disagree.

**Built so far:** the board part and its 3.3 V rule (bw-circuit-ui #24), the
`gate-level` machine semantics (bw-board #6), both pins moved into lite (#112),
the HDL surface behind `BW_ENABLE_FPGA` (#113), and the pin bridge (#114, merged
2026-09-15 as `1b49723e9`; status corrected 2026-09-25) — which reads a Gowin `.cst` against the real part and drives an output
port to light a real LED through the real solver. Synthesis, any model of the
fabric, flashing and every SoC remain unbuilt, and the surface says so. Summary and evidence here so the
roadmap is not missing a hardware track that exists only in another file.

The board in hand is `GW2AR-LV18QN88C8/I7` (QN88, **20736 LUT4 / 15552 FF**,
64 Mbit SDRAM in package, HDMI, microSD, 27 MHz in). **8 MB of SDRAM rules out
Linux on the soft CPU**; do not plan for it. C-grade devices require
`--vopt family` passed to nextpnr and gowin_pack.

**The licence question resolves in our favour, which was not expected.** Checked
2026-09-15 against the GitHub licence API and upstream LICENSE files: Yosys ISC,
nextpnr ISC, Project Apicula MIT, openFPGALoader **Apache-2.0**, LiteX
BSD-2-Clause, litex-renode Apache-2.0, Renode **MIT**, digitaljs BSD-2-Clause.
The GPL problem that forced `stc-compiler.vercel.app` does not recur here — for
the Gowin flow, *where* a tool runs is a question about weight, not
contamination. Two consequences: **Renode is the first heavyweight simulator we
may legitimately bundle** (the never-bundle oracle policy exists because
`ucsim-stc` is GPL, and Renode is not), and `hneemann/Digital` is GPL-3.0 and
excluded. Verilator is `LGPL-3.0-only OR Artistic-2.0` and stays a **dev-side
oracle**, beside `simavr` — running a tool does not licence its output, so that
use needs no policy change; shipping its runtime would, and we are not.

**Measured, npm `release` dist-tag, 2026-09-15:** `@yowasp/yosys` 0.68.1207 is
**78.3 MB** unpacked and `@yowasp/nextpnr-himbaechel-gowin` 0.11.825 is
**183.3 MB** — 261 MB combined, **13x labwired's 20 MB**, against a first-load
payload that measured 5.53 MB and ratchets against 7. Place and route is
therefore **hosted by default**, with local WASM an explicit opt-in on the
labwired fetch-and-sha256 pattern and a differential gate owed between the two
backends. `digitaljs` 0.14.2 is 14.6 MB and is the gate-level tier. (Naming
trap: `@yowasp/nextpnr-himbaechel` alone does not exist on npm; the Gowin flow
is the `-gowin` package.)

**The unifying model is the existing one.** `bw-board`'s `execution-policy.js`
freezes `MACHINE_SEMANTICS = ['dos-services', 'functional-hardware',
'wired-digital']`; the FPGA adds a fourth value, **`gate-level`**, beneath
`wired-digital` — a netlist is logic and nets, not bus phases, and stretching
`wired-digital` to cover it would damage a definition the 8086 path depends on.
That is an upstream `bw-board` change arriving through the pin-move chain, so it
**cannot be validated locally until the pin moves**: longest lead in the plan,
start it first. Real silicon is deliberately **not** a tier — flashing is its own
action, because a dropdown entry that needs a cable and can fail physically is
not the same category as three reversible simulation tiers.

**LiteX is the single source.** `litex_boards/targets/sipeed_tang_nano_20k.py`
exists upstream and is not a stub (27 MHz in, 48 MHz sys, `GENSDRPHY`,
`--with-video-terminal`, `--with-spi-sdcard`, `--flash`). `csr.json` feeds
litex-renode to generate `.repl`/`.resc`, and the same description feeds
yosys/nextpnr/apicula to a bitstream — so simulation and silicon cannot drift.
**Cost accepted knowingly:** Renode knows RISC-V and ARM, not Z80, so choosing
VexRiscv gives up the retro-core story the README leads with; `z80.js` and
`w65c02.js` are not reused and nothing in TN0–TN5 serves that audience.

**Delivery is gated.** Own `lane/…` branch, claimed in `LANES.md` in the same
push as the first commit; the HDL surface (its own surface, **not** a Code-tab
language) ships hidden behind a build-time `BW_ENABLE_FPGA` so a flag-off build
pays nothing — there is no general feature-flag mechanism in the GUI overlay
today, only `BW_VERSION` and `BW_BUILD_TIME`. Enabling by default is a separate
later decision that **may never be taken**. Which tiers appear inside the surface
follows the `LABWIRED_KIND` probe rule, not the flag.

**THE CORES ARE A SEPARATE LICENCE QUESTION AND IT GOES THE OTHER WAY.** The
toolchain is uniformly permissive; the HDL you would actually put on the board is
not. Checked 2026-09-15: the C64 core for this exact board
(`vossstef/tang_nano_20k_c64` -> `MiSTle-Dev/C64Nano`) is **GPL-3.0**, as are
NESTang, SNESTang, `NES_MiSTer` and `fx68k`; `C64_MiSTer`, `BBCMicro_MiSTer`,
`Minimig-AGA_MiSTer` and Arlet's `verilog-6502` declare **no licence at all**,
which is worse — no permission, not "probably fine". **DECIDED 2026-09-15: GPL cores build on the LOCAL tier only, never on our
server.** Compiling GPL HDL and handing back a bitstream would convey a
derivative work and make the service a distributor with a standing source-offer
duty, whose failure mode is an ordinary engineering act — the first build that
patches a core breaks the "unmodified upstream" story and we owe our own source.
Building locally conveys nothing. This costs nothing architecturally (TN6 exists
anyway for weight), but it changes TN6's meaning from "the same thing, offline"
to **strictly more capable** — a difference the policy layer already obliges us
to surface rather than hide. **TN3 therefore owes a licence check at submission,
refusing GPL by name with a pointer to the local route, as an acceptance
criterion rather than later hardening; unlicensed cores are refused on both
tiers, because a local build does not manufacture permission.** ROMs are a second wall:
C64 KERNAL/BASIC/CHARGEN and the Acorn sets are copyrighted, so user-supplied or
licensed only, on the existing `bw-board/roms/` provenance practice. **Hence the
retro route is an SBC, not a home computer** — the same trap the M68K entry above
names ("not an Amiga … a small serial SBC").

**Phases:** TN0 board part + 3.3 V DRC (ships alone, unflagged, needs none of the
above to be right) · TN1 `gate-level` upstream + pin move · TN2 surface behind the
flag with digitaljs on canned designs · **TN2b the pin bridge — netlist ports into
the MNA circuit engine (`pin-model.js`/`pin-functions.js`/`infer-netlist.js` are
the seam; plausibly the highest-value item in the plan, and independent of every
SoC decision)** · TN3 hosted synthesis · TN4 flashing in Tauri · **TN5a LiteX +
VexRiscv + Renode** · **TN5b a 6502/Z80 SBC with our own emulator as its
functional tier, in parallel and not instead** · TN6 local WASM opt-in with a
differential gate.

**TN5a and TN5b are additive.** Six of seven phases are SoC-agnostic — Yosys,
nextpnr and apicula do not care what the HDL describes — and only the functional
tier forks. TN5a's `csr.json` *generates* its Renode platform; TN5b's
correspondence is *asserted* and closed by a differential gate instead, the
`ucsim-stc`/`simavr` pattern. TN5b is strictly better in one respect: Renode is
.NET and desktop-only, while `z80.js` already runs in the browser, so a retro
personality is live-debuggable on a Chromebook where VexRiscv is replay-only.

Explicit non-goals: Linux, complete home computers, shipping any GPL or
unlicensed core, Verilator as a shipped dependency, DSP/SERDES, HDMI beyond a
test pattern, and the tab on by default.

**Open and blocking:** which USB-JTAG bridge is on our 20K revision (FTDI vs
Bouffalo BL702/BL616) — per-bridge WebUSB work plus the Windows WinUSB/Zadig
driver claim Web Serial avoids. Blocks any flashing promise in the UI; answer
before TN4.

### 3.5 Circuits engine & interchange campaign — SCOPED 2026-08-23, upstream-first

The full engine/format survey (2026-08-23) produced fully-scoped work items in the
upstream repos; the engine and format work happens THERE and reaches lite by vendoring:
- **`../../bw-board/ROADMAP.md`** — items E0–E4 (correctness fixes; sparse LU +
  factorization reuse; adaptive trapezoidal transient; exponential-junction path;
  true small-signal AC; model depth; scheduled device events). mna.js items are
  gated on the `spec-updates/` files already filed there (`referenced-device-drives`,
  `sparse-lu-factor-reuse`, `adaptive-transient`, `shockley-junction-limiting`,
  `ac-small-signal`).
- **`../../bw-circuit-ui/ROADMAP.md`** — items X0–X2 (SPICE-deck export fixes incl.
  the mega/milli suffix bug; wiring the three dead exporters; SVG/PNG/CSV document
  export; SPICE-netlist import; breadboard-format and applet-text-format interchange;
  LaTeX schematic export; FFT/Monte-Carlo/parameter-stepping instruments in workers).

Lite-side items (ours, this repo):
1. **Re-vendor after each upstream landing** — `npm run sync:bwboard && npm run
   sync:circuitui`, then the bundle-grep invariant for one distinctive new symbol per
   landing (a green build does not prove the feature is in the bundle).
2. **DONE 2026-09-25.** `THIRD-PARTY-NOTICES.md` §bw-circuit-ui now carries the
   package's format-knowledge table, held row-for-row to the installed
   `bw-circuit-ui/THIRD-PARTY.md` by `test/notices-format-knowledge.test.mjs`.
   Was: **Vendor the format-knowledge attribution** — the vendored
   `bw-circuit-ui/importers/kicad-common.js` cites "THIRD-PARTY.md", which exists
   upstream but not here: copy the format-schema attribution rows (incl. the MIT
   schema-knowledge source for `.kicad_sch` tokens) into `THIRD-PARTY-NOTICES.md`'s
   bw-circuit-ui section so the vendored pointer resolves.
3. **DONE 2026-09-25.** README and both store descriptions name KiCad, EasyEDA,
   EAGLE and LTspice; `test/format-name-disclaimer.test.mjs` DERIVES the brands
   from the importer list and exporter registry the menus render, so a new
   format reds until it is named (Fritzing and Wokwi are not named in the UI,
   which says "Breadboard document" and "Diagram"). Was: **Extend the trademark disclaimer** — README §"Not affiliated" names Scratch/MIT,
   STC, Arduino, Raspberry Pi but none of the EDA format names the import/export UI
   shows; add them (and mirror in `docs/app-store-metadata.md`). Rule stays: format
   names in import/export UI are nominative use; competing products are never named
   in committed content (bw-board `PLAN.md` standing rule).
4. **DONE 2026-09-25.** `scripts/lib/lgpl-sparse-tripwire.mjs`: no lockfile may
   resolve the family, no shipped source may carry its fingerprints
   (`test/lgpl-sparse-tripwire.test.mjs`), and `verify-no-gpl-in-build.mjs`
   scans the built bundles too — proven on mathjs 13.2.3's real `math.js`,
   whose sparse factory names survive minification. Was: **Licence tripwire** — extend the dependency check so the LGPL sparse-solver
   family (KLU/CSparse derivatives, including the sparse module inside mathjs) can
   never enter the shipped graph; the full ruling table is in
   `bw-board/ROADMAP.md` §"Backends and licence policy". The oracle policy is
   unchanged: GPL/LGPL engines are CI/dev-side oracles only.
5. ~~**Surface the new exports in lite's Circuit tab** once vendored (schematic
   SVG/PNG save, LaTeX export, trace CSV) — menu wiring only, no logic here.~~
   **MEASURED 2026-08-30 at bw-circuit-ui `e4046d0`: the surfacing delta is EMPTY, and
   one of the three named formats does not exist to surface.** This item assumed lite
   would have to add menu entries per exporter. It does not, because `1397493` replaced
   the two never-mounted menu components with `model/exporters/registry.js` and menus
   that render FROM it — `BoardCanvas`'s `FileMenu` (Import ▸ 9 entries, Export ▸ 10) and
   `BoardPanel`'s `⤓` popover (3 board exports). Lite mounts that same `CircuitDesigner`
   from a byte-identical vendored tree (`diff -rq` against the tip: zero differing
   files), so the SPICE importer `6154745` added — and the `schematic-svg` /
   `schematic-png` entries `e4046d0` added — appeared in lite's menus the moment they
   were vendored, with no lite-side edit. That is what a registry-driven menu is for.
   Lite has **no** exporter/importer call sites of its own (grep for `IMPORT_FORMATS`,
   `CIRCUIT_EXPORTS`, `BOARD_EXPORTS`, `runExport`, `importCircuit` outside
   `lib/bw-circuit-ui/`: nothing), and referenced none of the seven writers `1397493`
   deleted, so those deletions cost lite nothing.
   **Schematic SVG/PNG landed while this was being measured** (bw-circuit-ui `e4046d0`,
   vendored here): `schematic-svg` and `schematic-png` are registry entries, so lite's
   Export ▸ submenu carries them with no lite-side edit, and both go through the
   HEADLESS `renderSchematicSvg` at the projection's own bounds rather than serialising
   the panel element — the panel carries a camera, so serialising it would have saved
   whatever happened to be in the viewport. Note the older `png` entry is a different
   thing: it rasterises `[data-canvas] svg`, the realistic canvas, not the schematic.
   **COMPLETED 2026-08-31 at bw-circuit-ui `9b3abdb`, vendored by Lite
   `f9f997008`.** The registry now carries a deterministic complete Circuitikz
   document (`schematic.tex`, `text/x-tex`). It translates the schematic projection
   rather than inventing a second layout: conservative native bipoles, explicit
   labelled-box fallbacks for every other visible part, escaped TeX text, resolved-net
   precedence for seated circuits, and exact route/label/junction accounting. Scope
   envelope traces, scope sample spectra and DC/AC sweep rows now retain clipboard copy
   and also download honest full-precision CSV with stable names. Envelope CSV names
   `min_volts,max_volts`; it never calls their midpoint a sampled waveform.
   **The one lite-side defect this measurement did find is fixed** (see
   `test/circuit-file-menu-reach.test.mjs`): the File menu's four circuit actions
   dispatch `bw-circuit-file`, whose only receiver is the lazily-mounted
   `CircuitDesigner`, so before the Circuit tab had ever been opened all four were
   silent no-ops. The remaining shared defect is now closed: the one registry-backed
   picker and its report live at `CircuitDesigner` level, above the mutually-exclusive
   Realistic/Schematic/Board branches. The upstream real-browser gate downloads one
   SPICE artifact in each view, requires exactly three download events, compares the
   three SHA-256s and fails on any page error. Lite's pinned consumer contract and
   `verify-circuit-export-completeness.mjs` carry the same boundary into the product.
6. **DONE (lite `802fc1050`, 2026-08-23; ported from sb3-creator `652a777`; status corrected 2026-09-25).**
   `KNOWN_MISSING_OPCODES` in `test/example-vm-execution.test.mjs` is now empty and the three
   `KNOWN_INERT` entries named below came off with it (see that file's comments).
   Original item: **Define the eleven `devices_oled*`/`devices_tft*` opcodes** the emitter emits but
   no extension copy defines (measured in §5.1a — not a vendoring lag; there is
   nothing upstream to vendor). Fix at the source of truth first
   (sb3-creator `reference/extensions/devices.js`, wrapping the display device state
   the engine already models — ssd1306/ili9341 are registered devices), then
   re-vendor lite's bundled copy. Acceptance: the static emitted-vs-defined gate in
   `test/example-vm-execution.test.mjs` goes green for the seven affected examples,
   and the three currently-inert ones (`55-oled-hello`, `72-pico-oled-hello`,
   `51-tft-pixels`) demonstrably reach extension methods.
7. **Fix the `pc84-led-herz` VCC/GND short** — `wire_9` puts `vcc_1.vcc` on `net_8`
   while three scripted `wire_fix_*` wires put `gnd_2.gnd` on the same net (verified
   by hand, 2026-08-23; the only VCC/GND short a scan of 274 examples found). Fix the
   wiring in the example, and add the rail-short check to the corpus gate so the
   class stays caught — the engine's DRC already detects it at runtime; the gate
   must catch it statically.
8. **74\*/retro example wave — OWNER-REQUESTED 2026-08-23, gated, examples-owner's
   lane.** The engine's retro tier is barely tapped by the corpus (~14 of 236
   examples): instruction-level 6502/Z80/6507 cores booting real ROMs, ~34
   register-level bus-peripheral models (VIA/ACIA/VDP/CRTC/RIOT/PSG/UART/ULA,
   memories as byte arrays), a bus extractor that derives the machine FROM THE
   DRAWN WIRING at all 65536 addresses (contention and open vectors refused with
   addresses named), and the 74HC family as electrical devices. A wave of
   logic-glue and retro benches is wanted. TWO GATES, in order: (a) `PLAN.md`
   Milestone 0's own rule — no new content wave while the predecessor's review
   debt is open (the verification-debt ledger is the critical path); (b) the
   engine enablers in `bw-board/ROADMAP.md` §E5 + E4.1a (gate propagation delay
   is the single biggest space-widener: ring oscillators, hazard demos, honest
   flip-flop timing). Authoring itself belongs to the examples owner and rides
   the strengthened gates (corpus execution, KCL residual, rail-short,
   net-coalesce warnings).

### 3.6 Replace the generated flasher copy with an ESM package — PLANNED, UNCLAIMED

The current arrangement is correct but unnecessarily elaborate as a permanent
architecture. `stc-compiler` has no npm package manifest or exported library
entry point; its tested reusable implementation is the 1,187-line
`docs/flash.js`. Lite consequently carries two generated `flasher.js` mirrors,
a path-scoped commit pin, a sync tool, source/origin/body identity checks, and
pin-history exceptions. That machinery makes a copied source file behave like a
pinned dependency. It should remain until a real dependency can replace it
without weakening offline use, provenance, or the device-write tests.

Preferred architecture: extract a small, DOM-independent ESM package (working
name `@brickwright/flasher`) with protocol-specific subpath exports. A dedicated
package/repository is preferred over turning the whole compiler/service
repository into a dependency: consumers should not install its hosted-service,
toolchain, documentation, and deployment surface merely to obtain browser flash
protocols. A package housed in `stc-compiler` is acceptable only if measurement
shows that its published artifact and install lifecycle are equally isolated.
Importing GitHub raw content or a CDN at runtime is not an option: it would make
hardware deployment depend on network availability, remote MIME/CORS/CSP
behavior, and a mutable external service.

Ordered work:

1. **F1 — define the library boundary.** Inventory every exported symbol and
   both current consumers. Separate transports/protocols from page/UI code and
   specify stable subpaths such as `./avr`, `./stc`, `./micropython`, `./stm32`
   and `./microbit`. Preserve dependency injection at Web Serial/WebUSB
   boundaries so tests never require a browser device. Decide the package home
   from measured packed bytes, dependency graph, install scripts, ownership and
   release/versioning behavior; record the decision before moving code.
2. **F2 — extract without semantic drift.** Move the single tested
   implementation into the package and make the `stc-compiler` browser import
   it. The existing mock-bootloader/DAP suite must execute against the installed
   package entry points, including ordered halt/part-check/erase/program/read
   mode/reset/cleanup, both 4 KiB pages, refusal before destructive traffic,
   AVR/STC/STM32 paths, and their load-bearing mutations. Compare emitted USB
   and serial command transcripts before and after; source similarity alone is
   not an oracle.
3. **F3 — adopt it in Lite at an exact revision.** Add a full-Git-SHA package
   specification and lockfile binding using the same installed-package
   provenance regime as `bw-board` and `bw-circuit-ui`. Replace Lite's dynamic
   import of `../../lib/flasher.js` with package subpath imports while retaining
   lazy chunks. Prove the real production bundle contains the required exports,
   does not include unused protocol modules, works with the network disabled,
   and produces byte-for-behavior identical flash command transcripts.
4. **F4 — retire the compatibility machinery.** Only after F2 and F3 land,
   remove both generated `flasher.js` mirrors, `scripts/sync-flasher.mjs`, the
   scoped `stc-compiler-flasher` entry in `vendor-pins.json`, and tests or history
   exceptions whose only job was governing that copy. Update
   `docs/VENDORING-REGIME.md` in the same landing. Gates must fail by name on a
   stale package SHA, wrong repository origin, lockfile disagreement, missing
   subpath export, or reintroduced generated mirror.

Acceptance is not merely fewer files. The final package must add no runtime
network dependency, preserve every supported board and refusal, keep hardware
write evidence mutation-proven, and reduce or hold the lazy flasher chunk's
compressed size. If package overhead makes that chunk larger or prevents
tree-shaking, keep the generated copy until the package boundary is corrected.

### 3.7 The 8086 tier — CORE + DISASSEMBLER LANDED 2026-09-03, the rest scoped

Full plan, survey and licence rulings in `docs/I8086-CORE-PLAN.md`; the engine
items are `bw-board/ROADMAP.md` §E6. Summary here so the roadmap is not missing
a whole CPU tier that lives only in another file.

Landed in bw-board (`f9ecac4`, `8a6a11f`, branch `feat/i8086-core`, not pushed):
`i8086.js` and `i8086-disasm.js`, ground against SingleStepTests/8086 (MIT) at
**646,000/646,000 vectors for the core and 646,000/646,000 for the
disassembler's TEXT as well as its length** — the suite ships a disassembly
string per vector, a higher standard than the Z80 and 65C02 disassemblers are
held to. **Measured 4.0 M instructions/sec**, ~12x a 5 MHz 8086. **8088 comes
free**: the ISA is identical and the differences are exactly what an
instruction-stepped core does not model.

Nothing is vendored here yet, and that is deliberate — with no adapter or debug
target importing it, `no-dead-overlay-modules` would fail it and be right to. It
rides in with the machine layer.

Scoped as THREE machines, because planning them as one is how this gets
mis-estimated:

- **Tier A — the 8086 on a breadboard** (next). 8255 PPI, machine, adapter,
  debug target, then 8259/8254 and the bus extractor. This is where an LED
  blinks from a port, where the MCU examples adapt, and what every breadboard
  reference the owner cited actually is (slador.uk: 8088 + 8284 + 8254 + 8255
  + 8259 + 74244 + 74138 + LCD).
- **Tier B — the DOS-program tier**, with no hardware in it. Measured across
  the 525-program corpus: 3,109 `int 21h` calls of which 2,862 are AH=02h/09h/
  4Ch, plus 79 `int 10h` and 26 `int 16h`. The service layer is small. **The
  gate is the ASSEMBLER** — 502 of 525 files use `.MODEL`/`PROC`/`MACRO`, which
  `bw-asm` does not speak. Do not promise the corpus before scoping that.
- **Tier C — PC/XT compatible**, for real PC software. Months. Start it when A
  and B ship and a lesson needs it.

**The comparative gap list — bw-board `ROADMAP.md` §E6.8** (surveyed 2026-09-04
against six projects: `mfld-fr/emu86`, `jeffpar/pcjs`, `dbalsom/XTCE-Blue`,
`morphx666/x8086NetEmu`, `moesay/Elegant86` and `MicroCoreLabs/Projects`;
**two of its first nine items were already stale when written and are
corrected in place there** — the CI vector grader exists, and the bootable
MS-DOS image exists and boots down two independent paths). Ordered there.

**E6.8.1 landed 2026-09-04**: an `80186` variant of the core AND the
disassembler, graded 132,532/132,532 and 172,430/172,430 against
SingleStepTests/v20 (MIT), with the 8086 unchanged at 646,000/646,000 on both
grinders and a `vectors186:` CI job. A breadboard **80188** is now a machine-
config key rather than a fork.

**Two rulings from that survey that constrain THIS repo's bundle**, both
verified 2026-09-04: `aaronsgiles/ymfm` is **BSD-3-Clause**, so Adlib/OPL2 is
the one sound-card path that could ever ship here — it may be vendored with
its notice; and `morphx666/x8086NetEmu`, though MIT, states its own audio came
from **fake86 (GPL-2.0)**, so that code must not be read. The audio blocker is
not the licence, though: our contract is `audioTone() → {hz, on}` across the
whole retro tier, and an OPL produces samples, so §E6.8.11 scopes it as an
engine-wide second audio contract rather than as a sound card. The two that touch this repo rather than the engine:
`i8086-asm.js` already builds a `symbols` Map and `i8086-disasm.js` already
accepts a `labels` Map, and **nothing joins them** — so a learner who wrote
`delay_loop:` reads `jmp 002Bh` (§E6.8.2, the cheapest item on the list); and
`I8086Machine.saveState()` exists but the UI does not offer it (§E6.8.7).
Owner-requested and landing last: **cycle-level execution as a machine config**
(§E6.8.4) — the 8086 is the one CPU here whose cycle-step button is dark, and
the accuracy/speed trade becomes a user choice expressed through the existing
`capabilities().steps` vocabulary rather than a new one.

Licence findings that constrain all three: GLaBIOS and `skiselev/8088_bios` are
GPL-3 (refused), `GREENSHELLRAGE/8086-breadboard-computer` has no LICENSE file
at all (architecture may inspire, code may not be copied), `emu8086.inc` has no
usable licence (re-implement). `microsoft/MS-DOS` 1.25/2.0/4.0 is MIT and the
Amey-Thakur `.asm` corpus is MIT per file header. **Every ROM in this tier is
ours.**

---

### 3.9 Language x device matrix — one truth for GUI and docs — PLANNED 2026-09-05

2026-11-27 follow-on: [Code execution/export capabilities](../docs/CODE-RUNTIME-AND-GAME-EXPORT.md)
add explicit runtime, host-platform and convertibility axes. A program can run
in Python while being unsupported for conversion to blocks; an imported game can
be admitted by one execution backend and refused by another. Retain the existing
native/lowered distinction without treating it as whole-program equivalence.

2026-11-28 follow-on: [LP0–LP5](languages.md#languages-across-simulator-and-silicon--2026-11-28)
reconcile these cells with actual host/Simulator/silicon routes and add explicit
runtime/artifact distribution policy. Preserve this registry; the new track adds
evidence and route dimensions rather than another capability table.

`docs/LANGUAGE-DEVICE-MATRIX-PLAN.md`. Every (language, device) cell is **native**, **lowered**
(through the dialect AST) or both; there is no refused cell, only `native: null` with a cited
reason. A frozen data module (`lib/bw-matrix/capabilities.js`) becomes the source for a
"What runs where?" GUI view, a contextual badge beside Run/Deploy, and a generated
`docs/generated/LANGUAGE-DEVICE-MATRIX.md`; conformance tests hold it to `DEVICE_GROUPS`,
`flashFamily`, the local assembler/compiler target lists and a pinned snapshot of the hosted
service. The plan's §2 is the matrix as measured on 2026-09-05 and already names three
contradictions in the tree (AVR `compile: false` vs a hosted compiler the C tab uses; the Mega
STK500v2 comment vs `flashAvrMega`; the compile-target list in `CHOOSING-HARDWARE.md`).

**Corrects §4.6 below:** the NASM front end in `i8086-asm.js` is **not** missing — it is in the
vendored tree (header line 6, bw-board `df06ddd`). What is open is narrower: pointing
`smallerc-wasm`'s output at it (plan task N2). Owner of the truth lane and the ASM reader:
lego-ac; every other task is claimable per `LANES.md`.

<!-- moved verbatim from ROADMAP.md on 2026-12-15 -->
## 3b. What an extension can reach — **TASKS 1, 2 + URL SANDBOX SHIPPED** (2026-08-28)

Full reasoning, and the verification behind each claim, in
`docs/EXTENSION-SECURITY.md`. Summary and evidence here so the roadmap is not
missing a security track that exists only in another file.

**The boundary.** Exact gallery URLs run in-process only after their fetched
bytes match the app's reviewed pin. Every unpinned URL runs in a worker without
DOM, editor-runtime or Tauri-bridge access; its dispatch channel accepts only
that worker's extension registration lifecycle and replies to calls actually
sent to it. Unknown HTTP(S) URLs still require confirmation and retain HTTP(S)
fetch/import; direct WebSockets are blocked so they cannot dial the native
loopback Scratch-Link service. Changed pinned URLs are refused.

The remaining ambient native surface belongs only to reviewed, content-pinned
compatibility extensions. A JavaScript wrapper cannot attribute calls made in a
shared page realm; real per-extension Tauri capabilities need an identity-bearing
broker or unforgeable session tokens checked in Rust.

| # | Task | Why this order |
|---|---|---|
| 1 | **Pin the gallery by content, not host — SHIPPED** | All 120 current entries have exact served-byte hashes tied to an immutable reviewed repository commit. The VM verifies before evaluation; only exact pinned URLs skip confirmation. |
| 2 | **`allowedServices` — SHIPPED** | Each Scratch-Link client may reach only the union of required and optional services declared by its latest discovery. All four bundled Web-Bluetooth extensions were audited before enforcement; no exception was needed. |
| 3 | **Native capabilities declared, not ambient** | Remaining least privilege for reviewed pinned code; requires caller attribution at a real broker/Rust boundary, not a mutable page-global wrapper. |
| 4 | **Sandbox unpinned URLs — SHIPPED** | Arbitrary URL code runs in a restricted worker; the central dispatch broker blocks forged main-service calls and cross-worker replies. |

**Not an App Store item.** Guideline 2.5.2 permits code run by
WebKit/JavaScriptCore, and Scrub — a Scratch *web browser* that also bridges
arbitrary pages to Bluetooth — has shipped since 2021 (id1569777095). An earlier
worry in this session that review might object was overstated. Do this because
it is right.

Each task is independently shippable and none blocks the next.

### 3.8 The 8086 as a FIRST-CLASS target in the GUI — ON MAIN 2026-09-04

**Merged to `origin/main` at `ce890fd83`.** The owner's three stated goals are
closed: the ASM tab is finished, pseudocode → ASM → 8086 works end to end, and
an 8086 can be **seated on a drawn board** whose extraction produces a working
machine. Five pseudocode examples ship and are offered in the picker.

**What is NOT closed, so nobody reads the above as "done":**

- **The NE2000 is not reachable from here.** It landed in bw-board (`e676520`,
  E7.3) after this tree's last vendoring, so `overlay/…/bw-board/ne2000.js`
  does not exist yet. `npm run sync:bwboard -- --dir <bw-board checkout>` is
  the fix — the plain form iterates a manifest that covers 26 of ~175 vendored
  files and would silently skip it.
- **No pseudocode verb reaches a network card**, deliberately. A learner drives
  it from the ASM tab by writing its registers, which is the lesson for a NIC
  in a way it is not for an LED. A `send`/`on receive` pair would need a
  decision about what a "message" is that has not been made.
- **Three lite UI files diverge from bw-circuit-ui and are unowned.**
  `VdpScreen.jsx` (+85/−8, holds the 8086 keyboard path upstream has never
  had), `BoardCanvas.jsx` (+24/−10), and `CircuitDesigner.jsx` — **19 ahead and
  46 behind**, so that one is a reconciliation rather than an upstreaming, and
  the sync tool's own suggestion to "upstream these patches" is wrong for it.
  See `docs/VENDOR-DIVERGENCE-BW-CIRCUIT-UI.md`.

**Status at the end of 2026-09-04.** A learner can now write pseudocode, pick
`i8086`, press play and watch it run. What they cannot yet do is DRAW the board
— that is the one remaining piece and it is a vendoring job, not a design one.

**What lowers today**, all offline through our own assembler
(`lib/bw-asm/pseudocode-8086.js`, entry `buildPseudocode8086`):

| | |
| --- | --- |
| control flow, operators, variables | 32-bit pairs — nothing narrows silently |
| `say` / `print` | the CGA text page |
| pins | `turn on/off`, `toggle`, `read`, `set <pin> to <expr>` (a LEVEL, not a voltage) |
| whole PORTs | `PORT p = P2 OUTPUT` + `set p to <n>`, `read p` |
| `wait until` | with a warning when nothing can change the condition |
| KEYPAD4X4 | an 8255 matrix scan, 0..15 or -1 |
| `PIN … ANALOG` | an ADC0809 the build adds at 300h |
| `set <pin> to <n> hz` | 8254 counter 2 and the real speaker |
| `set <pin> to <n> percent` | genuine pulses from a scheduled task, ~20 levels |
| SEVENSEG8 | eight digits, scanned by the scheduler |
| **more than one WHEN script** | a PREEMPTIVE scheduler; the build adds a PIC + IRQ0 timer |
| `WHEN <pin> pressed/released` | an edge, one task each |
| `WHEN I receive` | one byte per message, no queue needed |
| `WHEN <key> pressed` | one pump task reads the keyboard; hats watch what it read |

**Refused by name, with reasons that are about the hardware:** sprites, DEFINE,
lists, strings in variables, `join`. A DAC has no pseudocode caller *by
decision* — `ANALOG` is input-only on an 8051, so making it bidirectional here
would reseat onto an STC and lose half its meaning. It is reachable from the
ASM tab, which is a legitimate home rather than a consolation.

**A DECLARATION CAUSES HARDWARE TO APPEAR, AND THE BUILD SAYS SO.** An ANALOG
pin adds a converter; a second script adds an interrupt controller and rewires
the timer. Both are returned in `chips` and named in a warning. A silently
added chip is the same failure class as a silently chosen default.

**Three refusal reasons turned out to be wrong rather than expensive**, and all
three were written before the scheduler existed and never revisited when it
arrived: broadcast "needs a queue" (it needs none — the receiver is already a
task watching one byte); the key hat "needs the keyboard's own edge" (a pin has
a level so a hat must manufacture an edge, but DOS hands over a QUEUE of
keystrokes and each arrival is already an event); and the display's scan
"lives in the Timer-0 ISR" (it lives in a task now). Worth re-reading every
refusal whenever a capability lands.

**CLOSED:** the 8086 can be seated on a drawn board in Lite. The palette offers
the Intel 8086 and 8255 PPI, the registered sidecars carry their DIP geometry,
and the circuit tier contains the subsystem reseat transform and an executable
6502-to-8086 equivalence gate. The older text here predated the guarded
bw-circuit-ui sync and must not be used to schedule another palette lane.

Three steps, in dependency order, each with what already exists under it.

**WHAT IS ALREADY DONE, so nobody rebuilds it.** The local assemble route
(`lib/bw-asm/assemble-route.js`) sends 8086 source to the vendored
`i8086-asm.js` and everything else to the hosted service — the ASM tab's ▶
already assembles 8086 locally and runs it on a DOS bench. Six example
programs ship with attribution. Six ROMs are served from `static/roms`. The
debug target, extractor, video for all five cards and the keyboard are wired.

#### 3.8.1 The ASM tab — KEYBOARD AND GRAPHICS LANDED 2026-09-04

**Two of the three gaps are closed, and one of them was never what it said.**

**The keyboard was already wired and the entry was stale.** `debug-runner.js`
overrides `runner.sendSerial` to call `bench.sendKeys`, and the bench sets
`blockOnKey: true`, so a program in INT 21h/AH=01h genuinely blocks and wakes
on the next service call. Measured: a program that waits sits at 200,000 steps
with no key, then completes and echoes on `sendKeys('K')`. What was actually
missing was an EXAMPLE that asks for one — now `keys`, which reads until ESC
and prints each character's hex code.

**The graphics example is in: `mode13`.** 49 bytes, 320x200x256 at A000:0000,
an XOR texture, INT 16h to wait, mode 3 restored before exit. Verified as 245
distinct colours sampled across the frame rather than "the mode was set" — a
uniform fill would pass the second check and show nothing.

**AND THE REASON THERE WAS NO GRAPHICS EXAMPLE WAS NOT THAT NOBODY WROTE ONE.**
`examples.js` imported the NAMED export `I8086_EXAMPLES` — upstream's six,
under Amey Thakur's attribution — and never the default, which adds ours. So
`pins` (written earlier) shipped in the file and was offered nowhere: not in
the ASM tab, not in `ALL_ASM_EXAMPLES`, not in the local-assembly gate. Fixed;
the gate now pins our ids by name, because `length >= 5` passed on upstream's
six alone and said nothing about ours.

**CLOSED:** the circuit palette offers `i8086` and `i8255`, with registered
parts-data sidecars and explicit simulation capability labels. The active-HIGH
RESET and no-native-GPIO constraints remain part of the circuit contract, not
missing palette work.

#### 3.8.2 Pseudocode → ASM → 8086 — LANDED 2026-09-04

**All four sub-steps below are done, and one of them was settled the opposite
way from how it was scoped.** What ships: `lib/bw-asm/pseudocode-8086.js`,
entry `buildPseudocode8086({project, source})` → `{bytes, format, chips, asm,
warnings}`, entirely offline through our own assembler.

**The tick (sub-step 1) is not one answer but two, and the second was scoped
as impossible.** A single script waits with INT 15h/86h, which blocks — fine
when there is nothing else to run. More than one script gets a PREEMPTIVE
scheduler: one stack per script, switched by a timer interrupt on vector 70h,
with the PIC and an IRQ0-wired 8254 requested per-program through `chips`.
DECISION 1 in that file had concluded two scripts were impossible because the
8254 "cannot interrupt" here; it can, once the program asks for the PIC, and a
cooperative version was possible even before that because the counter can be
READ. The rate is MEASURED at startup, never assumed — assuming it made every
wait 4.19× short while every ordering test stayed green.

**Variables (sub-step 2) are 32-bit pairs, so nothing narrows silently.**

**The block set (sub-step 3) is `SUPPORTED`, and a refusal names the block and
prints the list.** Lowering today: the control flow, the operators, `say`/
`print`, pins (`turn on`, `toggle`, `read`, `set <pin> to <expr>`), whole
PORTs, `wait until`, `set <pin> to <n> hz` (real 8254 + speaker), KEYPAD4X4 as
an 8255 matrix scan, `PIN … ANALOG` through an auto-added ADC0809, multiple
WHEN scripts, `WHEN <pin> pressed/released`, and broadcast. Refused by name:
`setpwm` (a DAC would be a substitution, not PWM), `WHEN <key> pressed` (the
DOS queue reports presses, not edges), sprites, DEFINE, lists.

**Pin I/O (sub-step 4) is the P1/P2/P3 → 8255 A/B/C mapping**, which is what
makes a reseat a DEVICE-line change rather than a rewrite.

**A DECLARATION CAUSES HARDWARE TO APPEAR, and the build says so.** An ANALOG
pin adds an ADC0809 at 300h; a second script adds a PIC and rewires the timer.
Both are returned in `chips` and named in a warning, because a silently added
chip is the same failure class as a silently chosen default.

#### 3.8.2-old Pseudocode → ASM → 8086 — the original scoping, kept for the record

Today: pseudocode → `generateC` → a HOSTED compiler → binary. That chain has no
8086 back end and cannot grow one — there is no ia16 C compiler in the service,
and adding one is a toolchain problem, not ours.

**So the 8086 does not go through C at all.** The path is pseudocode → 8086
assembly → our own assembler → the machine, entirely local. That is not a
workaround: it is strictly better where it applies, because the assembler is
differentially tested against MASM 1.10 and NASM 2.16 and needs no network.

What makes it tractable is that `generateC` already does the hard part — it
lowers each WHEN block to a state machine over a millisecond tick. A
`generate8086Asm` emits the same state machine in our MASM subset. The
sub-steps:

1. **The tick.** C's `while(1)` over a ms counter becomes the 8254's 18.2 Hz
   tick, or a tighter counter if a lesson needs one. This decides what "wait 1
   second" means and must be settled before any codegen.
2. **Variables.** Pseudocode variables are 32-bit in the C path; the 8086 is
   16-bit. Either narrow with a stated limit, or emit 32-bit arithmetic as
   pairs. **Narrowing silently is the one thing that must not happen** — a
   counter that wraps at 65535 where the Scratch version reaches 100000 is a
   program that runs and is wrong.
3. **The block set that lowers.** Not all of it will. The honest deliverable is
   a list of blocks that DO lower and a refusal by name for the rest, in the
   shape `i8086-asm.js` already uses for unsupported directives.
4. **Pin I/O.** `set pin 13 high` is an 8255 port write on this tier, not an AVR
   register. That is a per-board mapping, so it needs the extracted machine's
   chip list — which the extractor already produces.

#### 3.8.2b Pseudocode → C → 8086 — the route most learners will actually take

3.8.2 above routes pseudocode to assembly. **That is the wrong default for a
child**, and the owner is right about it: almost nobody learns assembly first,
and every other device in this app reaches the machine through C. An 8086 that
can only be programmed in assembly is a museum piece next to the Arduino.

So both routes ship, and they serve different people. THREE DOORS, and two are
open:

**1. The hosted compiler already does this — it is a service change, not engine
work.** `stc-compiler.vercel.app` compiles C for 8051, AVR and STM32 today. Add
`ia16-elf-gcc` server-side and real 8086 C works immediately. The licence
question that stops people does not arise: **a GPL COMPILER running on a server
does not affect the binaries it emits** — that is how every compiler service on
earth works, and it is the same relationship gcc has with every proprietary
program ever built with it. The client side of this is small: `asmRouteFor`
already picks hosted-vs-local, and a C build for an 8086 target is one more
hosted request with `target: 'ia16'`.

**2. Compile our OWN C, which is a far smaller job than compiling C.**
`generateC` emits a subset WE author: no pointers, no malloc, no structs,
`int` variables, and a state machine over a millisecond tick. A compiler for
that subset is a term rewriter, not a C front end, and it shares the whole back
half with 3.8.2 — both end in our MASM-subset assembler. This is the offline
path, and offline is not a nicety: it is what works on a school network.

**3. SmallerC — VERIFIED 2026-09-04, and it is now the RECOMMENDED door.**

Cloned, licence read, compiler built, output disassembled. Every claim below is
measured rather than reported:

- **BSD-2-Clause**, `license.txt`, two conditions and no advertising clause.
  Vendorable with attribution.
- **It emits 16-bit DOS code**: `-dost` (tiny/.COM), `-doss`, `-dosh`,
  `-seg16`, `-flat16`.
- **It emits NASM syntax** — `bits 16` at the top of the file — and we shipped
  a NASM front end this same day. The two halves were built independently and
  meet exactly.
- **The output is 8086/186-clean.** A `for` loop calling a function compiled
  to: `add call cmp inc jge jmp leave mov push ret sub`. Every one is an 8086
  instruction except `leave`, which is an 80186 — and the 186 variant landed
  this same day too. **Zero 32-bit registers** in the output, so the doc's
  "80386+" refers to the 32-bit models, not to this path.

**The ONLY thing standing between it and running is linker directives.** Our
assembler refuses `GLOBAL` by name — correctly, since it assembles straight to
a flat loadable image and there is nothing to export to. So the work is a
flat-image lowering of `SECTION .text/.bss` + `GLOBAL`/`EXTERN`, which is a
small, bounded piece rather than a compiler.

Where SmallerC RUNS is a separate question with two answers, and neither is
blocking: server-side beside the existing hosted compiler (trivial, it is plain
C), or compiled to WASM for the offline path (it is self-hosting C, so this is
ordinary Emscripten work). **Ship it server-side first and WASM it later** —
the same order as door 1, and it gets real C onto the 8086 sooner.

**RECOMMENDED ORDER, REVISED once door 3 was verified: 3, then 2 if offline
matters more than breadth.** SmallerC is permissive, emits the exact dialect we
just taught the assembler, and produces code our core already runs. Door 1
(ia16-gcc, hosted) remains the fallback if SmallerC's C subset turns out too
small for a lesson — it is a real C compiler with real limits, and nobody has
yet compiled anything larger than a loop through it here.

**THE CONSTRAINT BOTH ROUTES SHARE, and it is the one that must not be fudged:
pseudocode variables are 32-bit and the 8086 is 16-bit.** Narrowing silently
gives a counter that wraps at 65535 where the Scratch version reaches 100000 —
a program that runs, produces wrong numbers, and blames the learner. Either
emit 32-bit arithmetic as register pairs, or refuse the narrowing by name in
the shape `i8086-asm.js` already uses for unsupported directives. `ia16-gcc`
gets this right for free, which is a genuine argument for door 1 beyond speed.

#### 3.8.3 Circuit examples that RESEAT onto an 8086 — LANDED

The owner's framing: an example currently drawn around a Nano, a Pico, a 6502
or an STC should be reseatable onto an 8086 in place. That is the thing that
makes the tier a teaching object rather than a demo.

**It is a harder ask than it sounds and the reason is worth stating: the CPU is
not the only thing that changes.** A Nano example uses AVR pins directly; an
8086 has no GPIO at all and needs an 8255 beside it. So "reseat" means
substituting a SUBSYSTEM — CPU plus its port chip plus the address decoding —
not swapping one part. The parts exist (8255, 8259, 8254, and the boards),
which is why this is scoped rather than speculative.

Sub-steps: a part-level equivalence table (AVR pin ↔ 8255 port bit); a reseat
that rewrites the netlist rather than the schematic image; and a gate that the
reseated example still extracts to a machine that runs. **The gate is the
deliverable** — a reseat that produces a board which extracts but does not run
is the failure this tier keeps finding in other forms.

That deliverable is present. `model/reseat.js` infers and lifts the active CPU
subsystem, preserves the external net identity, and drops in an executable
8086/8255 subsystem. `test/reseat-gate-generated-8086.test.mjs` compiles the
8086 side from pseudocode and compares its eight-LED walk with the 6502
baseline; `test/pseudocode-8086-reseat.test.mjs` separately holds every shipped
STC example to RUNS or a named refusal. What remains is product content such as
the P7b VGA/keyboard examples, not the subsystem transform.

#### 3.8.4 8086 performance follow-up — ORDERED 2026-09-05

The authoritative measurements, activation thresholds and correctness gates
are in `docs/I8086-CORE-PLAN.md` under “Performance decision and next
roadmap”. The design decision is settled: DOS uses the explicit boundary-step
adapter and `runFor()` uses an exact, unrounded CPU-cycle deadline. They stay
together and are not a user preference. Cycle-unit budgeting of the fast core
is not the future cycle-accurate BIU/EU mode described in
`docs/FULL-DEBUGGER-ARCHITECTURE.md`.

Next tasks, in order:

1. **Evaluated and rejected (2026-09-05).** The no-`onInstruction` machine-step
   fast path passed the full upstream matrix, but Lite `89a7e5e91` changed
   neither desktop nor mobile p50/p95 and moved aggregate `runMs` by only
   +0.8 ms over 182 samples (about 4.4 µs/sample, below timer resolution).
   It was reverted; reconsider only with P3's repeated, throttled evidence.
2. **Evaluated and rejected (2026-09-05).** Conditional interrupt arbitration
   passed the full matrix and moved aggregate `runMs` in the favorable
   direction, but desktop/mobile p50 and p95 were unchanged and the deltas
   were only about 5.7/1.3 µs per sample—below 0.1 ms timer resolution. It was
   reverted pending P3's repeated, throttled evidence.
3. **Complete (hosted run `33948023807`).** The benchmark runs three fresh
   contexts each for desktop, mobile and an honestly labelled 4× renderer-CPU
   throttle, retains every raw receipt, reports median/min/max/range, and
   records transfer, encoded-body and decoded-body sizes. The throttled case
   does not claim to emulate RAM, core count, network or a named phone. All
   nine receipts passed; median speed remained about 30.35× XT, including the
   throttled profile.
4. **Complete (hosted run `33951019292`).** Benchmark-only `BoardCanvas`, host,
   fit, resize, board-state and declaration marks account for 14/15
   desktop/mobile CircuitDesigner commits. `designer:board-ready` dominates at
   11 commits; resize/fit owns only 1–2. Normal sessions retain their original
   React hierarchy and allocate no trace state.
5. **Not activated.** P4 did not identify resize/fit work as material, so the
   duplicate canvas observers stay unchanged. Reconsider only if later
   repeated evidence crosses that dependency gate.
6. **Complete (baseline `33952110716`, post-split `33953002119`).** CI webpack stats attribute
   11.52 MiB of uncompressed eager JavaScript: scratch-vm 4.86 MiB, render
   fonts 1.31 MiB, asset-library data 0.72 MiB and text-encoding 0.60 MiB are
   the leading owners. The evidence-backed eager split reduced those scripts
   to 4.73 MiB (−59%) and the cold DOS journey from 16.0 to 10.78 MiB. The
   dedicated 22.1 KiB DOS chunk stays non-initial and clean; all nine causal
   selection/assembly/attach receipts attribute six scripts and contain zero
   unrelated CPU, solver or device-catalogue modules. CI now enforces both
   claims. The separately reported broad graph belongs to the intentionally
   visible circuit preview, not the DOS attach path.
   **Follow-through:** the target picker now imports dependency-free
   `bw-board/target-kinds.js` in its own `bw-debug-target-kinds` chunk instead
   of importing the broad board barrel merely to obtain labels. The old root
   and factory exports remain compatible. This removes an accidental load
   edge; hosted run `33959505220` confirmed a 1.7 KiB non-initial metadata
   asset while the broad graph remained separately attributable.
7. **Not activated (2026-09-05).** P6 leaves the engine at about 30.34× XT;
   desktop/mobile median execution totals are 4.7/4.9 ms across roughly 180
   pumps, and earlier P1/P2 deltas remained below timer resolution. Keep the
   deferred engine/JIT/worker hypotheses closed until a workload crosses its
   documented activation threshold.
8. **Complete (hosted performance step `33964040918`).** No-pin i8086 target
   selection used to fetch the 734,682-byte `sb3-creator.js` chunk in all nine
   runs merely to fill an unread compatibility cache. The obsolete producer,
   cache and lookup are gone; action-time retarget, compile, conversion and
   export keep the lazy compiler door. All nine post-change receipts contain
   zero compiler assets before Circuit opens, at 7,402,809 pre-Circuit bytes
   and 397,929 DOS-load bytes. The overall workflow is red only on the existing
   i8254 capability-report mismatch; its build, corpus, smoke, production 8086
   browser proof and performance step passed.
9. **Complete (hosted runs `33964687451`, `33965722132`).**
   `pseudocode-examples.js` was 265,252 encoded bytes in all nine accepted ASM
   journeys because Code reveal fetched it for a closed Tools picker. It now
   loads only when the no-device Tools menu is open or restored-game controls
   need it, with shared retry, stale-request and unmount guards. All nine new
   receipts contain zero example/compiler chunks before Circuit and measure
   7,148,596 pre-Circuit bytes, 254,213 below P8, at 30.31–30.35× XT. The
   browser journey separately proves Code keeps the chunk cold, opening Tools
   fetches and populates it exactly once, and reopening Tools reuses it.
10. **Complete (hosted run `33966231689`).** CodeMirror's C/C++, Python and
    JavaScript grammars contributed 266,069 webpack-source bytes to the Code
    chunk during an ASM-only journey. Pseudocode/BASIC/ASM remain synchronous;
    the optional grammars now occupy three named, non-initial chunks totalling
    236,210 emitted bytes, with a generation/dispose guard and plain-text
    failure fallback. All nine ASM receipts contain zero optional grammar,
    example or compiler chunks; pre-Circuit payload is 6,899,540 bytes, down
    249,056 from P9, at 30.32–30.35× XT. The editor gate loaded all three on
    demand and the hosted ownership ratchets passed.
11. **Complete (baseline `33967333844`, accepted run `33973982315`).** Store construction imported the
    lazy paint editor's reducer eagerly, pulling 533,665 bytes of `@scratch/paper`
    and 104,459 bytes of scratch-paint source into first load. Baseline run
    `33967333844` measured first-Costume PaperCanvas readiness at 390.5 ms with
    50/55 ms activation tasks. The final staged loader installs the real reducer
    through a store-local `replaceReducer` manager, yields, then loads PaintEditor
    through a distinct named bridge, with shared retry and stale/unmount guards.
    Hosted ownership reports 1,484,050 source / 850,000 emitted bytes, all
    non-initial; all nine ASM receipts contain zero paint assets and fall to
    6,543,080 pre-Circuit bytes, 356,460 below P10. First Costume is 379.7 ms
    with one 61 ms task, real Matrix state and a green vector/bitmap
    draw/save/reload round trip, passing every 449.075 ms / 1 s / 100 ms limit.
12. **Evaluated and rejected (hosted run `33975427592`).** A direct ES `List`
    entry reduced initial `react-virtualized` ownership from 350,770 to 119,874
    source bytes and excluded all unused widget families, but the emitted
    pre-Circuit payload moved only 6,543,080 → 6,470,989 bytes: 72,091 bytes,
    below the predeclared 75 KiB floor. It was reverted rather than moving the
    threshold after measurement. Reconsider only with P14's full deferral.
13. **Evaluated and rejected** (baseline `33977434631`; candidate
    `33978075908`; narrow-leaf probes `33978936366`, `33980214089`). Upload-only
    sanitation removed 389,434 initial emitted bytes and 389,414 pre-Circuit
    bytes, kept 30.34x XT speed, and passed hostile-byte removal, no-external-
    request, rendering and save/reload checks. Its working first upload was
    84.9 ms with no long task, however, versus the same-probe eager 65.7 ms:
    29.2% slower and above the declared 75.555 ms limit. Narrow css-tree leaves
    removed MDN data and shrank the lazy asset to 74,324 bytes, but repeatedly
    blocked the production browser upload path. Reverted rather than relaxing
    either latency or correctness.
14. **Evaluated and rejected** (baseline `34044706850`; candidate
    `34045069712`). Deferring the complete List/Grid body saved 108,309 initial
    emitted bytes (4,520,399 → 4,412,090) and moved 119,874 source bytes out of
    the initial graph. The 1,000-row proof passed hidden zero-fetch, one-request
    caching, 300×300 geometry, bounded rendering, scroll/edit/remove, failure
    preservation and retry with no long task. Activation nevertheless measured
    136.9 ms against the same-probe eager 101.8 ms baseline: 34.5% slower and
    above the declared 117.07 ms ceiling. Reverted at `31a290564` rather than
    moving the threshold after measurement.
15. **P15 evaluated and closed.**
    - **P15a tutorial runtime — evaluated and rejected** (baseline
      `34046270772`; candidate `34047017108`). One retryable chunk isolated
      145,612 source / 103,513 emitted bytes and reduced initial JavaScript
      4,521,229 → 4,425,177 (96,052 bytes). Hidden zero-fetch, 29-deck content,
      both deep links, navigation, dedupe, failure/retry and stale-close without
      hidden Redux hydration all passed with no long task. Five cold first-open
      samples had a 190.2 ms median, however, versus 151.3 ms eager: 25.7%
      slower and above the declared 173.995 ms ceiling. Reverted at
      `3d4bce5d5` rather than relaxing the limit.
    - **P15b asset-library UI — not activated; dependency/size gate failed.**
      Exact import review corrected the earlier estimate: the five movable
      containers plus route-private tags/icons total only about 31,131 source
      bytes. The roughly 46 KiB shared Library/LibraryItem chain stays initial
      because eager Tips consumes it, while extension connection metadata stays
      initial for Blocks, alerts and ConnectionModal. Moving Tips as a sixth
      consumer raises the unminified ceiling only to roughly 79 KiB, repeats
      P15a's latency-sensitive path, and serializes a UI fetch before P6's
      existing manifest fetch. That cannot plausibly clear the declared 76,800-
      byte emitted floor, so no runtime or hosted baseline was built. Reconsider
      only when the eager Tips dependency disappears or ownership grows.
16. **P16a evaluated and rejected** (baseline `34049223633`; candidate
    `34049943831`). Four separately packed AJV 6 validators produced zero
    differences across 534 validator and 122 full-parser comparisons; normal
    build, corpus and light-browser jobs were green, and webpack proved zero
    compiler/schema modules. The generated closure was 554,526 source bytes,
    however, because project and sprite roots duplicated their SB2/SB3
    definition functions. Initial emitted JavaScript grew 4,543,936 ->
    4,573,012 bytes instead of falling below the declared 4,467,136 ceiling.
    Reverted at `72a01c3f0`; no failed candidate was deployed.
    - **P16b shared multi-root emitter — evaluated and rejected** (hosted runs
      `34050733307`, `34050865216`). Cycle-safe late wiring and an executing
      cyclic-schema guard worked, but identity interning could not merge the
      structurally repeated functions AJV compiles independently for each root.
      The 315,452-byte shared module was larger than P16a's 284,144 raw output,
      so the predeclared source gate stopped both runs before webpack. An
      independent holder-based emitter preserved the same 534 validator and 122
      parser comparisons but emitted a 4,630,154-byte GUI asset, also above the
      4,467,136 ceiling; it was discarded locally. P16c now measures structural
      equivalence without changing emitted code.
    - **P16c structural census — stopped at source preflight.** The cycle-aware
      partition found 30 nodes and 18 exact classes. Representative bodies,
      schemas, patterns and defaults total 177,151 bytes, already 13,311 above
      the 163,840-byte ceiling before wiring overhead. No canonical emitter,
      build or hosted run was started. P16 is closed unless a different
      representation supplies a new measured size hypothesis.

**Debugger-only circuit deferral — complete (hosted performance step
`33962284105`).** The existing nine fresh-context receipts proved that the
default `right` layout fetched 1,604,171 encoded bytes of `bw-board.js` and
`bw-circuit-ui.js` before the Circuit click—14.2% of its cold-to-runner bytes
and well above the 512 KiB activation floor. `right`/`solo` now load the
debugger without the hidden designer; File actions, circuit starters, the
dedicated Circuit tab, and `top`/`off` previews still wake it. Debugger faces
have their own 21,724-byte chunk instead of sharing the full designer label.
All nine post-change receipts contain zero broad circuit assets before the
click and zero unmatched or forbidden causal modules; pre-Circuit bytes are
8,122,239. Median emulator speed remains 30.34x XT. The full workflow was red
only on separately introduced capability-report and dead-module unit failures;
the performance step, focused debugger, vendor, and corpus jobs were green.

Every performance change gets an isolated GitHub Actions receipt. Full builds,
browser profiles and repeated timing runs do not run on the VPS.

## Verification of 19 December 2026

Checked on main `cd11d893e` for the PLAN.md "(verify whether done)" audit.

- `pc84-led-herz`: done. Lite's `circuit.json` is byte-identical to sb3-creator's (blob
  `cf36e276`), where `test/rail-short.test.mjs` keeps `KNOWN_SHORTS` empty, so the static
  rail-short check lives in the examples' source of truth.
- `ne2000.js`: done. bw-board is now a package (`cw-board#41f70fff`), which has `src/ne2000.js`,
  and `bw-debug/i8086-dos-bench.js` wires `kind: 'ne2000'`.
- Divergence files: done. They were upstreamed on 2026-09-05 (see that lane), and
  `VdpScreen.jsx`, `BoardCanvas.jsx` and `CircuitDesigner.jsx` are no longer in Lite's tree.
- asm symbols in the disassembler: not done. No code under `overlay/scratch-gui/src` passes the
  assembler's `symbols` as disassembler `labels`. Kept open in PLAN.md.
- 74-series wave: blocked on the Milestone 0 review-debt rule (Wave 7 is still open) and the
  bw-board gate-delay enablers. Kept open as blocked.
