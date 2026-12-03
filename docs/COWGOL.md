# Cowgol in Brickwright

The Code tab can run the checked Blocks subset on the Scratch stage. From
**None / In-app**, choose **Cowgol · CP/M (Z80)** or **Cowgol · CP/M (8080)**
for native programs in the in-app console. The packaged WebAssembly compiler
builds both outputs offline with Cowgol’s own Z80 and 8080 assemblers. A circuit
or project machine selection is optional.

To run a compiled Cowgol application, choose **None / In-app** and
**… → Open compiled Wasm…**. WASI console applications write to Controller.
Applications built with `wasm32-brickwright` can also draw into the Controller
canvas and use its turtle. Canvas coordinates start at the top left of a
480 × 360 surface. Turtle coordinates use the Scratch convention, with the
origin at the centre, positive Y upwards and direction 90 pointing right.
`bw_canvas_present()` shows the current frame. The final drawing stays
visible until you open another application or switch context. **Stop**
terminates the worker.

Canvas and turtle support covers drawing and console callbacks. A file that
requires GPIO or timing callbacks reports that it needs a different host.
The application-file routes use precompiled files.

The Code matrix lists supported machine targets and compiler requirements.
Cowgol AVR, DOS, 6502 and RISC-V routes require an available compiler for that
target. Check that the build supplies the relevant target before selecting it.

The command line uses the same artifact validation. It accepts Cowgol directly,
and can generate Cowgol from the checked Pseudocode or Scratch subset.

```sh
node bin/bwlite.mjs cowgol targets
node bin/bwlite.mjs convert example.bw --to cowgol --target z80-cpm --out example.cow
node bin/bwlite.mjs cowgol build example.cow --target z80-cpm --out example.com
```

Both CP/M CLI targets use the packaged compiler by default. Other CLI targets
take an explicit `--endpoint` or `BWLITE_COWGOL_ENDPOINT`. The CLI writes the
validated artifact only after successful compilation.

## Refresh the bundled CP/M compiler

The bundled compiler comes from Cowgol revision
`939b90d340ecc2e3f29662457124f70c87f45a6e`. Download the
`cowgol-cpm-wasm-tools` artifact from GitHub Actions. Its ZIP SHA-256 is
`83061e1daf485365ec61e52e28d098d4b4343a8a005b86744b7fee08cda26bb8`.
[Supplier qualification run](https://github.com/CrispStrobe/cowgol/actions/runs/47008111771)

The [native Linux i386 LLVM update](https://github.com/CrispStrobe/cowgol/pull/55)
landed at `6c50cbb71a1d06813c8eb0a1098c5043a5cd9787` as a step toward browser-hosted i386 builds. The [qualified CP/M package](https://github.com/CrispStrobe/cowgol/actions/runs/47040011550)
matched all 37 files in the shipped CP/M package byte for byte.

The staging script accepts the original Actions ZIP and the supplier's wrapped
ZIP layout. It copies the verified compiler, assemblers, runtime, and notices.

```sh
python3 scripts/stage-cowgol-cpm-upstream.py cowgol-cpm-wasm-tools.zip SOURCE_REVISION ARCHIVE_SHA256 /tmp/cowgol-cpm-stage
node scripts/package-cowgol-wasm.mjs --from /tmp/cowgol-cpm-stage
node scripts/package-cowgol-wasm.mjs --check
```
