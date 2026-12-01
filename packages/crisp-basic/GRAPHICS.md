# Shared SDL graphics and compiled output

CrispBASIC's full native and web bundles use the same pinned BBCSDL VDU,
plotting, text and palette implementation. The independent compiler emits the
corresponding VDU bytes. The `render` command connects these routes: it packages
a captured byte stream with the existing SDL renderer, as a Linux application
or a single offline HTML page.

Compiled WASM applications can also send their output **while they run** to a
full SDL web canvas through `createSDLStream`. The producer runs in its own
worker and the existing SDL decoder consumes a bounded byte queue. Compiled
WASM can also request keyboard/mouse state, timing, sound and synchronous
`POINT`/`TINT` readback through that same host. The request queue waits for all
preceding display commands before returning results to the producer.

For captured replay, the BASIC program runs as generated machine code when its output is captured.
The viewer then runs a small fixed BASIC reader inside the SDL host. It does
not rerun the original program or use a second drawing implementation.

## Compile and display

Build the required SDL pack using [SDL-BUNDLING.md](SDL-BUNDLING.md) or
[SDL-WEB.md](SDL-WEB.md), then:

```sh
node bin/crispbasic.mjs compile examples/compiler/graphics.bas -o .build/graphics
.build/graphics > .build/graphics.vdu

# One graphical web document, with no runtime or data sidecars
node bin/crispbasic.mjs render .build/graphics.vdu --target web -o .build/graphics.html
node bin/crispbasic.mjs serve .build/graphics.html

# A native Linux viewer; press a key or close its SDL window to finish
node bin/crispbasic.mjs render .build/graphics.vdu --target linux-x64 -o .build/graphics-viewer
.build/graphics-viewer
```

The input is a raw binary stream. Keep NUL, CR, LF and bytes above 127 exactly
as emitted; a UTF-8 conversion or text-mode newline translation can change the
commands. On Windows, use a byte-preserving capture mechanism such as Node's
`spawnSync` with `encoding: 'buffer'` and `writeFileSync(result.stdout)`. The
native Windows compiler runtime itself configures its C standard streams for
binary I/O.

`--runtime-pack PATH` selects an existing verified SDL pack. `--title TEXT`
sets the web page title and the bundled title metadata; it does not override
the native SDL window caption. `--force` permits replacement of an existing output,
but never the input stream or its symlink/hard-link aliases. The underlying
bundler's runtime-file protections also apply. `--json` returns
the artifact identity and the input stream's byte count and SHA-256.

The default web viewer completes and retains its canvas. A native viewer
waits for a key after the final byte; closing its window also ends it.
`--no-hold` makes it exit after
replay for batch use. There is no added `MODE`, `CLS`, prompt or newline:
the stream owns the display state. An empty stream remains empty.

## Reusable Node API

```js
import {readFile} from 'node:fs/promises';
import {bundleVDU} from '@crispstrobe/crispbasic/graphics';

const filename = '.build/graphics.vdu';
const result = await bundleVDU(await readFile(filename), {
    filename,
    target: 'web',
    output: '.build/graphics.html',
    runtimePack: '.build/sdl-web'
});
console.log(result.path);
```

The API takes a snapshot of the supplied bytes and stores them as a binary
asset, alongside a replay receipt. A fixed reader checks EOF before each read
and sends each byte through `VDU`. It neither interpolates the bytes into
BASIC source nor uses `PRINT`. The 16 MiB input limit is checked before
packaging. The normal bundle receipt and license notices remain embedded.

## What is shared

| Producer or host | Graphics behavior |
| --- | --- |
| Full native SDL interpreter | The pinned BBCSDL renderer, plus its native input, readback, sound and host facilities |
| Full SDL web interpreter | The same renderer compiled to WASM, with browser-specific input, files and audio constraints |
| Independent C99 compiler | Emits VDU for its documented graphics subset; both WASM targets additionally support the typed interactive graphics ABI |
| `render` / `bundleVDU` | Replays captured bytes through a full SDL host; Linux x64/ARM64/ARMv7, macOS ARM64/x64, Windows x64 or offline web |
| `createSDLStream` | Live, byte-preserving output into the full SDL web renderer, plus ordered requests for readback, input, timing and sound; asynchronous browser backpressure |
| Restricted interpreter sessions | Emit raw bytes; consumers can capture them for replay or supply their own display |
| Brickwright canvas preview | A separate partial renderer, with the limits in [PORTABILITY.md](PORTABILITY.md); this change does not replace that consumer |
| Compact C89 and small-device targets | Their documented console/device contracts; the availability of a desktop viewer does not install SDL or graphics hardware on a target |

The compiler's colour forms are:

```basic
COLOUR 3
COLOUR 129
COLOUR 1,4
COLOUR 2,0,180,220
```

These select text foreground/background, map a logical palette entry, and
define an RGB entry respectively. `COLOR` is an equivalent spelling.
Arguments are evaluated once in source order before a complete command is
emitted, including when expressions have side effects or fail.

## Live compiled output in a browser

Build the current full web runtime with `npm run build:sdl:web`. Serve its
`crispbasic-sdl.js`, `crispbasic-sdl.wasm`, and retained notices as trusted
application assets with the isolation headers described in [SDL-WEB.md](SDL-WEB.md).
Load the JavaScript as a classic script so its `createCrispBasicSDL` factory is
available. Both compiled application targets work with this interface:

```js
import {createSDLStream} from '@crispstrobe/crispbasic/graphics/stream';
import {createCompiledWasmSession} from '@crispstrobe/crispbasic/compiled-wasm/session';

const display = await createSDLStream({
    createModule: window.createCrispBasicSDL,
    canvas: document.querySelector('canvas'),
    mainScriptUrlOrBlob: new URL('/sdl/crispbasic-sdl.js', location.href).href,
    locateFile: () => new URL('/sdl/crispbasic-sdl.wasm', location.href).href
});
const application = createCompiledWasmSession({timeoutMs: 30000});
try {
    const bytes = new Uint8Array(await (await fetch('/graphics.wasm')).arrayBuffer());
    const result = await application.run(bytes, {
        onStdout: output => display.write(output),
        onGraphics: (operation, args, context) => display.request(operation, args, context)
    });
    await display.close();
    console.log('Application exit:', result.exitCode);
} catch (error) {
    await display.dispose();
    throw error;
} finally {
    await application.dispose();
}
// Keep the completed canvas visible; release it when its component is removed:
// await display.dispose();
```

[`examples/compiler/live-graphics.bas`](examples/compiler/live-graphics.bas)
is a complete producer. Compile it with `--target wasm32-wasi` or
`--target wasm32-brickwright`. The shared browser entry also exports
`createSDLStream` and `SDLStreamError`. A producer other than compiled WASM can
call `await display.write(bytes)` directly.

| Operation or limit | Contract |
| --- | --- |
| `write(ArrayBuffer or typed-array view)` | Copies the exact supplied byte range before yielding; ordered writes never reinterpret NUL, high bytes, CR/LF or partial VDU commands |
| `request(operation, args, {signal})` | Executes a typed operation after preceding writes and queries; resolves to an array of signed 32-bit results. The browser remains asynchronous while the compiled worker waits |
| Request queue | Defaults to 64 outstanding requests; configurable with `maxQueuedRequests` from 1 through 1,024. Argument arrays are copied and limited to the exact operation arity |
| Backpressure | The SDL ring holds 64 KiB. Each worker output message is at most 64 KiB and waits for the asynchronous consumer; the browser main thread does not block |
| JavaScript queue | Defaults to 1 MiB, configurable through `maxQueuedBytes` up to 16 MiB. A full queue rejects the new write; await accepted writes before submitting more |
| `close()` / `closed` | Sends EOF after accepted writes and waits for the renderer's final normal presentation; returns byte count, exit status, and optional capture. Explicitly disabled refresh retains SDL semantics |
| `dispose()` | Cancels unfinished work, stops the rendering loop, and releases runtime resources. `close()` retains the loop and SDL display so the completed canvas remains visible; dispose when removing the canvas, including after successful completion |
| `signal` | An AbortSignal can cancel startup or an active display; the application worker has its own signal, deadline and cancellation API |
| `capture: true` | Retains a byte-exact decoder tee, limited to 16 MiB. Capture is off by default, so this display-side capture limit does not constrain ordinary streams |
| Application output limit | The compiled host retains its separate `maxOutputBytes` limit; streaming does not disable that resource contract |

Call `createSDLStream` directly from the application's Start button or another
user gesture to enable sound. It reserves SDL's audio context before loading
the runtime asynchronously. `audioState` reports the context state and
`resumeAudio()` can be called from a later gesture. The display owns this
context and releases it on disposal; `close()` retains it along with the
completed canvas.

The compiled host accepts `onGraphics` synchronously in direct execution and
asynchronously in a worker session. Its separate `maxGraphicsRequests` budget
defaults to 100,000, with an upper bound of 1,000,000. Requests validate their
operation, argument/result counts and memory ranges before host effects. Worker
deadlines and cancellation interrupt even a host callback that never resolves.
The callback's third argument contains an AbortSignal; pass it to
`display.request` as in the example so a cancelled application also releases
an outstanding SDL key, audio or event wait. Cancelling an accepted display
request cancels that display, including queued writes and requests.

## Interactive compiled language surface

Both `wasm32-wasi` and `wasm32-brickwright` support:

- `POINT(x,y)` and `TINT(x,y)`, using the actual SDL palette and pixel state.
  In the pinned BBCSDL implementation, `TINT` returns packed RGB, with red in
  the low byte. Coordinate origin and out-of-range behavior come from SDL.
- `GET`, `GET$`, `INKEY`, and `INKEY$`, including timed waits and negative key
  state queries. Byte values and the empty `INKEY$` result remain distinct.
- `MOUSE x,y,b`, `MOUSE ON`, `MOUSE OFF`, and `MOUSE TO`, with the selected
  browser host's cursor and pointer behavior.
- `WAIT` and `WAIT n`; `TIME` and `TIME=` retain the existing compiled
  monotonic-clock behavior.
- `SOUND c,a,p,d`, `SOUND OFF`, and the fourteen-argument `ENVELOPE` command,
  through the original BBCSDL synthesizer.

The [ABI contract](docs/compiled-graphics-abi.md) records exact argument
conversions, evaluation order, result shapes and target restrictions.
`GRAPHICS_OPERATIONS` and `GRAPHICS_ABI_VERSION` are exported from the browser
entry and `@crispstrobe/crispbasic/graphics/protocol` for custom producers.
Ordinary VDU-only modules acquire no graphics imports. The new interactive
syntax is explicitly refused on targets without this host ABI.

The supplied canvas is the display target even if it has a custom ID or another
element uses `id="canvas"`. The runtime maps SDL's legacy canvas selector within
each Emscripten instance; it does not rename DOM elements or redirect other
instances. Each stream still owns a separate runtime and canvas.

The host copies `wasmBinary`, when supplied, before asynchronous startup. It
rejects an older SDL pack without the streaming exports. Factory code, URLs,
runtime bytes and worker assets are selected by the embedding application;
this API is not a runtime downloader or a C cross-compiler.

`onStdout` and `onStderr` in the direct compiled host require synchronous
consumers. The worker host accepts asynchronous consumers and is the route
to use for a display. Callbacks receive independent byte snapshots; changing
them cannot change the captured execution result. A consumer failure, guest
trap, cancellation or deadline remains an explicit error. Worker error
receipts retain output already delivered before termination.

## Live and replay boundaries

Replay preserves display commands and their order. It does not preserve the
original time between commands, input events, sound, file operations or query
results. The interactive WASM route supplies the request services above while
the original compiled application runs. `WIDTH(string$)`, screen-character
`GET(x,y)` / `GET$(x,y)`, and file `GET$#` remain outside its compiled subset.
Ordinary `INPUT` still reads the finite input supplied before execution.

Display updates follow standard-I/O flushes and browser scheduling. Every
interactive request flushes preceding C stdout and waits for earlier SDL
commands; this preserves observable query order without promising exact
frame or audio latency. Incomplete or unsupported VDU sequences retain the
selected SDL host's behavior.

The full web pack still needs HTTP with cross-origin isolation headers. The
native packs still require their platform libraries and drivers; ARMv7 full
SDL requires NEON and the hard-float ABI. See the
[platform support matrix](PLATFORM-SUPPORT.md) for host and target coverage.

## Qualification

Colour-command tests compare generated executables against actual pinned
native and WASM interpreters, including fixed byte anchors, argument ordering,
conversion errors and source locations. Replay tests cover raw-byte identity,
empty streams, asset lifetime, input/output alias protection and the real SDL
renderer. The browser gate compares compiled output with separately served
full SDL source, then checks the offline replay's captured bytes and rendered
pixels. Applicable native SDL jobs execute the same replay tests natively on
x64 and ARM64, and through QEMU CPU emulation on ARMv7.

```sh
node --test tests/compiler-colour-core.test.mjs tests/compiler-colour.test.mjs tests/compiler-colour-wasm.test.mjs
node --test tests/vdu-replay.test.mjs
npm run test:bundle:sdl-native
npm run test:bundle:sdl-web
npm run test:sdl-stream
npm run test:sdl-stream:browser
npm run test:compiler:graphics
npm run test:sdl-interaction:browser
```

The live browser gate builds actual applications for both WASM targets,
compares complete 640x512 canvases and raw bytes against direct full SDL BASIC,
and checks visible output from nonterminating producers before cancellation.
It also tests every byte value, fragmented commands, ring wrap, input-buffer
ownership, EOF and lifecycle cleanup. The C transport stress test crosses
32-bit counter rollover with independent producer and consumer threads.

The interactive browser suite additionally compares keyboard/mouse replies,
`POINT`/`TINT`, timing and nonzero synthesized PCM with direct full SDL BASIC.
It covers physical Escape during blocked input/waits and cancellation during
readback and a full sound queue, retaining source and artifact identities.

Missing runtimes fail these execution suites. The
[current qualification record](validation/compiled-sdl-interaction-20261130/README.md)
distinguishes completed executions from pending hosted jobs.
