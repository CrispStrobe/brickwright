# Run assembly subroutines from BASIC

Choose [Acorn Electron](ELECTRON.md), NMOS 6502, W65C02 or [Z80](Z80.md) in the standalone lab. The
[Z80 walkthrough](Z80.md#follow-the-product-through-exx) covers alternate
registers, indexed instructions, a memory table and stack operations.
The examples below use the two 6502 profiles. See the
[Z80 compiler and debugger](Z80.md#compile-and-debug-the-same-listing)
for the same workflow with register pairs.

[Multiply](nmos6502/multiply.bas) builds the same routine twice, first with
7 and then with 9. Look for the changing operand of ADC at &2008. With X=6,
USR returns the product in the low byte. With X=10, CALL writes it to the
last byte of the DIM block. The third call exercises the forward branch
that skips the loop when X=0.

The [BBC MOS guide](MOS.md) covers keyboard input, text-screen readback,
virtual clocks and watched OSWORD writes. Try the two MOS lessons or
the [five-byte real exercises](INTERPRETER.md#pass-a-real-number-by-reference).

## Offline 6502 Lab

After installing the development dependencies, build the lab once.

```sh
npm ci
npm run package:assembler
```

Open `.build/CrispBASIC-6502-Lab.html` directly in a browser. The file
contains its own worker, CPU, parser, examples and license notices. It runs
the [editable BASIC subset](INTERPRETER.md#basic-subset) without a compiler or
network connection. The lab is a standalone client of the worker API.
[Brickwright's Code tab](https://github.com/CrispStrobe/brickwright/pull/2651)
uses the same worker API. See its [walkthrough](https://github.com/CrispStrobe/brickwright/blob/feat/code-basic-6502/docs/BBC-BASIC-6502.md) for the profiles available in that build.

1. Select **Trace multiply**. BASIC pauses on physical line 22 after
   assembling the routine. The operand byte at `&2008` is `07`.
2. Select **Step into** to execute LDA. Open **Stack** to inspect page
   one. Select **Continue** to catch the first write of 42 at `&201F`.
   **Next BASIC** returns to line 23. Select **Reset** to remove stops.
3. Change `base%=7` to `base%=30` and run. Expect 180, 44, 0, 192, 64 and
   0. Save the modified source with **Save .bas**. Use **Open** to reload it.
4. Select **CALL parameters** and enter `0700` as the watch address.
   At the stop, guest RAM holds 42 and BASIC still shows zero. Step back
   to BASIC and inspect the updated number, string and array. The
   [parameter guide](CALL.md) explains the memory layout.

Click a line number for a BASIC breakpoint or a listing address for a CPU
stop. Click the bytes to navigate back to the corresponding source. The
listing retains up to 2,048 distinct destinations. A star marks bytes changed
after assembly. Use **Ctrl+Space** inside brackets for mnemonics or labels.
Cycle ranges in the editor come from running the instruction against the
pinned CPU with different flags and page crossings. F5 runs or resumes,
F11 steps, F10 returns to BASIC and Esc stops the current worker.

The other lessons cover changed instructions, nested subroutines and
numeric input. Switching lessons keeps edits in this window. Download
a copy to keep an edit after closing the page.

## Try the W65C02

Choose **W65C02** in the CPU menu. The first selection opens
[Bit flag](w65c02/flag.bas). Enter `203F` in **Watch write** and run.
Line 13 stores `2A` after 22 cycles. Continue and compare the two printed
values. The first comes from the accumulator via `USR`, the second from
the final byte of the allocated block. Both are 42.

Clear the watch. Replace `SMB3 &70` with `RMB3 &70` and run again. Both
values are zero because `BBS3` now takes the fall-through path. For a
closer look, watch `0070` and step from the second write into the bit
branch. Choose NMOS 6502 and run that same lesson to see the diagnostic
on `STZ`. Switching CPUs stops the old worker and returns to the last
lesson for that CPU. Each lesson keeps one draft in the open window.

## Compile the program to WASM

Select `nmos6502`, `w65c02` or `z80` explicitly at compile time and again when
running a module. Both `wasm32-wasi` and `wasm32-brickwright` support these
processors with the binary64 numeric profile.

Use Node 22 or later from the repository root. To build the application, put
Emscripten's `emcc` on PATH or set `WASI_CC` to a WASI SDK clang. The emitted
WASM and its JavaScript modules then run offline.

```sh
node bin/crispbasic.mjs compile examples/assembler/nmos6502/multiply.bas \
    --target wasm32-wasi --assembler nmos6502 -o multiply.wasm

node --input-type=module <<'JS'
import {readFile} from 'node:fs/promises';
import {runCompiledWasm} from './src/compiled-wasm.mjs';

const result = await runCompiledWasm(await readFile('multiply.wasm'), {
    assembler: 'nmos6502',
    onAssembly({pc, bytes, opt}) {
        if (pc === 0x2007 && opt === 2) console.error('ADC operand', bytes[1]);
    }
});
process.stdout.write(result.stdout);
process.stderr.write(result.stderr);
process.exitCode = result.exitCode;
JS
```

Expect 42, 70, 0, 54, 90 and 0 on stdout. The two operand observations on
stderr should be 7 and 9. Try changing `base%=7` to `base%=30`. The first
CALL then writes 44 since the CPU keeps the low byte of 300. To inspect
generated C without a toolchain, use `--emit-c -o multiply.c`.

For the bit example, compile with the W65C02 profile and the WASI debug hooks.

```sh
node bin/crispbasic.mjs compile examples/assembler/w65c02/flag.bas \
    --target wasm32-wasi --assembler w65c02 --debug -o flag.wasm
node examples/assembler/debug.mjs flag.wasm
```

The terminal debugger reads the CPU from the imports. Enter `w 203f` then
`c`. The store at `&200E` writes `&2A` on line 13 after 22 cycles. Enter
`o` to return to BASIC line 18 and `c` to finish. For a regular build
omit `--debug` and pass `{assembler: 'w65c02'}` to `runCompiledWasm`.

## Step from BASIC into the loop

Build the example with debug hooks and start the [terminal debugger](debug.mjs).

```sh
node bin/crispbasic.mjs compile examples/assembler/nmos6502/multiply.bas \
    --target wasm32-wasi --assembler nmos6502 --debug -o multiply-debug.wasm
node examples/assembler/debug.mjs multiply-debug.wasm
```

1. At the entry stop, enter `b 22`, `w 201f` and `c` on separate lines.
   Execution pauses before the first USR expression.
2. Press `s` to execute LDA. Check the source line, PC, registers, flags,
   stack pointer and cycle count. Press `c` to run until STA writes
   `&2A` to `&201F`.
3. Enter `o` to return to BASIC. At line 23, `v` shows BASIC variables.
   Enter `b 22` and `w 201f` again to clear both stops. Continue with `c`.

A BASIC breakpoint uses a physical source line and stops before execution.
`a 2007` stops after the instruction at that hexadecimal PC. `w` stops after a
write. `n` and `o` advance to the next BASIC hook. Other active stops can
interrupt them. `?` shows help and `q` ends the session. This example uses
synchronous hooks in a single WASM instance. Standard input belongs to the
debugger, so use a program that needs no keyboard input. BASIC stdout and
the debugger transcript on stderr stay separate.

## Programming model

The compiler option `{target: 'wasm32-wasi', assembler: 'nmos6502'}` also
works with the `wasm32-brickwright` compilation target. Select the profile
again on the host. The existing restricted interpreter and native runtimes
retain their own behavior. See the [native, Z80 and Pico lessons](EXISTING.md).

- Put `[` at a statement boundary. Separate instructions by colons or
  newlines. A semicolon starts an assembler comment to end of line. A dot
  defines a numeric BASIC variable at P%. Labels are case sensitive and
  must be unique in the source. Mnemonics ignore case.
- Use BASIC expressions for operands, including hex literals with `&`.
  Use `#` for immediates. The encoder chooses zero page for addresses
  0…255 when the instruction provides that form. Indirect parentheses
  describe an addressing mode. Use `LDA #(...)` for grouped immediates.
- A BASIC loop controls assembly passes. Reset P% to the same start on
  each pass. OPT 0 lays out forward references and OPT 2 checks the
  result. OPT 1 and 3 also print addresses and bytes. Add 4 to write
  through O% while labels and branches use P%. Closing the block restores
  OPT 3. A checked label that moved since the layout pass raises an error.
  Use fixed-width forms or define zero-page constants before the block
  if a forward direct address could shrink between passes.
- Use one expression per EQUB, EQUW, EQUD or EQUS. The numeric directives
  write little-endian bytes, words or signed 32-bit values. EQUS emits
  Latin-1 bytes without a terminator. A BASIC procedure can emit an
  assembly block on each invocation.
- DIM allocates the inclusive upper bound plus one, starting at &2000 up
  to &7FFF. BASIC byte `?`, signed 32-bit `!` and CR-terminated `$`
  accesses share the CPU's 64 KiB RAM. String access is limited to 255
  bytes. Code emission and instruction fetch require allocated space.
  The CPU can write anywhere in guest RAM, including code, page zero
  and its stack. A fresh run starts with zeroed memory.
- On entry the low bytes of A%, X% and Y% supply A, X and Y. C% supplies
  carry bit 0. Return with a balanced RTS. USR packs P, Y, X, A from most
  to least significant byte as a signed 32-bit integer. Mask with
  `AND 255` to read A. CALL discards that integer. Neither call overwrites
  BASIC's input register variables.
- Both CPUs refuse execution of BRK, which needs an interrupt provider.
  W65C02 adds 61 forms, including WAI and STP. Those two require wakeup
  or reset services. The assembler can emit all three instructions. The [CALL table](CALL.md) starts at `&0600`. Reserve
  `&0600` through `&1FFF` for calls. The [portable MOS entry points](MOS.md)
  work without a ROM. Hardware I/O, interrupt service, linked libraries,
  DIM LOCAL and native code execution are outside this profile. A guest fault stops the host invocation.

## Tracing and limits

The direct host accepts synchronous callbacks. `onAssembly` receives bytes,
physical line, BASIC line, column in the BASIC record body, logical PC and
destination. `onGuestStep` receives before/after registers, decoded bytes,
writes and the matching source row. When the current instruction differs
from its assembled bytes, the source is null. `onGuestCall` receives final
registers, packed result and a copy of RAM. Capturing RAM incurs one 64 KiB
copy per call. Direct execution is synchronous. For cancellable BASIC use
`runCompiledWasmInWorker(bytes, {assembler: 'nmos6502'})`. Functions cannot
be cloned into worker options. The per-call default is 100,000 instructions.
`maxGuestInstructions` accepts 1 through 1,000,000.

### Compiled guest ABI

| CPU | Import module | Version | Arguments to `emit` |
| --- | --- | --- | --- |
| NMOS 6502 | `crispbasic_6502` | 1 | id, pc, dest, opt, value, deferred, line, basicLine, column |
| W65C02 | `crispbasic_w65c02_v2` | 2 | The same nine arguments followed by the absolute bit-branch destination, zero for other instructions |
| Z80 | `crispbasic_z80_v3` | 3 | id, pc, dest, opt, first, second, line, basicLine, column |

All five imports take i32 arguments and return one i32. All versions have
`alloc(1)`, `load(3)`, `store(4)` and `call(6)`, where the number gives the
argument count. Guest addresses refer to the CPU's private RAM. The host
rejects mixed namespaces, an absent profile and a different CPU selection.

The [6502 ID format](../../src/assembler/format.mjs) retains the three ASCII
mnemonic bytes. In ABI 2 the low byte's upper nibble stores the bit number
plus one, or zero for ordinary mnemonics. The lower nibble holds the mode.
BASIC evaluates the zero-page address and destination in order, once per
pass. A forward destination leaves the first operand's range check intact.
The encoder computes the signed offset from the logical PC plus three,
including when O% points to a different physical address. The W65C02 trace
reports the resolved opcode in `id`. Directives keep their negative IDs.

ABI 3 packs the fixed Z80 opcode bytes into an integer in instruction
order. It omits operand bytes and uses selector zero for IM, RST, BIT,
SET and RES. Thus `BIT n,(IX+d)` has ID `&DDCB46` and carries `n` and `d`
separately. BASIC resolves each operand once in source order. Unused
fields are zero. JR and DJNZ use absolute targets relative to logical
P% plus two. The Z80 trace reports the first emitted byte in `id`.
The Z80 `call` arguments are entry, AF, BC, DE, HL and physical line.
See the [calling convention](Z80.md#calling-convention) for IX, IY,
the return value and argument descriptors.

See [the host](../../src/assembler/guest.mjs) and
[compiler runtime](../../src/compiler/guest-runtime.mjs).
The [supplier lock](../../src/assembler/bw-board.lock.json) records the
exact CPU, disassembler, encoder and license blobs. To update it, take
the listed JS files from the same bw-board commit's src directory and
LICENSE from its root, update commit and blob IDs, then run the tests.

```sh
npm test
npm run test:assembler:wasm
npm run test:assembler:browser
```

The second command builds real WASM and tests 253 input pairs, two memory
blocks, self-modification, procedure emission, all 151 NMOS, 212 W65C02
and 696 Z80 forms and offset assembly. It also checks structured argument writeback and every
OPT value. The last command needs Playwright Chromium. Set
`CRISP_BASIC_CHROMIUM` to an installed executable if necessary. With
`WASI_CC`, `WASI_SDK_PATH` or `EMCC` set, the browser test also executes
6502, W65C02 and Z80 lessons including edited operands, MOS line entry
and five-byte real parameters on both targets, directly and in workers.
See [the roadmap](../../docs/assembler-roadmap.md) for
qualification status and the remaining debugger and machine milestones.
