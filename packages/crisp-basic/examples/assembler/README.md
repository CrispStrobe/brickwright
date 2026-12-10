# Run a 6502 subroutine from BASIC

[Multiply](nmos6502/multiply.bas) builds the same routine twice, first with
7 and then with 9. Look for the changing operand of ADC at &2008. With X=6,
USR returns the product in the low byte. With X=10, CALL writes it to the
last byte of the DIM block. The third call exercises the forward branch
that skips the loop when X=0.

## Offline 6502 Lab

After installing the development dependencies, build the lab once.

```sh
npm ci
npm run package:assembler
```

Open `.build/CrispBASIC-6502-Lab.html` directly in a browser. The file
contains its own worker, CPU, parser, examples and license notices. It runs
the [integer and string subset](INTERPRETER.md) without a compiler or
network connection. The lab is a standalone client of the worker API.
Brickwright's Code tab has a separate integration milestone.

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

## Compile the program to WASM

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
- The guest CPU supports execution of documented NMOS instructions except
  BRK, which needs an interrupt provider. The assembler emits a single
  byte for BRK. The [CALL table](CALL.md) starts at `&0600`. Reserve
  `&0600` through `&1FFF` for calls. The profile has no MOS, ROM, I/O
  device, interrupt service, linked library, DIM LOCAL, CMOS extension
  or native code execution. A guest fault stops the host invocation.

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

The five typed imports under `crispbasic_6502` use only i32 arguments and
one i32 result. Guest addresses are independent of the application's WASM
linear memory. [The host](../../src/assembler/guest.mjs) and
[compiler runtime](../../src/compiler/guest-runtime.mjs) define ABI 1.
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
blocks, self-modification, procedure emission, all 151 opcode forms and
offset assembly. It also checks structured argument writeback and every
OPT value. The last command needs Playwright Chromium. Set
`CRISP_BASIC_CHROMIUM` to an installed executable if necessary. With
`WASI_CC`, `WASI_SDK_PATH` or `EMCC` set, the browser test also executes both
compiled lessons on both WASM targets, directly and in workers.
See [the roadmap](../../docs/assembler-roadmap.md) for
qualification status and the remaining debugger and machine milestones.
