# Generic 8052 console core

Use emu8051-stc revision `b3d28a7a45d5a49ca14e702f75f9f49d09b58e74`
and apply [emu8052-console.patch](emu8052-console.patch) in that checkout.
The additional entry point initializes the standard core, sets the external
RAM address range to 0x0000–0x7fff and installs the SBUF write hook from
the fork's native emulator. The existing timer and UART core transmits
those bytes. The separately packaged Code console uses only the entry
point, HEX loader, UART ring, program memory and execution functions.

With Emscripten 6.0.2, build from the patched checkout. Set
`BW_8052_ASSETS` to an absolute output directory before running this command.

```sh
emcc -O2 core.c opcodes.c disasm.c stc12.c debug.c checkpoint.c wasm_api.c \
  -sMODULARIZE=1 -sWASM_BIGINT=1 -sENVIRONMENT=worker,node \
  -sEXPORTED_FUNCTIONS=_malloc,_free -sEXPORTED_RUNTIME_METHODS=HEAPU8 \
  -o "$BW_8052_ASSETS/core.mjs"
```

[Provenance](../../overlay/scratch-gui/static/emu8052/provenance.json)
records the engine, patch and artifact identities. The route qualifies
UART output and ACK's exit byte. The console does not offer UART input,
circuit pin connections, GPIO hardware or cycle-accurate serial timing.
