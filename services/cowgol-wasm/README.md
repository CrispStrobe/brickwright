# Cowgol Wasm compiler service

The pinned Cowgol driver builds an edited Code listing into a WebAssembly
command module. Under Scratch stage, Cowgol offers a WASI console and a
Brickwright Wasm console. Both run in the existing Code execution worker.
The two Download actions save each ABI's application bytes. An unchanged
source and ABI reuse the artifact already built for Run.

Run the service on macOS or Linux with Python 3, Emscripten and a host C
compiler on PATH. Use a clean Cowgol checkout at
`f140190f84062ab074ce036d55dd4f0ba8db9996`.

```sh
BW_COWGOL_SOURCE_DIR=/path/to/cowgol \
BW_COWGOL_WASM_ORIGINS=http://127.0.0.1:18750 PORT=18752 \
  node services/cowgol-wasm/server.mjs
```

Set `BW_COWGOL_WASM_ENDPOINT=http://127.0.0.1:18752/compile` when
building the GUI and serve Brickwright from the listed origin. The actions
require a distribution with remote toolchains enabled. They submit editor
source to the configured endpoint. The service defaults to loopback. A
hosted deployment needs an isolated build account, an HTTPS endpoint, a
specific origin allowlist and process resource limits.

The compiler accepts a single listing with documented bundled headers.
The Brickwright console supplies print callbacks. Programs using GPIO,
canvas or turtle callbacks need a host that implements those callbacks.
