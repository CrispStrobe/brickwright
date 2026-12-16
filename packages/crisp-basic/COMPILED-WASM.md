# Compiled WASM applications in browsers and Node

CrispBASIC exposes its independent BASIC-to-C compiler and all **35 canonical
compiler targets** to browser code. It also supplies a portable execution host
for applications built as `wasm32-wasi` or `wasm32-brickwright`. The host runs
the compiled application's machine code; it does not embed the BASIC
interpreter or Node's WASI implementation.

| Stage | Browser API | What it produces |
| --- | --- | --- |
| Target discovery | `listCompilerTargets`, `resolveCompilerTarget` | The shared 35-target catalog, aliases, formats and numeric profiles |
| BASIC compilation | `compileSource` | Independent C99 or compact C89 source and metadata |
| C compilation and linking | External documented toolchain | WASM, host application, firmware or historical-system application |
| WASM application execution | `runCompiledWasm` or `createCompiledWasmSession` | Exact console bytes, exit status, optional logical GPIO trace and interactive graphics requests |

The browser compiler emits C for every registered target. Final C compilation
and linking still require the appropriate GCC, Clang, SDK, ACK, SDCC, cc65 or
FCC toolchain. This API does not provide browser builds of those toolchains.
See [COMPILATION-TARGETS.md](COMPILATION-TARGETS.md) for all application routes
and their language and hardware contracts.

## Browser compilation and discovery

```js
import {
    compileSource, listCompilerTargets, resolveCompilerTarget
} from './browser.mjs';

const target = resolveCompilerTarget('wasi');
const generated = compileSource('PRINT "hello"\nEND\n', {
    target: target.id,
    filename: 'hello.bas'
});
console.log(generated.c, generated.metadata);
console.log(listCompilerTargets());
```

The portable catalog does not infer a native build host from a browser's user
agent. Its `native` extension is empty; `listCompilerTargets({platform:
'win32'})` or `resolveCompilerTarget('native', {platform: 'win32'})` explicitly
selects `.exe`. The existing Node builder at `./compiler/targets` continues to
use `process.platform`. Browser callers can import the pure catalog through
the package's `./compiler/catalog` export.

The fifteen compact targets retain `portable-integer`; the other targets
retain their documented C99 numeric profile. Discovering a target does not
expand that profile's language or memory limits.

## Produce an application

Use the existing CLI with Emscripten or a WASI SDK:

```sh
crispbasic compile hello.bas --target wasm32-wasi -o hello.wasm
crispbasic compile gpio.bas --target wasm32-brickwright -o gpio.wasm
```

`wasm32-wasi` supplies console input/output and time. `wasm32-brickwright`
additionally imports the six typed functions `pin_mode`, `digital_write`,
`digital_read`, `digital_toggle`, `delay` and `millis` from the `crispbasic`
namespace when the application uses them. Both application targets use fixed
16 MiB linear memory by default.
Programs using the graphics host reserve 1 MiB of that memory for the stack
to support nested calls with strings. Console programs and custom budgets
below 16 MiB default to 64 KiB. The build API accepts an explicit
`stackBytes` override. Existing native/firmware
build receipts and their separate build-only classification are unchanged.

Both targets support the opt-in [CPU guests](examples/assembler/README.md#compiled-guest-abi).
Compile with `--assembler nmos6502`, `--assembler w65c02` or [`--assembler z80`](examples/assembler/Z80.md).
Pass the same name in the host's `assembler` option. The import module
selects ABI 1 (`crispbasic_6502`), ABI 2 (`crispbasic_w65c02_v2`) or
ABI 3 (`crispbasic_z80_v3`). The host checks the
CPU before execution, including for programs that write machine code with
BASIC memory operators alone. Each run has private 64 KiB guest RAM.
Keep the modules in `src/assembler/` and
their [MIT notice](src/assembler/bw-board/LICENSE) with the host.

Both targets may additionally import `crispbasic_graphics.request` when using
interactive display/input/timing/sound syntax. Supply an `onGraphics`
provider or select the built-in Electron machine. The
[live Electron host](examples/assembler/ELECTRON-COMPILED.md) accepts
keyboard input, steps a 6502 and watches writes while compiled BASIC waits.
Both targets combine these stops with `--debug`. Use the
[mixed Electron session](examples/assembler/ELECTRON-COMPILED.md#step-from-basic-into-usr)
for source stops, scalar and array inspection and return from USR.
Ordinary VDU-only and console applications retain their
existing imports. The [graphics ABI](docs/compiled-graphics-abi.md) defines
every admitted operation and its exact `i32` argument/result contract.

## Run in a disposable worker

Workers provide an external execution deadline, including for a BASIC loop
that never writes output or calls a host function. Each invocation gets a
fresh worker, WASM instance, memory, input position and standard descriptors.
The deadline measures elapsed time. Compile a console application for
`wasm32-wasi` with `--debug` and supply `onDebug` to step BASIC statements
and inspect scalar values in the running instance. [Debugger API and example](docs/debug-protocol.md#compiled-wasi-debugger)

```js
import {createCompiledWasmSession} from './browser.mjs';

const response = await fetch('./hello.wasm');
if (!response.ok) throw new Error('Cannot load application');
const wasm = new Uint8Array(await response.arrayBuffer());
const session = createCompiledWasmSession({timeoutMs: 5000});
try {
    const result = await session.run(wasm, {input: 'Ada\n'});
    console.log(result.exitCode, result.stdout, result.stderr, result.text);
} finally {
    await session.dispose();
}
```

The same session API works in Node, using `worker_threads`. Its state is
`idle`, `running` or `disposed`. A second simultaneous `run` on the same
session rejects with `busy`; separate sessions may execute concurrently.
`cancel()` requests termination and returns whether a running invocation was
cancelled. `reset()` cancels an active invocation and waits for cleanup;
`dispose()` also prevents future runs. Every returned run promise settles
after its worker has been terminated.

An individual run accepts `timeoutMs` and an `AbortSignal`:

```js
const controller = new AbortController();
const running = session.run(wasm, {
    input: Uint8Array.of(0, 128, 255, 10),
    timeoutMs: 2000,
    signal: controller.signal
});
controller.abort();
await running; // rejects with CompiledWasmError, code "cancelled"
```

`runCompiledWasmInWorker(wasm, options)` is the one-call convenience API; it
creates and disposes its own session. Package consumers can import worker
APIs from `./compiled-wasm/session`.

Keep `src/compiled-wasm-worker.mjs` and its relative module dependencies
available when serving or bundling the package. `workerURL` can select an
explicit trusted module-worker asset. Ordinary buffered execution needs no
cross-origin isolation or `SharedArrayBuffer`. Optional live worker output
callbacks and interactive debug replies require shared memory, and therefore
browser cross-origin isolation. Native ES modules, WebAssembly, BigInt,
structured cloning and the compiler's JSON-module imports must be supported.

## Live output and the shared SDL display

Both hosts accept optional `onStdout(bytes)` and `onStderr(bytes)` callbacks.
Each receives a fresh byte snapshot in the application's write order. The
normal execution result still retains the complete admitted output. Changing
a callback's bytes does not modify that result.

Direct execution requires synchronous callbacks. Returning a Promise rejects
with `async-output`, because an ordinary synchronous WASM import cannot await
the browser's event loop. Worker callbacks may be asynchronous:

```js
const result = await session.run(wasm, {
    onStdout: bytes => display.write(bytes),
    onGraphics: (operation, args, context) => display.request(operation, args, context),
    onStderr: bytes => console.error(new TextDecoder('windows-1252').decode(bytes))
});
await display.close();
```

Here `display` is the [shared SDL stream](GRAPHICS.md). It feeds the pinned
BBCSDL decoder while the original compiled application is running. The
browser worker waits for each consumer to finish before proceeding; only
one output chunk of at most 64 KiB is outstanding. Waiting happens inside
the producer worker, so the browser main thread can render the display.

The host validates callback types before startup, copies callback identities
before asynchronous work, checks message order, and preserves output budgets.
A rejected consumer is an `output-callback` failure with its diagnostic and
the output prefix already delivered. Cancellation or the external deadline
can terminate a producer waiting on a consumer. These errors retain delivered
bytes, but cannot recover data still in the application's C stdio buffer.

Output becomes observable when the program's standard I/O implementation
flushes it. Interactive graphics requests flush all preceding C stdout,
wait for prior SDL commands, and return their results to the worker before
the program continues. This supports `POINT`/`TINT`, keyboard and mouse
queries, `WAIT`, `SOUND` and `ENVELOPE`. Ordinary `INPUT` keeps its finite-input
contract. With a revision-17 renderer and `Atomics.waitAsync`, the stream
wakes on a published reply. Timed polling remains available with other
renderer or browser versions. Browser scheduling still determines frame
and audio latency.

For applications using SDLIDE’s browser Run or Help link forms, set
`onRun` or `onOpenURL` when creating the SDL stream and pass the graphics
callback context to `stream.request`. The Run provider receives a copy of
the selected tokenized program and workspace. It can start a child on a
separate canvas or iframe without ending the editor session. The embedding
application owns the child runtime and its disposal.
[Browser host operations](docs/compiled-graphics-abi.md#browser-run-and-help-links-revision-16-operations-7576)

## Direct execution and result contract

`runCompiledWasm(wasm, options)` runs directly on the caller's thread and has
no Node or DOM dependency. It is suitable inside an existing owned worker or
for finite applications. During synchronous WASM execution, a timer on that
same thread cannot interrupt a tight loop; use a session for a hard deadline.

Both APIs accept bytes (`Uint8Array`, other array views or `ArrayBuffer`) or a
precompiled `WebAssembly.Module`. Byte inputs are copied before asynchronous
startup; caller buffers are never transferred or detached. For bytes, the
host validates the admitted imports and their signatures, command entry and
declared memory limits before instantiation. A precompiled Module is a
caller-validated artifact: JavaScript reflection hides its declared function
types and memory maximum. Import/export shape and memory size are still
checked at execution boundaries. Pass bytes when pre-instantiation admission
checks are required.

Successful command execution returns:

```js
{
    exitCode: 0,
    stdout: new Uint8Array(),
    stderr: new Uint8Array(),
    text: '',                  // exact Latin-1 representation of stdout
    memoryBytes: 16777216
}
```

A normal `proc_exit` with a nonzero unsigned 32-bit value also returns this
record. A WASM trap, invalid import, host failure or resource limit rejects
`CompiledWasmError`, with a `code`, message and captured `stdout`/`stderr`
bytes. Worker timeout and cancellation cannot recover bytes still buffered
inside a worker when it is terminated. No partial output is invented.

| Option | Default and contract |
| --- | --- |
| `input` | Empty by default. A Latin-1 string or copied `Uint8Array` of at most 16 MiB supplies finite input. Live Electron uses a 64 KiB queue and can wait for more input. |
| `onElectronStop` | With `machine: 'electron'` and `assembler: 'nmos6502'`, reply with keyboard, timing or debugger controls. A worker callback may await input. The direct host requires a synchronous reply. |
| `args` / `env` | Empty; explicit UTF-8 argument/environment data, at most 1 MiB combined and 1,024 entries each. No ambient environment is inherited. |
| `maxOutputBytes` | 1 MiB combined stdout/stderr; configurable from zero through 64 MiB. A failure retains the accepted prefix. |
| `onStdout` / `onStderr` | Optional byte-snapshot consumers. Synchronous in the direct host; optionally asynchronous with bounded backpressure in a worker. |
| `onGraphics` | Optional typed graphics request callback. Receives `(operation, args, context)` and returns an exact array of signed 32-bit results. A worker callback may be asynchronous and receives an abort `signal` in its context. Managed browser `CHAIN` can also supply `workspaceChanges`. |
| `maxGraphicsRequests` | Defaults to 100,000; an integer from 1 through 1,000,000. Independent of output and simulation budgets. |
| `workspace` | Optional record of relative file names and `Uint8Array` contents for managed BASIC file channels. |
| `maxMemoryBytes` | 64 MiB host ceiling; a multiple of 64 KiB through 2 GiB. Generated applications still declare their fixed 16 MiB memory. |
| `simulation` | Optional `{target, fixture}` descriptor; creates and disposes fresh logical board state for each run. |
| `simulationHost` | Optional caller-owned synchronous host for direct execution only. It is neither reset nor disposed by the runner. |
| `maxSimulationRequests` | A bounded host-call budget, also constrained by a descriptor fixture's `maxRequests`. |

Input is finite and supplied before execution. The compiled host does not
offer the interpreter's asynchronous interactive INPUT continuation. Its
closed WASI preview1 surface includes standard streams, arguments,
environment and clocks; it opens no filesystem, sockets or process services.
Unsupported imports fail before the application starts. Standard descriptors
are nonseekable; invalid descriptors, pointers and I/O vectors produce the
documented WASI errors. All vector bounds are checked before I/O effects.

## Managed file workspace

Compile with `--allow-file-io` on either `wasm32-wasi` or `wasm32-brickwright`,
or set `allowFileIO: true` in `compileSource`. The compiled program uses the
same managed byte streams and default binary records as the native compiler.
The host requires an explicit `workspace`, including `{}` for an empty one.

```js
const session = createCompiledWasmSession();
try {
    const saved = await session.run(writerWasm, {workspace: {}});
    if (saved.exitCode === 0) {
        const reopened = await session.run(readerWasm, {workspace: saved.workspace});
        console.log(reopened.text);
    }
} finally {
    await session.dispose();
}
```

A workspace is a record whose keys are relative, case-sensitive Latin-1
paths and whose values are `Uint8Array` file contents. Use `/` between path
components. Empty components, `.`, `..`, drive names and backslashes are
rejected. BASIC's default `.bbc` extension still applies. Up to 256 files,
16 MiB of file data and eight open channels fit in a workspace.

`*DIR` lists the managed workspace with the BASIC program's `COUNT` and
`WIDTH`. It accepts directories implied by file paths and uses wildcards
on the final path component. A listing without a directory starts at
`/workspace`. `*SPOOL` and `*SPOOLON` capture the complete emitted VDU
stream, including line wrapping, to a managed file. An empty spool command
closes it. File channels and spool commands may also use `/tmp/` for
invocation-local scratch files. Scratch files share the workspace limits
and are omitted from the returned workspace.

With the same file I/O opt-in, `*DELETE`, `*DEL`, `*ERASE` and `*ERA`
remove closed files from the workspace. A missing or open file raises BASIC
error 254. A known command such as `OSCLI "DELETE " + filename$` enables
the same support. With an SDL provider, deleting a missing managed scratch
file can remove renderer-owned output from commands such as `*GSAVE`.

Seed `createSDLStream` and the compiled run with the same workspace to
chain from a compiled editor. Forward the graphics callback's context
to `stream.request(operation, args, context)`. Before resolving browser
`CHAIN`, the stream applies the supplied `workspaceChanges`, consisting
of updated `files` and `deleted` relative names. A host that implements its
own renderer must apply these changes before looking up the child, even
when the lookup ultimately fails. The change record contains file bytes
only for paths changed since the preceding handoff request.

Each run starts with a copy. A zero exit status returns a fresh
`result.workspace` snapshot, and buffered writes follow the BASIC rules for
`CLOSE#` and `END`. Pass the snapshot into another invocation to reopen files
or store it with IndexedDB to keep it across page loads. The browser suite
checks that a fresh worker can reopen a snapshot saved before a page reload.
Nonzero exits, traps, cancellation and timeouts provide no new snapshot.
The WASI standard streams and browser filesystem permissions are independent
of the workspace.

## Logical board execution

The compiled Brickwright route connects to the same **18 named logical
profiles** as the interpreter. For example:

```js
const result = await session.run(gpioWasm, {
    simulation: {
        target: 'pico',
        fixture: {
            pins: ['GP25', 'GP2'],
            maxTimeMs: 100,
            maxRequests: 32,
            inputs: [
                {pin: 'GP2', value: 0, atMs: 25},
                {pin: 'GP2', value: null, atMs: 30}
            ]
        }
    }
});
console.log(result.simulationTimeMs, result.simulationTrace);
```

The descriptor validates the board's actual admitted logical pads and fixture
limits. Each run starts from zero time and fresh pin state. Returning a
Promise from a direct simulation callback is an error: compiled imports are
synchronous. Callback-based electrical adapters must therefore supply their
synchronous behavior inside the worker/thread running the application.

Profiles represent logical digital GPIO and deterministic simulation time.
They are separate from compiled firmware targets, CPU emulators, circuit
physics and physical hardware. Logical `stm32` is STM32F030; the firmware
compiler's `stm32` target is STM32F103C8. See
[BOARD-TARGETS.md](BOARD-TARGETS.md) for the exact profile inventory.

VDU bytes remain available in `stdout`. They can be streamed through the
[live SDL display or captured for replay](GRAPHICS.md). The optional
`onGraphics` provider supplies display readback, keyboard/mouse state, waits
and sound independently of logical GPIO. A Brickwright logical `DELAY` still
advances its simulation clock; graphics `WAIT` uses the selected display host.
Neither interface implies physical hardware or additional board peripherals.

## Reproduce qualification

```sh
npm run test:compiled-wasm
npm run verify:compiled-wasm
npm run test:compiled-wasm:browser
npm run test:compiler:graphics
npm run test:sdl-interaction:browser
```

The package verifier uses `--error-trapping` and builds 68 modules. It
compiles 25 console fixtures for both targets and one GPIO, input and
time fixture for each of the 18 logical board profiles. It compares the
50 console programs with Node's independent WASI host. Every application
runs twice in each production host, giving 272 direct and worker runs.
The browser verifier repeats those runs per engine and checks C generation
for all 38 targets. Linux WebKit and macOS Safari are separate environments.

The fresh build also runs `npm run test:assembler:wasm`'s two test files.
The [guest application checks](examples/assembler/README.md) are separate
from the 68-module manifest. To test their browser execution, set `EMCC`
or `WASI_CC` and run `npm run test:assembler:browser`.

Calling the verification scripts directly without `--error-trapping`
selects 44 modules, 26 Node WASI comparisons and 176 direct and worker runs.
That smaller set leaves BASIC error handlers untested.

To execute the exact saved modules on another supported Node host without a
C toolchain, copy `.build/compiled-wasm-applications/` and run:

```sh
npm run verify:compiled-wasm -- --reuse
```

Reuse validates the original BASIC and generated C against the current
compiler, verifies artifact hashes, and repeats all execution checks. CI
requires these runs on the five portable macOS/Windows/ARM64 hosts, fresh
Emscripten application builds on Linux and Windows, and an independent Clang
WASI build in direct-target qualification. See
[PLATFORM-SUPPORT.md](PLATFORM-SUPPORT.md) and the committed validation report
for observed qualification and remaining host/device boundaries.

## Planned EM execution path

The APIs above execute already-built WASI/Brickwright applications. Selecting
`em44` in the browser catalog currently generates compact C89; it does not
run ACK's C frontend, assemble or link EM, or execute an EM load image in this
application host.

ACK already supplies an EM44 full-interpreter WASM runner and Node
qualification work in [#133](https://github.com/CrispStrobe/ack/pull/133) and
[#135](https://github.com/CrispStrobe/ack/pull/135). EM05 will adopt a qualified
supplier pin and package the complete CrispBASIC producer chain: frontend,
ACK C bridge or later direct emitter, required optimizer/assembler/linker,
runtime libraries and runner. A fresh browser worker must build, link and
execute the retained artifacts without an undeclared host tool or network
dependency. Real-browser execution is a separate gate from the supplier's
Node qualification.

The full EM runner checks intermediate-code behavior against native backend
output. BBCSDL remains the independent BBC BASIC language reference. ACK's
compact EMVM is a separate integer-only engine that rejects unsupported
floating operations; it cannot substitute for full-runtime qualification.
EM03 closes the compact EM44 corpus and packaging first, EM22 has a separate
memory-model gate, and EM04 adds rich BBC runtime semantics only with the
exact-integer helpers and owned-call cleanup contract they require.

SC02/SC06 will define deterministic EM instruction budgets and resumable
run/step hooks, with physical/BASIC line maps, frames, exact values and
cancellation cleanup. Those hooks are distinct from the current worker
deadline above. Mixed-language calls require the explicit EM06 scalar/buffer
ABI and ownership wrappers; sharing an EM format does not make language
strings or arrays interchangeable. Owners, dependencies and negative
controls are in the [delivery roadmap](docs/ack-em-roadmap.md#em44-and-desktop-delivery-milestone).
