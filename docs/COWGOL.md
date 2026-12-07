# Cowgol in Brickwright

For a complete source, module, and interpreter example, see
[Compile and link a Cowgol EM module](COMPILER-WORKFLOWS.md#compile-and-link-a-cowgol-em-module).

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
npm run cli -- cowgol targets
npm run cli -- convert example.bw --to cowgol --target z80-cpm --out example.cow
npm run cli -- cowgol build example.cow --target z80-cpm --out example.com
```

The CP/M, EM22, and EM44 targets use the packaged compiler by default.
For a hosted compiler route, set `--endpoint` or `BWLITE_COWGOL_ENDPOINT`.
The CLI writes the validated artifact only after successful compilation.

## Build firmware for STC89C52RC

Use the [Cowgol STC89 host stages and native ACK SDK](https://github.com/CrispStrobe/cowgol/blob/54163de124a4c96fb514dfb871d4222e04186409/doc/brickwright-8051.md#build-with-the-native-ack-em22-provider).
Set `cowgol_dir` to the built Cowgol checkout and `native_ack` to the ACK SDK's
`bin/ack` path. The native driver supplies the STC89 memory layout, board
runtime and checked Intel HEX output.

```sh
npm run cli -- cowgol em-build "$cowgol_dir/examples/brickwright/stc89c52rc.cow" \
  --target stc89c52rc --cowgol-dir "$cowgol_dir" --native-ack "$native_ack" \
  --out catalog.ihx --emit-em catalog.e
```

The catalog firmware printed `Cowgol on STC89C52RC`, `1` and `42` over UART,
followed by exit status zero on the emulator. Its HEX digest matches the
supplier receipt. A source error preserves the previous HEX and EM outputs.
Load `catalog.ihx` into an STC89C52RC firmware session to run it. The Code tab
currently requires its separately configured compiler for authored Cowgol.

## Refresh the bundled CP/M compiler

The bundled compiler comes from Cowgol revision
`6c50cbb71a1d06813c8eb0a1098c5043a5cd9787`. The
`cowgol-cpm-wasm-tools` artifact ZIP has SHA-256
`cd8a07b91036c2c28b3a468ea954f53f659baeb96a78577520eb2e2b99a64afb`.
[Main-branch artifact](https://github.com/CrispStrobe/cowgol/actions/runs/47043240799)

The merge tree matches the qualified [native Linux i386 LLVM update](https://github.com/CrispStrobe/cowgol/pull/55).
All 37 CP/M payload files match the [qualified PR build](https://github.com/CrispStrobe/cowgol/actions/runs/47040011550)
and the previously bundled package byte for byte.
Cowgol main and master moved to `967d2cd42d8f3afe20ab582e8c6c1451bfbd35e5`
with the [native Linux i386 qualification evidence](https://github.com/CrispStrobe/cowgol/pull/56).
Those changes are confined to reports and documentation. The bundled
package retains the exact revision of its upstream build.

The staging script accepts the original Actions ZIP and the supplier's wrapped
ZIP layout. It copies the verified compiler, assemblers, runtime, and notices.

```sh
python3 scripts/stage-cowgol-cpm-upstream.py cowgol-cpm-wasm-tools.zip SOURCE_REVISION ARCHIVE_SHA256 /tmp/cowgol-cpm-stage
node scripts/package-cowgol-wasm.mjs --from /tmp/cowgol-cpm-stage
node scripts/package-cowgol-wasm.mjs --check
```
