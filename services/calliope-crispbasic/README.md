# Calliope mini 1.x BASIC compiler

The service compiles CrispBASIC source into a Cortex-M0 image for the Calliope mini 1.x LabWired model. It links the nRF51 UART, timer, and ring-pad GPIO host and checks the flash bounds and reset vector before returning Intel HEX.

Run it from a Brickwright checkout with dependencies installed and ARM GNU GCC, binutils, and newlib-nano on PATH. Set `BW_CALLIOPE_COMPILER_ENTRY` to `src/compiler/index.mjs` from the reviewed CrispBASIC revision that supports `calliope-mini-v1`. The process checks for the target during startup.

```sh
BW_CALLIOPE_COMPILER_ENTRY=/path/to/crispbasic/src/compiler/index.mjs \
BW_CALLIOPE_EDITOR_ORIGINS=http://127.0.0.1:4198 \
node services/calliope-crispbasic/server.mjs
```

The service binds to loopback on port 8828. Set `BW_CALLIOPE_PORT` to change it, or `ARM_GNU_PREFIX` to use an alternate cross-toolchain prefix. Provide a comma-separated list when allowing more than one editor origin.

Set `BW_CRISPBASIC_CALLIOPE_ENDPOINT` when building the GUI to enable Code Run
for this profile. Use the complete `/compile/calliope-mini-v1` URL. The GUI
also needs bundled LabWired assets and permission to use remote toolchains.
The profile's C99 source export uses the pinned browser compiler and can run
without a compiler endpoint.

Set the endpoint in the Brickwright repository's Actions variables for the
shared editor, desktop release and mobile bundle workflows. For Vercel, set
the same name in the intended environment and rebuild. Use the complete HTTPS
URL of the deployed compiler route in distributed builds. The URL is embedded
in the frontend at build time.

Configure `BW_CALLIOPE_EDITOR_ORIGINS` with the deployed editor origins and
include `tauri://localhost` for macOS Tauri. Check the actual request origin
from each native build before adding it. Verify the configured release from
Code using both Run controls, confirm serial and a ring-pad transition in
Controller, then Stop and confirm the widget output clears.

The Code editor sends JSON `{"contract":1,"source":"PRINT 42\nEND"}` by POST to `/compile/calliope-mini-v1`. A successful response contains `contract`, `target`, and `hex`. With `"lines":true` in the request, the build adds GCC `-g` (the HEX is unchanged) and the response also carries `lines: {file: "editor.bas", sites: [{start, end, line}]}`, the BASIC line sites for Code's source debugger. Any other extra key is refused. Source diagnostics can include `line` and `column`. The server allows one build at a time, caps request bodies at 64 KiB, and cancels work when the client disconnects or the build deadline expires.

The firmware targets LabWired. Physical flashing requires separate board support and hardware qualification.
