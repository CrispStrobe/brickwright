# Code tab · Portable BBC BASIC with inline Z80

This continues the [inline BASIC lane](2026-12-10-code-basic-6502.md).
Codex owns the assembler profile, lessons, CodeMirror integration, worker
debugger, GUI mirrors, offline project checks and related packaging on
`feat/code-basic-z80-asm`. The base is [#2651](https://github.com/CrispStrobe/brickwright/pull/2651)
at `4485277e`, stacked above #2609. Keep the integration hold. Reconcile
the shared supplier revision with the Electron work before merging.

The [CrispBASIC #164](https://github.com/CrispStrobe/crispbasic/pull/164)
intake matches all 2,219 files at `34f2d7f76afebab7f9fe6b93dbd68c32bc0b58a8`.
That supplier pins the MIT CPU and assembler from
[bw-board #864](https://github.com/CrispStrobe/bw-board/pull/864)
at `2ff37c4ac7a9508f246495e0463dca659d1b7ff3`. The existing board catalogue,
BBCZ80 machine, ROMs, firmware and default BASIC selection are unchanged.

## Qualification

- Run the [editor and offline checks](../docs/BBC-BASIC-6502.md#scope-and-checks).
  Follow both HL banks across EXX and verify that a table write, switching
  processors, stopping a running worker and restoring edited source all work.
- Verify all 72 runtime files and 26 compiler files. Check the Circuit
  manifest revision, GUI mirrors, interpreter and compiler. Keep the
  guest and execution engine out of the compiler-only package.

## Local results on 10 December 2026

The production-mode Webpack build with minification disabled passed the
asset checks, including three entry scripts and 654 lazy chunks. Chromium
141 ran all 32 lesson and CPU combinations with the HTTP server closed.
It restored all three edited projects in an independently warmed browser.
The Z80 trace showed HL′ = &002A at 170 T-states and the edited project
printed 63. There were no page errors or service requests.

Switching from a finished CMOS lesson to Z80 exposed a one-render mismatch
between the previous CPU state and the new register panel. The editor now
checks the revision before passing a snapshot. The browser regression
exercises both directions after a finished run, in addition to cancelling
a paused worker on a profile change.

## MOS and real arguments on feat/code-bbc-mos

The follow-up stacks on [#2652](https://github.com/CrispStrobe/brickwright/pull/2652)
at `c5f3430c`. Keep the #2609 integration hold and coordinate the supplier
pin with the Electron work. The two parent branches now both pass the 29
local harness checks after restoring the standalone profile lookup.

[CrispBASIC #166](https://github.com/CrispStrobe/crispbasic/pull/166) at
`d092cbae4c4bb7f06da6e011301e858a352c46f8` supplies 2,239 tracked files.
It incorporates the CPU service entries from
[bw-board #865](https://github.com/CrispStrobe/bw-board/pull/865).
The local checks cover 73 runtime assets, 26 compiler assets and the Circuit
manifest. The Code debugger still uses the source worker. The separate
compiler supports Z80 on the two portable WebAssembly targets.

A Chromium 141 component run exercised the React debugger and real worker
for 15 NMOS, 19 W65C02 and 5 Z80 examples. Seven edited runs with German
controls checked the character W, the name Grace with its trailing CR
and the exponent change from 3.625 to 7.25. Both 6502 examples continued
to 14.5. The [full browser script](../scripts/verify-code-basic-6502.mjs)
now expects all 39 combinations. Repeat the assembled offline editor
and three project imports on this revision before release. The earlier
32-example result above belongs to the previous revision.
