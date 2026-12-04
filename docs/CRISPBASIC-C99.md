# Compile BBC BASIC to C99

The Code tab offers **Compile BASIC** for the CrispBASIC BBC profile and a
**BBC BASIC (compiled C99)** profile for Arduino Uno/ATmega328P and Pico.
Compilation uses the independent compiler in
[CrispStrobe/crispbasic](https://github.com/CrispStrobe/crispbasic).
It passes the edited BASIC directly to that compiler, retains the authored
BASIC document, and adds C as a generated view. Unsupported syntax produces a
physical source-line diagnostic; a failed or stale request cannot replace
the source.

## Compiler assets in ordinary builds

The standalone repository owns the compiler. The interpreter extraction in
`packages/crisp-basic` is not overwritten by this integration.

`npm run integrate`, `npm run build:gui`, and `npm run build:gui:force` stage
the compiler automatically. `crispbasic-compiler.lock.json` records the exact
standalone repository commit and the SHA-256 and byte count of every source
and license file. The packager fetches that commit into
`.build/crispbasic-compiler/`; it does not follow a branch or execute package
installation scripts. It verifies all five files before replacing staged
assets. A valid staged package or an existing immutable source cache can be
used for an offline incremental build.

The individual preparation and verification commands are:

```sh
npm run package:crispbasic:compiler
npm run package:crispbasic:compiler:check
```

The stage contains five original source/license files and a SHA-256 manifest under
`packages/scratch-gui/static/crispbasic-compiler/`. Modules are loaded only
when the user selects Compile BASIC. Missing compiler assets produce a
specific setup diagnostic; the editor does not substitute another compiler.

To use an existing checkout or package as the source location, pass
`npm run package:crispbasic:compiler -- --package /path/to/crispbasic`.
Its files must still match the reviewed lock. Changing compiler revisions
requires updating the commit and hashes together. The supplied package must
contain `src/compiler/index.mjs`, `runtime.mjs`, `platform.mjs`, its source
normalizer and license.

CI tests immutable fetching, branch drift, offline cache rebuilding, hash
failures, and editor behavior. Production CI verifies the emitted compiler
assets again after webpack copies them into the final app.

## Existing C routes

On an Uno, the generated C's **Build C and emulate** action uses the existing
hosted C compilation seam and hands the resulting Intel HEX to the same
AVR firmware path as other C programs. The ordinary flash action accepts the
generated C too. It stays an explicit user action; compiling to C does not
flash anything. Requests select ATmega328P, C99, 16 MHz and the required
`-mdouble=64 -mlong-double=64` flags. The qualified toolchain is AVR GCC
14.2 with libf7 arithmetic and math symbols. Generated C checks both the
binary64 format and libf7 feature macros, so incompatible hosted toolchains
fail visibly. No reduced-precision fallback is
used. Successful compilation by itself is reported as build evidence, not
simulator or physical-device evidence.

Pico output requires the Pico SDK. The existing hosted RP2040 C route uses an
SRAM-only linker layout and does not supply that SDK. The guard therefore
refuses that route before a network request. Build using
`crispbasic compile program.bas --target pico --pico-sdk PATH`, then use the
existing firmware loader for the generated UF2/ELF. The Pico interpreter and
UART listing-upload routes remain separate choices.

For native C, save the generated source and compile it with GCC, or use the
standalone `crispbasic compile` command. The browser does not claim to have
executed a native executable merely because it generated C.

## Checks

```sh
node --test test/crispbasic-compiler*.test.mjs test/code-device-languages.test.mjs
```

The focused suite exercises the actual editor/document methods, target and
service routing, physical-line failures, stale asynchronous loads, source
retention, and exact tracked mirrors. The complete importer JSX was parsed
with esbuild, and staging plus loading the real standalone compiler was
checked. This is not a complete production-browser or hosted-service proof.

The standalone repository's `scripts/verify-compiler-boards.mjs` independently
executes four BASIC fixtures through BBCSDL, compiles each to firmware, and checks
two cold boots in Brickwright's pinned AVR and RP2040 simulators. See its
`COMPILING-BOARDS.md` for the source pins, commands, timing tolerance, observed
trace results and qualification limits.

## Reconciled standalone source and fresh integration qualification

`vendor-pins.json` and `crispbasic-compiler.lock.json` both select immutable
CrispBASIC commit `550f8396fdb652a1a14e3635681244d2d21e59dc`. All 185
vendored package files match that source byte for byte and mode for mode;
the separately staged five compiler files retain size and SHA-256 checks.
The ordinary sync path is `npm run sync:crispbasic -- --dir <checkout> --pin`.
Its exact-copy check is `npm run sync:crispbasic -- --dir <checkout> --check`.

The six tests requiring Brickwright's real board and Circuit models now live
in `test/crispbasic-integration/` and run through
`npm run test:crispbasic-integration`. Their assertions are preserved from the
prepared extraction; only package/import paths moved. Upstream owns the
standalone CPU-emulation workflow. The compiler asset/editor job remains
in Brickwright's runtime workflow.

The [fresh receipt](receipts/crispbasic-reconciliation-20261128.json) records
**48 focused and package-identity checks, 47 complete supplier-history checks,
and 102 real-WASM integration checks**, all passing with zero skips. Three
transcripts, exact test/source hashes and the authenticated WASM recipe are
retained beside it. The actual staged compiler was also loaded through the
editor adapter, generated C99, built with GCC 14 and produced 22 output bytes
identical to the independent BBCSDL reference. This checks source retention,
diagnostics, stale loads, packaging, GPIO timing, electrical solver behavior,
procedures, source round trips and the saved motor Circuit.

This local qualification does not claim production-browser or hosted-service
execution. Current-head hosted build/unit/production gates remain separate.

## Current Brickwright generator and CAD test route

Brickwright consumes the shared `sb3-creator` generator at immutable revision
`256ae33cf5cfc9e378adf2963e2d7b4de2561efe`. Both tracked generator mirrors and
the complete gallery are checked against that supplier. This includes the
qualified 8255 raw-pin write repair and does not change the separately pinned
CrispBASIC compiler source.

The four real interpreter/Circuit/CAD physics cases now run from
`test/crispbasic-wasm/cad-physics.test.mjs`. After building the WASM runtime and
staging the pinned CAD SDK, run:

```sh
node --test test/crispbasic-wasm/cad-physics.test.mjs
```

The runtime workflow executes that suite explicitly before production editor
qualification. The ordinary integration glob excludes this directory, so each
case has one mandatory runtime owner. Documentation inside the immutable
`packages/crisp-basic` snapshot describes its source revision; these consumer
paths and supplier updates belong here.

## Qualify a standalone Wasm error handler

Compile [handled-graphics.bas](../test/fixtures/crispbasic/handled-graphics.bas)
with the candidate CrispBASIC compiler and the pinned Emscripten SDK. Build it
for both `wasm32-wasi` and `wasm32-brickwright`. On the Brickwright target, add
`230 IF POINT(160,84)<>5 THEN CLG` before the final `END` and renumber that
`END` to 240 to exercise the synchronous graphics import.

Pass the resulting file to `scripts/verify-code-compiled-wasm.mjs` with
`--handled-error <file>` after its usual loop, finite and Cowgol fixtures.
Run the WASI file with the non-isolated `vdu` host and the Brickwright file
with the isolated SDL host. The fixture draws magenta only when the handler
observes both the expected error number and the source line. The probe checks
that pixel in Controller and requires exit status zero.
