# Live Electron in compiled WebAssembly

Compile for `wasm32-wasi` or `wasm32-brickwright` with
`assembler: 'nmos6502'`. Pass `machine: 'electron'` and an
`onElectronStop` callback to a compiled runner. The compiled BASIC
stack stays inside the same WebAssembly instance throughout a wait.
The worker pauses at a host import, and the 6502 can suspend inside
a nested MOS call with its return address still on the guest stack.
Omit the callback to keep the existing finite-input behaviour.

Use the default fixed 16 MiB linear memory for expanded applications.
The build reserves 512 KiB of it for the C stack when the generated
program includes both the NMOS guest profile and graphics requests.
This enables the nested TURTLE command parser. A smaller memory
budget keeps the usual 64 KiB stack unless you supply `stackBytes`
to `buildCompiledC`. The 6502 stack remains in guest page one.

## Try it in a browser

Save this as `key.bas` and compile it with WASI SDK 25.

```basic
10 MODE 0
20 DIM code% 7:P%=code%
30 [OPT 2
40 STA &3000
50 RTS
60 ]
70 A%=GET
80 CALL code%
90 PRINT ;?&3000
100 END
```

```sh
node bin/crispbasic.mjs compile key.bas --target wasi --assembler nmos6502
```

Serve the module and the package's runtime files from an isolated
origin. Browser workers need `SharedArrayBuffer`, typically enabled
with `Cross-Origin-Opener-Policy: same-origin` and
`Cross-Origin-Embedder-Policy: require-corp`. The worker API reports
`debug-unavailable` when shared memory is unavailable. Node workers
also support this API.

In a browser module, start the program and press **a**. Look for 97
at the watched store, followed by a single step through RTS.

```js
import {runCompiledWasmInWorker} from './src/compiled-wasm-session.mjs';

const wasm = await (await fetch('./key.wasm')).arrayBuffer();
const result = await runCompiledWasmInWorker(wasm, {
    assembler: 'nmos6502', machine: 'electron', timeoutMs: 60000,
    async onElectronStop(frame, {signal}) {
        if (frame.reason === 'input') {
            const key = await new Promise(resolve => {
                window.addEventListener('keydown', resolve, {once: true, signal});
            });
            return {input: key.key.length === 1 ? key.key : '', watches: [0x3000]};
        }
        if (frame.reason === 'write') {
            console.log(frame.memory[0x3000], frame.electron.pixels.slice(0, 8));
            return {command: 'step'};
        }
        if (frame.reason === 'cpu') console.log(frame.lastStep.text);
        return {};
    }
});
console.log(result.text);
```

The session deadline includes time spent waiting for replies. Its default
is five seconds. Use `createCompiledWasmSession` for explicit cancellation
or pass an abort signal to the worker runner. Direct `runCompiledWasm`
calls require a synchronous reply and have no external deadline.

## Drive the machine

A frame includes independent copies of guest memory, the MOS screen,
Electron display, audio records and the last CPU step with its source
mapping. `instructions` and `cycles` count retired 6502 work.
`electron.cycles` also includes display stalls and input time.
The final result contains these fields alongside the usual compiled output.

| Stop reason | When execution pauses |
| --- | --- |
| `entry` | Before the compiled command starts. Supply initial debugger controls here. |
| `input` | A key, line, timed poll or delay is pending. Check `event.mode` and `event.remainingCs`. |
| `slice` | 2,000 guest steps and keyboard or monotonic clock queries combined. |
| `write`, `address`, `cpu` | Just after a watched write, instruction at a selected address or single CPU step. |
| `patch`, `rejected` | An immediate edit succeeded or failed. Inspect `message` on refusal and send a fresh command. |

The ordinary reply accepts the following optional fields.

- `input` appends Latin-1 characters. CR, LF and CRLF represent Return.
  The pending queue holds at most 64 KiB. INPUT supports Backspace, DEL
  and Ctrl-U. OSWORD 0 waits for Return or Escape before echoing.
- `keys` replaces the held physical switches with negative INKEY codes.
  Omit it to keep them held. Send `[]` to release them.
- `elapsedCs` advances the 2 MHz device clock by 0 to 32,767
  centiseconds. Timed INKEY, WAIT and a full sound queue can yield
  repeatedly until this clock advances. A loop reading TIME or DELAY
  on WASI also needs elapsed time on slice replies. The compiled TIME
  offset and MOS OSWORD clock offset remain separate.
- `command` selects `continue` or `step`. `addresses` and `watches`
  each take up to 1,024 guest addresses. Resend desired controls after
  each stop. An explicit `maxGuestInstructions` stays a hard per-call
  limit across all replies. Computation without a host call is bounded
  by the worker deadline.

To edit one resident immediate, reply with
`{command: 'patch', line: 12, mnemonic: 'ADC', before: 0, value: 48}`,
using the physical source line from your listing. The host checks the
mnemonic, immediate mode, original operand and both bytes in RAM.
The edit affects the current DIM block. Reassembly or a new run restores
the program's compiled operand. To keep the change, edit and recompile
the BASIC source.

For BASIC breakpoints, inspection and statement stepping, use
`--debug` on WASI and supply the existing `onDebug` callback as well.
The Brickwright target supports CPU stepping and watchpoints. Reverse
stepping and saving a paused continuation are source-interpreter
features. The live compiled interface is available to hosts through
the API. The [Assembly Lab](ELECTRON.md) uses the source interpreter.

## Qualification

Run `npm run test:assembler:wasm` for both compiled targets. The
[live tests](../../tests/assembler-electron-live-wasm.test.mjs) compare
RAM, registers, cycle counts, pixels and sound state against the live
source interpreter across a nested keyboard wait. They play two PIANO
notes transposed in flight, exercise a polling CALL beyond 100,000
instructions and check cancellation, invalid input and session reuse.
The [browser test](../../tests/compiler-wasm-debug.test.mjs) sends a
keyboard event through the example above with a BASIC breakpoint at
line 80 and a write watch at &3000.

The regular suite also drives the expanded German PIANO sketchbook
one key at a time and verifies the ear-training screen. It draws a
square, changes pages and runs three commands in expanded English
TURTLE. To exercise
all 38 [expanded listings](ELECTRON-EXPANDED.md), pairing English with
WASI and German with the Brickwright target, run the longer check below.
Each worker runs one listing through its sample interaction. The test
compares its CPU instruction count and &72/&73 bytes with source
execution. INTRO verifies the selection routine within its own module.
A host still needs to launch the selected next program.

```sh
CRISP_BASIC_EXPANDED_WASM=1 node --test --test-name-pattern 'expanded' tests/assembler-electron-live-wasm.test.mjs
```
