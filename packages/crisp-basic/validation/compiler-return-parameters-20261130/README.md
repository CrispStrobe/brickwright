# Scalar RETURN parameter qualification — 30 November 2026

The independent CrispBASIC C99 compiler now accepts scalar `RETURN` parameters
in `PROC` and `FN` definitions. The implementation is reviewed in
[PR #20](https://github.com/CrispStrobe/crispbasic/pull/20). This directory records
completed **local** qualification; hosted target workflows are tracked by that
PR and remain pending in this snapshot.

## Exact source identities

The final implementation is
[`2de9f164755f9e283a6bef4bc0dbaef3fdca2905`](https://github.com/CrispStrobe/crispbasic/commit/2de9f164755f9e283a6bef4bc0dbaef3fdca2905).
The initial implementation and first qualification used
[`f5d7b4c52cfcd55d2e7b3b1c91e26eff976fecc6`](https://github.com/CrispStrobe/crispbasic/commit/f5d7b4c52cfcd55d2e7b3b1c91e26eff976fecc6).

The final change touches only `src/compiler/runtime.mjs`: the extra restoration
helpers are conditional on `CB_RETURN_PARAMETERS`, while a program without
`RETURN` uses the previous restoration routine unchanged. The archive retains
the exact patch, commit/tree identities and final source files. Both the initial
and final full differential runs recorded **154 source, test and package
fingerprints before and after execution**, with no changes during either run.

Nine existing public MCU fixtures were independently emitted with the final
compiler and baseline
[`a08c3e47`](https://github.com/CrispStrobe/crispbasic/commit/a08c3e47e171bf14e8b120f5e9238ab7e2ab27bd).
Their preprocessed C is byte-identical for both native and binary64 profiles:
**18 of 18 exact comparisons**. This verifies that the new restoration path adds
no C-code change to these established programs. It is separate from actual
firmware building or execution.

## Qualified behavior

Scalar actuals are captured and copied in from left to right. All arguments
finish evaluation before values bind to formals in the reference's reverse
order. On return, body `LOCAL` bindings are restored first, all outgoing values
are staged, and copyback runs in reverse order. Consequently, the first formal
wins when two `RETURN` formals name the same caller destination.

The checks cover numeric, double, signed32, byte and string variables; native
int64 variables retain the existing profile boundary. Writable array elements
are also accepted, with their index evaluated once and their original storage
retained across later argument side effects. Whole-array reference parameters can
be mixed with scalar `RETURN` parameters.

The suite verifies same-name and crossed actual/formal names, duplicate actuals,
ordinary formals that also name an output destination, undefined actual
initialization, nested and recursive forwarding, dynamic scope, repeated
`LOCAL` shadows, string ownership, returned FN strings, embedded NUL/Latin-1
bytes, numeric conversion ordering, early `ENDPROC`, array bounds, continuations
and copyback diagnostics at the return site. Numbered sources retain the
distinction between physical source lines and BASIC line numbers.

## Completed local checks

| Gate | Revision | Result |
| --- | --- | --- |
| Generated native C versus independent native BBCSDL | Final `2de9f164` | 545 passed; zero failures, skips or cancellations |
| Generated binary64 C versus independent BBCSDL WASM | Final `2de9f164` | 499 passed; zero failures, skips or cancellations |
| Compiler core, CLI, target emission and refusal checks | Final `2de9f164` | 217 passed; 34 explicit optional-tool skips; zero failures |
| New RETURN coverage within those suites | Final `2de9f164` | 46 native, 45 binary64 and 16 core checks |
| Address/undefined-behavior checks within the new core suite | Final `2de9f164` | Eight executions; four original fixtures in both profiles |
| Additional independent ownership/exit-path sanitizer review | Final `2de9f164` | Six executions; three original adversarial programs in both profiles |
| Actual standalone WASM builds/executions | Final `2de9f164` | `wasm32-wasi` and `wasm32-brickwright`; two exact executions |
| Actual generic RV32 ELF/BIN build and CPU execution | Final `2de9f164` | Two successful independent cold boots |
| Actual Arduino Uno HEX/ELF build and MCU execution | Final `2de9f164` | Two successful independent cold boots |
| No-RETURN preprocessed C equality with baseline `a08c3e47` | Final `2de9f164` | Nine fixtures × two profiles; all 18 byte-identical |
| Source/package checks | Initial `f5d7b4c` | 230 passed; zero failures or skips |
| Workflow contracts | Initial `f5d7b4c` | 11 passed; zero failures or skips |

The initial `f5d7b4c` full differential runs also passed 545 native and 499
binary64 checks. They are retained as separate historical runs. These selections
overlap; their counts are not additive. The final change leaves all package,
workflow, test and generator inputs unchanged except the conditional runtime
helper described above.

The first focused run passed 105 checks and failed two new test assertions that
expected a BASIC line number in the compiler's physical-line diagnostic. The
test now independently requires reference physical line 8 / BASIC line 200 and
compiled physical line 8. Its final focused run passed all 107 checks. Both logs
are preserved; the initial failures are not relabelled as passes.

Three additional original adversarial review programs cover crossed/duplicate
strings, retained string-array element destinations with FN results, and CASE
early return with loop EXIT. Their independent outputs and six sanitizer
executions are retained with the standalone probe source in the archive.
Sanitizer leak detection is disabled because this runtime retains process-life
global allocations; these executions check address and undefined-behavior
errors during parameter, string and array ownership changes.

### Reference provenance

The native reference is an existing, pinned **core-only** x64 BBCSDL build at
upstream `6c302988ee2a08c5f9a65fa3eb8e76bcacc6079f`; its standard library set is not
complete. The WASM reference is an existing build of the same upstream revision
using Emscripten 3.1.64. Their executable/module/WASM bytes were rechecked against
their retained build receipts. The archive includes these small reference
artifacts, their receipts and applicable notices. No new local interpreter build
is claimed.

The 34 skipped core checks require optional AVR binary64, WASI, freestanding or
legacy compiler/CPU dependencies not configured for that core-suite invocation.
Later dedicated checks used discovered cached toolchains for the new Uno, WASM
and RV32 fixture. These passes remain separate from the original skips, which
stay visible in the raw log. Hosted target workflows supply their own additional
build and execution evidence; they are not inferred from successful C emission.

### Fresh target execution of the new fixture

`examples/compiler/return-parameters.bas` produced the exact ten output bytes
`8:go!:10\r\n` on each of these newly built routes:

| Target | Artifact/resource observation | Executed checks |
| --- | --- | --- |
| `wasm32-wasi` | 26,271-byte module; 16 MiB bounded memory | Exact execution and rejected memory growth |
| `wasm32-brickwright` | 26,271-byte module; same bytes for this console-only fixture | Exact execution and rejected memory growth |
| `riscv32` | 88,620-byte ELF; 72,752-byte BIN | Two cold boots, each 16,116 instructions and 944 measured stack bytes |
| `arduino-uno` | 17,994 / 32,256 flash bytes; 768 / 1,536 allowed static RAM bytes | Two MCU cold boots with exact UART bytes |

The Uno check retains the existing 512-byte stack reserve. Static RAM and these
program-specific measurements do not establish a worst-case stack/heap bound.
Its toolchain archive identities, all 4,495 extracted regular files and 880
symlinks, the pinned MCU adapter and installed dependency fingerprints are
retained in the provenance. RV32 receipts retain guarded memory/stack checks,
toolchain identity and the pinned `bw-board` simulator. No physical boards were
used. A fresh local Pico build was unavailable because its required SDK was not
present; its hosted gate remains pending in this snapshot.

Some later build receipts record a modified evidence README. All recorded
compiler, fixture and adapter inputs were independently checked against the
frozen implementation and dependency revisions. The remote readback checked
565 of 566 tracked entries byte-for-byte, including all executable inputs; only
that evolving evidence README differed.

### Companion original-source corpus

The separate private `CrispStrobe/bbcbasic` audit at exact initial compiler
`f5d7b4c` accepted **249 of 1,040 text originals per C99 profile**, up from 243.
It completed **498 actual host C builds and 114 exact interpreter comparisons**,
with zero unexpected failures. All 1,620 original byte identities and format
classifications, and the previous 104 exact comparison outcomes, were preserved.
Its 39 compiler/audit input hashes remained unchanged through that run.

That is the original `f5d7b4c` audit, not a fresh 498-build run at the final guard
revision. Its sources, generated derivatives and complete receipts remain in
the private repository and are not included in this public archive. No sanitizer
claim is made for that complete corpus census.

For the six newly accepted originals, all twelve final native/binary64
preprocessed C outputs also exactly match the retained C that was built in the
`f5d7b4c` audit. The private receipt preserves that comparison without claiming
new executions.

## Explicit boundaries

- `RETURN` whole-array parameters, structure/indirection destinations and
  arbitrary expression actuals are refused. A destination must be an
  unparenthesized scalar name or a supported array element.
- Duplicate formal names retain the existing diagnostic. Duplicate actual
  destinations are supported and tested.
- Calls whose argument evaluation may mutate or rebind a scalar string formal
  are explicitly refused. BBCSDL distinguishes moved-string errors from
  in-place modifications of saved string storage; the compiler does not
  substitute different ownership semantics. Mutations of unrelated captured
  actual strings remain supported.
- Binary64 retains its existing refusal of int64 variable storage. Compact C89
  retains its refusal of all `PROC`/`FN` definitions; all thirteen compact target
  descriptors are checked against that boundary.
- All 21 C99 target descriptors can emit the new source. This local emission
  result does not establish every target toolchain, memory budget or peripheral.
- No physical hardware or physical peripheral qualification was performed.

## Archive and reproduction

`archive.json` identifies the compressed archive. `archive-members.json` records
every regular member's path, byte length, permissions and SHA-256. Verify both
the compressed bytes and every uncompressed member with:

```sh
python3 validation/compiler-return-parameters-20261130/verify.py
```

The archive contains complete initial/final local logs, source fingerprints,
original synthetic probe programs and observations, the standalone supplemental
review probe, reference binaries and notices, source snapshots, and the exact
initial-to-final patch. `local-qualification.json` is the compact machine-readable
entry point.

At the final source revision, the normal commands reproduce the main local
gates when the documented reference/toolchain dependencies are supplied:

```sh
npm run test:compiler
npm run test:compiler:parity
npm run test:compiler:wasm-parity
```

The archived `verify-no-return-emission.mjs` reproduces the 18 exact
preprocessor comparisons using a final checkout and a baseline source checkout.
The initial probe scripts retain their original invocation paths as provenance;
their BASIC sources and exact observations are also preserved as JSON.
