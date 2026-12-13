# CrispBASIC Wasm compiler service

The CrispBASIC SDL profile can build the active BASIC source into a
`.wasm` file. The Run menu builds the WASI target and renders it in
Controller Widgets. The Download menu offers WASI and Brickwright I/O
artifacts. An unchanged WASI program downloads the artifact already built
for the widget.

The compiler runs on this service with the repository's pinned CrispBASIC
source, Node and the C toolchain required by its
[compiled Wasm targets](../../packages/crisp-basic/COMPILED-WASM.md).
For local development, place the toolchain on PATH and run the following
from the repository root.

```sh
BW_CRISPBASIC_WASM_ORIGINS=http://127.0.0.1:18750 PORT=18751 \
  node services/crispbasic-wasm/server.mjs
```

Set `BW_CRISPBASIC_WASM_ENDPOINT=http://127.0.0.1:18751/compile` when
building the GUI and serve Brickwright from the origin in the service's
allowlist. The build actions appear when the distribution permits remote
toolchains and has a compiler URL. They send the editor source and
selected target to that URL. WASI runs with full SDL on an isolated preview and with the VDU canvas on
an ordinary preview. Both Wasm downloads work on either preview. Both
matrices describe the Run and Download actions and their requirements.

The service binds to loopback by default. A deployment needs a trusted
HTTPS endpoint, an exact UI origin allowlist, and a private build process
with suitable CPU and memory limits. The handler builds one source at a
time, accepts at most 128 KiB of BASIC, and returns at most 2 MiB of Wasm.
Build requests carry no application credentials. The caller verifies the
source hash, artifact hash, and Wasm declarations before using the result.

The Brickwright I/O artifact can contain typed GPIO imports. In an isolated
preview, **Build Wasm and run on Arduino Uno circuit** connects that worker
to a loaded circuit with one Uno and shows its serial output in Controller.
The service builds the compiled BASIC subset supported by the pinned frontend.

## Electron debugger

Set `WASI_SDK_PATH` to the WASI SDK 25 root when starting the service.
Both `wasm32-wasi` and `wasm32-brickwright` support a third request
field, `"assembler": "nmos6502"`, alongside `source` and `target`.
The service passes the selected guest profile to the pinned frontend and
echoes it in `X-Wasm-Assembler`. A CPU-only request permits WASI, NMOS
6502 and graphics imports. For the mixed Electron panel, send the
additional field `"debug": true`. The server requires the NMOS profile for
this option and echoes `X-Wasm-Debug: mixed-1`. The client checks both
headers and requires one each of the `crispbasic_debug` functions
`probe`, `write` and `read_command`. The worker verifies their signatures.
Use matching client and service versions for mixed debugging. The machine runs
locally in a worker. The service receives the BASIC listing at build time,
including any numeric Starter clock, visit, tour or score values embedded
in its execution copy. The editor keeps typed input, debugger events
and the replay recording local.

### Restoring a compiled checkpoint offline

Run this service from a checkout with the matching pinned compiler and
`crispbasic-compiler.lock.json`. For debug builds, the service exposes
the pinned CrispBASIC commit as `X-CrispBASIC-Revision`. This identifies
the frontend revision. The SHA-256 of the actual Wasm distinguishes
different builds, including different C toolchains.

On an explicit checkpoint save, after project autosave succeeds, the
browser can retain up to eight validated debug builds in IndexedDB
(2 MiB each). The lookup hashes the configured endpoint, target, NMOS
profile, mixed debugger version and serialized replay. A second hash
binds this key to the original execution source digest, compiler revision
and module digest. The cache contains the compiled program, which can
include literals from the listing. It does not store a separate copy of
the listing, endpoint URL, incoming keys or history. Do not rely on it
for confidentiality on a shared browser. Remove the checkpoint or clear
site data when appropriate.

Only an explicit restore after local target selection tries this cache.
The adapter repeats digest and WebAssembly import and export checks.
The worker still checks the ABI and the session checks the replayed
machine state. A project cannot supply a binary or choose the compiler URL.
These hashes detect mismatches and corruption. They do not authenticate
the browser's own storage against other code running on the same origin.
Ordinary builds always use the configured service. Older services without
the revision header still work online. Missing or evicted entries need
a compiler connection. See the [editor instructions](../../docs/BBC-BASIC-6502.md#continue-a-paused-project).

Serve the editor with `Cross-Origin-Opener-Policy: same-origin` and
`Cross-Origin-Embedder-Policy: require-corp` to enable shared memory for
both targets. Without isolation the browser refuses the Electron build
before posting the listing. Existing SDL requests use the original
two-field contract.

Run `WASI_SDK_PATH=/path/to/wasi-sdk node --test test/crispbasic-wasm-build.test.mjs`
from the repository root to compile the mixed BASIC and assembly fixture
over loopback on both targets. It reads a key, watches a display RAM
write and steps through the return to BASIC. The mixed case additionally
reads a two-dimensional array cell outside the preview, restores a
statement breakpoint from a fresh build and checks the result of USR.
