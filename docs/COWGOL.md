# Cowgol in Brickwright

The Code tab can run the checked Blocks subset on the Scratch stage. From
**None / In-app**, choose **Cowgol · CP/M (Z80)** or **Cowgol · CP/M (8080)**
for native programs in the in-app console. The packaged WebAssembly compiler
builds both outputs offline. A circuit or project machine selection is optional.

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
