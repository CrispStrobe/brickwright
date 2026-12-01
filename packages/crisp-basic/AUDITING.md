# Auditing an external BASIC corpus

`scripts/audit-external-corpus.mjs` measures a separate Git checkout against
CrispBASIC's independent compiler. It does not copy that corpus into this
repository. Use it to distinguish source-format exclusions, language refusals,
C generation, real native builds, and selected interpreter comparisons.

```sh
# Classify every tracked .bas/.bbc file through all four compiler profiles.
node scripts/audit-external-corpus.mjs --root /path/to/corpus

# Build every accepted native and binary64 translation unit with real GCC.
node scripts/audit-external-corpus.mjs --root /path/to/corpus --build-native
```

Both the corpus and this compiler must be complete Git checkouts. The report
records their commit and tree IDs, tracked changes, actual compiler-source
hashes, the audit script's hash, and every selected input's hash and byte count.
Dirty checkouts are recorded explicitly; their results must not be attributed
to the clean commit alone. The compiler source hash map binds the loaded files
even when local compiler edits have not yet been committed.

The default report is `<corpus>/.build/crispbasic-external-audit.json`.
Generated native C and executables go to
`<corpus>/.build/crispbasic-external-audit/`. Override these with `--output` and
`--work-dir`. A report cannot replace a tracked source file or its selection
manifest, and a work directory cannot overlap tracked corpus or compiler inputs.
The preflight resolves directory aliases and checks every planned output for
symlink or hardlink aliases of protected inputs. Generated C and reports use
atomic writes with exclusive temporary files. Keep reports, generated C and
executables with the corpus: diagnostics, filenames and observed output can
contain private material or code with separate redistribution terms.

## Selection manifest

The default census comes from `git ls-files`, with case-insensitive `.bas` and
`.bbc` extensions. Other extensions are not guessed from their names or opened
indiscriminately. Supply an explicit manifest to include known source files:

```json
{
  "schemaVersion": 1,
  "additionalPaths": ["examples/numbered-program.txt"],
  "execution": [
    {
      "path": "examples/hello.bas",
      "input": "",
      "expectedText": "Hello\r\n"
    }
  ]
}
```

Paths use repository-relative forward slashes and must exactly name tracked
files. No glob expansion or parent-directory traversal is accepted. Execution
entries must name selected candidates; duplicates, unknown fields and missing
paths are configuration failures. `input` and `expectedText` are optional
Latin-1 strings. In particular, `\r\n` is distinct from `\n`; NUL and other raw
VDU bytes can be represented with JSON escapes. Input is limited to 1 MiB.
The manifest itself is identified by its SHA-256 digest in the receipt.

An empty or absent `execution` array requests no program execution. A nonempty
array makes execution mandatory for those exact sources and requires all of
the following:

```sh
node scripts/audit-external-corpus.mjs \
  --root /path/to/corpus \
  --manifest /path/to/corpus-selection.json \
  --build-native \
  --native-executable /path/to/crispbasic/.build/crispbasic-native \
  --wasm-module /path/to/crispbasic/.build/wasm/crispbasic.mjs
```

The WASM module requires its sibling `crispbasic.wasm`. The report hashes both
files and the native interpreter executable; build or authenticate those
interpreters using their own normal qualification before running the audit.
Missing prerequisites fail the audit. A required execution source that cannot
be compiled in either native profile also fails; it is not a passing skip.

Select deterministic, standalone programs with understood host requirements.
Definition-only fragments need an explicitly reviewed runnable fixture; this
tool does not prepend `END`, rewrite source, supply missing libraries or remove
OS commands. Native reference and compiled execution are for trusted inputs.
Process limits do not provide a filesystem or OS sandbox.

## Source formats and language classifications

The tool applies the public `sourceFromFileBytes` policy. Valid UTF-8 text
takes precedence, including a text file named `.bbc` and a CR-only numbered
file whose bytes also happen to match binary framing. Source preparation then
checks the normal Latin-1 and control-byte restrictions without changing the
dialect. Preparation is a loading check; it is not reported as a BASIC parse.

Russell/Z80/x86/SDL tokenized files and Acorn/RISC OS tokenized files have
different record framing. The audit recognizes both and records them as
explicit compiler exclusions: this compiler accepts plain-text source. It does
not detokenize either format before compiling or claim binary compatibility
from a successful framing check. Invalid UTF-8 outside those formats is a
separate source-encoding exclusion. Valid UTF-8 with invalid source controls
retains its normal source-preparation and compiler diagnostics.

Every selected text source is offered to these four profiles:

| Profile | Compiler target | Numeric profile | Optional build/execution |
| --- | --- | --- | --- |
| `native` | Native | `native-bbcsdl` | GCC build; selected native-interpreter comparison |
| `binary64` | Native | `binary64` | GCC build; selected WASM-interpreter comparison |
| `pico` | Pico | `binary64` | C emission only |
| `arduino-uno` | Arduino Uno | `binary64` | C emission only |

Add `--include-wasm` (or `includeWasm: true` in the JavaScript API) to census
`wasm32-wasi` and `wasm32-brickwright` as two additional binary64 profiles.
Their target-specific records include interactive graphics constructs that
the native and MCU compiler routes refuse. Both records remain `emit-only`:
this option does not run Clang/WASI, a browser, or the graphics host. Native
build and exact interpreter-comparison counts keep their existing meaning.
The report's `census.profiles` records the selected profile set explicitly.

A normal source or compiler refusal records its diagnostic code, physical line,
column and BASIC line where available. These are classifications, not compiler
successes. The census can finish successfully while much of a broad archive is
outside the documented subset. Its totals must be read with the classifications.
Unexpected JavaScript errors, failed C builds and failed required comparisons
make the audit fail.

## Real builds and comparisons

`--build-native` invokes `gcc -std=c99 -O2 … -lm` for every emitted native and
binary64 source. `--cc` selects an explicit GCC-compatible executable, without
shell interpolation. A previous executable is removed before each build so it
cannot qualify a changed source. Build commands, exit status, diagnostics and
executable hashes are retained. Successful C emission is not a successful build.

Only manifest execution entries are run. Each selected source executes in the
native BBCSDL interpreter for the native profile and the real WASM interpreter
for binary64. The matching compiled executables must have byte-identical
standard output, the same exit code, no unexpected stderr, and no signal
termination. References must complete; a timeout, host error or BASIC error is
a failed required comparison. `expectedText`, when supplied, also checks an
independently anchored result instead of relying only on two implementations
agreeing. Output bytes and their hashes remain in the report.

The default execution deadline is 5 seconds per program and the default build
deadline is 30 seconds per compiler process. Change them with `--timeout-ms` and
`--build-timeout-ms`. `--max-output-bytes` bounds combined child stdout/stderr
and each interpreter's output; the default is 1 MiB. Unix tool subprocesses
share a process group that is terminated on a deadline or output limit.
These limits bound an individual invocation, not the total sweep duration.

Pico and Uno entries remain `emit-only` in this audit even when native builds
and comparisons pass. Actual firmware compilation and MCU execution use the
separate [board verifier](COMPILING-BOARDS.md). This tool makes no claim about
physical boards, graphics renderers, UART input coverage, stack/heap bounds or
every possible BBC BASIC behavior.

## Receipts and failure behavior

The report is written atomically before program processing, after each selected
program, and at completion. An interrupted sweep therefore retains its last
completed program with `status: "running"`; it cannot be mistaken for a full
pass. The final report records totals, failures, finish time and `passed` or
`failed` status. A failed command exits nonzero. If repository or output-path
validation itself fails, the tool refuses to write a potentially unsafe report
destination and returns a `receipt: {status: "not-written", …}` explanation.

The synthetic tests in `tests/external-corpus-audit.test.mjs` create their own
Git repositories. They verify census completeness, format distinctions,
incremental receipts, exact-output comparison, missing prerequisites, genuine
GCC builds, failed compiler processes and bounded execution. They contain no
external archive's names, source or output.

After building the two interpreters, opt into the additional real execution
test with `CRISPBASIC_TEST_EXTERNAL_ORACLES=1 node --test
tests/external-corpus-audit.test.mjs`. This mode requires both artifacts and
compares native and binary64 executables with independently anchored text,
NUL and Latin-1 output. It does not skip a missing interpreter.
