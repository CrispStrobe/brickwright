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

Both compiled targets accept `--debug`. Use the [mixed session](#step-from-basic-into-usr)
to control both languages from one prompt. The separate low-level
[`onDebug` callback](../../docs/debug-protocol.md#compiled-wasi-debugger)
still supports stepping into, over and out of BASIC procedures.
The [Assembly Lab](ELECTRON.md) uses the source interpreter.

## Resume a compiled session

The [session adapter](../../src/assembler/compiled-session.mjs) exposes
the same asynchronous CPU controls on both targets. Brickwright uses it
for the two Wasm options in the existing Electron panel. Supply a trusted
`build(source, target, {assembler, signal})` function that returns
`{bytes, target}` with the compiled bytes in a Uint8Array. The callback
owns compiler selection and must honour cancellation.

```js
import {createCompiledElectronSession} from './src/assembler/compiled-session.mjs';

// Use the key.bas listing above. The first resume builds and runs it.
const options = {target: 'wasm32-wasi', build};
const first = createCompiledElectronSession(source, options);
await first.resume('continue', {input: 'a', watches: [0x3000]});
await first.resume('step');
const {checkpoint} = await first.resume('checkpoint');
first.stop();

const reopened = createCompiledElectronSession(source, options);
try {
    const frame = await reopened.resume('restore', {checkpoint});
    console.log(frame.memory[0x3000]); // 97
    await reopened.resume('back');
    console.log((await reopened.resume()).text);
} finally {
    reopened.stop();
}
```

A pause includes the resident listing, CPU source location, video, RAM
and sound. `resume('patch', {source: revisedListing})` accepts one literal
immediate on its own line. Keep the revised listing if the result is
`patch`. A new run compiles the revised listing. A restore reconstructs
the earlier operand in the build copy and replays the edit when it was
originally applied. Rewind stops at the edit boundary. With no intervening
instruction it returns to the preceding wait or stop.

A checkpoint contains bounded input and controls, including typed text.
It carries no executable, compiler endpoint, worker address or RAM image.
The adapter compares the source, target, stop sequence and final frame
to detect incompatible replays. The checksum detects accidental drift
and does not authenticate a project. Starting or restoring in Code sends
the prepared BASIC listing to the configured compiler. Rewinding reuses
the current build. Pauses do not consume the 30-second request deadline.
After 8,192 recorded replies, 250,000 guest instructions or 1 MiB of
journal characters, a run can continue without further rewind or save.
The Code document has a smaller shared size limit of 512 KiB.

## Step from BASIC into USR

Start a session with `debug: true`. The build callback must pass both
`debug` and `assembler` to `compileSource`. The default remains a CPU-only
session for callers with uninstrumented modules. Try this listing on
`wasm32-wasi` and `wasm32-brickwright`.

```basic
10 MODE 0
20 DIM extra% 15,score%(42)
30 P%=extra%
40 [OPT 2
50 CLC
60 ADC #48
70 STA &73
80 RTS
90 ]
100 score%(1)=53
110 A%=score%(1)
120 pitch%=USR(extra%) AND 255
130 score%(2)=pitch%
140 PRINT ;pitch%
150 END
```

```js
const session = createCompiledElectronSession(source, {target, build, debug: true});
try {
    const before = await session.resume('continue', {lines: [12]});
    console.log(before.event.basicLine, before.variables['A%']); // 120, "53"
    const read = await session.resume('inspect', {element: {name: 'score%', indices: [1]}});
    console.log(read.arrayCell.value); // "53"
    console.log((await session.resume('step')).lastStep.text); // CLC
    const store = await session.resume('continue', {watches: [0x73]});
    console.log(store.memory[0x73]); // 101
    const after = await session.resume('basic');
    console.log(after.event.basicLine, after.variables['pitch%']); // 130, "101"
    console.log((await session.resume('basic')).arrays['score%'].values[2]); // "101"
} finally {
    session.stop();
}
```

- `lines` selects up to 64 physical editor lines, starting at 1. Resend
  the list on each advance. A changed set takes effect even from inside
  a 6502 call. A line containing several statements can stop more than once.
- `basic` stops before the next executable statement, including inside a
  procedure or function. Input, CPU watches and address stops can intervene.
  At a BASIC stop, `event` has `line`, `basicLine` and `depth`. CPU stops
  show the registers and memory of the last retired instruction.
- Scalars and array cells preserve numeric values as decimal text. BASIC
  strings are returned as strings. The first 128 dimensioned arrays include
  inclusive bounds and row-major previews of up to 16 cells each. Previewing
  stops after 128 cells or when the character count reaches 65,536.
  `partial` indicates more cells and `arraysTruncated` indicates more arrays.
  Read any ordinary cell by name and indices at a BASIC stop. Unavailable
  cells yield `null`. A read changes neither the run nor its checkpoint.
- A checkpoint at a BASIC statement also checks the bindings on replay.
  Step back can return to a previous BASIC stop at the same instruction count
  or to the last retired instruction before a BASIC stop. It does not record
  every BASIC statement crossed by Continue.

## Local Starter data

Pass an optional `starterData` Int32Array to a live Electron source or
compiled session. A fresh worker takes a copy. On this route only, a
BASIC word read from `!&FC00` consumes one signed input word. A word
write appends to an independent output stream. Both directions are
limited to 16,384 words. Reading past the end or exceeding the output
limit stops the run. Normal byte accesses, 6502 instructions, the ULA
and the memory inspector keep their existing behaviour.

The snapshot's `electron.starter` contains the input checksum, consumed
word count (`index`) and a copy of `output`. Supply the same original input
on checkpoint restore. Replay compares the entire frame, including the
checksum of words still unread. The checkpoint journal does not duplicate
the input array. The host keeps its own validated record alongside it.

This is a host teaching extension. No physical Electron device or extra
guest RAM is implied. Brickwright passes the same fixed BASIC transfer
operations to the compiler with or without a saved drawing. It sends the
drawing to the local worker only.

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
