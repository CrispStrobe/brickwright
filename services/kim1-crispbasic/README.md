# Expanded KIM-1 BASIC compiler

The service compiles the vendored CrispBASIC dialect and links it with the
vendored cc65 recipe for expanded KIM-1. Install cc65 and run from a Brickwright
checkout with Node.js 22 or later.

```sh
BW_KIM1_EDITOR_ORIGINS=http://127.0.0.1:4198 node services/kim1-crispbasic/server.mjs
```

Set `BW_CRISPBASIC_KIM1_ENDPOINT` when building the editor. For a local
preview use `http://127.0.0.1:8838/compile/kim1`. The service binds to
loopback. Set `BW_KIM1_PORT` to change the port and `CL65` to choose another
cc65 executable. Allow the applicable editor origins explicitly. macOS Tauri
uses `tauri://localhost`.

The route expects a JSON POST with `contract: 1` and the BASIC `source`.
It returns `contract: 1`, `target: "kim1"` and the Intel HEX `hex`.
The shared service accepts at most one build at a time and cancels work on
disconnect or deadline. The linker and app validate the image in expanded
RAM at `$2000–$3BFF`. Brickwright launches the image through its monitor and
displays the terminal in Controller.

Run the end-to-end editor check against a configured build and a shared
Chromium installation.

```sh
node scripts/verify-code-kim1-basic.mjs http://127.0.0.1:4198/basic-kim1-run/ http://127.0.0.1:8838/compile/kim1
```
