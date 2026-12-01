# CrispBASIC Wasm compiler service

The CrispBASIC SDL profile can build the active BASIC source into a
`.wasm` file. The Run menu builds the WASI target and renders it in
Controller Widgets. Hosts with cross-origin isolation use live SDL. Other
hosts, including the macOS Tauri custom scheme, offer a VDU preview of the
Wasm program's completed output. The Download menu offers WASI and Brickwright I/O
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
selected target to that URL. Live SDL, opening an existing Wasm SDL
file, and running with a circuit require cross-origin isolation. The VDU
preview runs draw-only and console listings without isolation.

The service binds to loopback by default. A deployment needs a trusted
HTTPS endpoint, an exact UI origin allowlist, and a private build process
with suitable CPU and memory limits. The handler builds one source at a
time, accepts at most 128 KiB of BASIC, and returns at most 2 MiB of Wasm.
Build requests carry no application credentials. The caller verifies the
source hash, artifact hash, and Wasm declarations before using the result.

Build Wasm and run on Arduino Uno circuit uses the Brickwright I/O ABI.
Keep the Code machine on Scratch stage and load a circuit with exactly one
Uno. The Button Counter circuit uses button D2 and LED D13. In the SDL
profile, the example “Light an LED with an Uno button” reads that button
and drives the LED through the Circuit simulator. Output uses the VDU
preview in Controller Widgets. Stop releases the Circuit clock and pins.
The service builds the compiled BASIC subset supported by the pinned
frontend.
