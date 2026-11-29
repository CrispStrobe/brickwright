# Repository language audit

`npm run audit:corpus` inventories every tracked `.bas` and `.bbc` file, then
runs source preparation, the independent compiler and the actual pinned
BBCSDL interpreters. It also includes the shared compiler, interpreter and
numeric-formatting fixture modules. The starting census is 22 BASIC files and
50 reusable fixtures; new tracked BASIC files are discovered automatically.

Build the two interpreter backends first:

```sh
npm run build:native
npm run build:wasm
npm run audit:corpus
```

The native compiler must be available as `gcc`, or selected through
`CRISP_BASIC_C99_CC` / `--cc`. The audit requires both real interpreter artifacts
and returns a failure if either is missing. Existing builds can be selected
explicitly:

```sh
node scripts/audit-corpus.mjs \
  --native-executable /path/to/crispbasic-native \
  --wasm-module /path/to/wasm/crispbasic.mjs \
  --output .build/repository-corpus-audit.json
```

## What the audit establishes

Each program retains a source digest, original filename, source map and a
separate outcome for each path:

| Path | Check |
| --- | --- |
| Source preparation | Latin-1 input validation, numbered-source loading and physical-line mapping |
| Native BBCSDL | Actual execution with a bounded lifetime and fixed input, where the native host provides the needed features |
| BBCSDL WASM | Actual execution using the pinned binary64 interpreter; portable pin programs receive an explicit logical host |
| Native C99 | Independent parsing, C generation, GCC compilation and execution using the native BBCSDL numeric profile |
| Binary64 C99 | Independent parsing, C generation, GCC compilation and execution against the actual WASM reference |
| Pico / Uno | Independent parsing and C generation for each platform adapter; this step does not build or execute firmware |

Compiled programs must match their corresponding reference's complete stdout
bytes and exit status. Deliberate runtime failures must match the stdout prefix
and physical source line; interpreter and compiler diagnostic wording remains
separate. Portable pin comparisons also require exact logical traces. The two
reviewed unsupported corpus constructs, `GET` and `ON ERROR`, must produce
mapped compiler refusals. Any other refusal fails the audit, and a previously
refused construct becoming accepted requires an explicit review of that gate.

The JSON receipt records source and tool hashes, every program's result,
generated-C hashes, output bytes, diagnostics, comparison mode and totals. It
is replaced atomically after each program so partial results survive an
interruption. Final `status: "passed"` is written only after all records have
been evaluated without unexpected failures. Generated native C and executables
remain under `.build/repository-corpus/` for inspection.

For a quick front-end check without either interpreter or GCC:

```sh
node scripts/audit-corpus.mjs --static --output .build/repository-corpus-static.json
```

That mode records `mode: "preparation-and-C-generation"` and zero interpreter,
compiled-executable and differential execution counts. Source preparation by
itself is not a BBC BASIC syntax parser.

## Host boundaries

The native headless interpreter does not expose the portable pin bridge. Those
native reference entries are explicitly `unavailable-host-feature`; they are
not differential passes. Their binary64 comparison uses the real WASM
interpreter and identical static logical inputs on both sides.

The named-board examples are also exercised with their scheduled input fixtures
by `npm run test:wasm`. This corpus audit uses the common static logical-host
contract, because the generated native C adapter has no external input
scheduler. It does not claim that these runs exercise electrical circuits,
MCU CPUs or CAD physics. In that host the CAD robot example correctly reaches
a floating-input diagnostic when it asks for an unconnected encoder; the
receipt records that failure rather than a completed robot simulation.

Deliberate division-by-zero and binary64 decimal-overflow examples are retained
as expected runtime failures. Numeric-profile differences are compared against
the appropriate backend rather than against one universal output.

## Complete test coverage

`npm run test:all` runs the existing headless/native/WASM and compiler suites,
then this corpus audit. The source-only `npm test` includes the automatic
corpus census and the full-SDL web packaging boundary tests. Other embedded
test programs remain in their owning suites; the receipt does not describe
those programs as members of this reusable corpus.

Full SDL native execution, headless browser execution, full SDL browser
execution and real MCU firmware are separate qualification routes with
additional dependencies. The CI workflows retain those gates. For the AVR
stack-storage check alone, `npm run test:compiler:avr` requires an actual
binary64-capable AVR compiler and fails when it is unavailable.

The ARM CPU workflow also runs the independent compiler differential suite on
both ARMv7 and AArch64. `scripts/run-compiler-cpu-tests.py --target linux-armv7`
(or `linux-arm64`) uses the installed cross GCC and QEMU, verifies each linked
ELF's architecture, and executes both the interpreter and generated C as guest
instructions. Its receipt retains tool identities, interpreter and generated
ELF hashes, complete logs and test counts. Missing tools, the wrong ELF
architecture, failed comparisons or skipped tests fail that gate. The wrapper's
local unit tests use real host GCC and a transparent process stub to check
stream/argument/exit handling; those unit tests are not ARM execution evidence.

The WASM CI job runs the complete corpus after building both interpreter
backends and uploads its JSON receipt, including a failed or interrupted
receipt when available. Passing these tests establishes the recorded cases;
it does not prove equivalence for every possible BBC BASIC program.
