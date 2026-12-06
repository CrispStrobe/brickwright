# Independent block-IF fixture checkpoint

These original fixtures were authored and probed independently of the compiler
implementation. The pinned native and WASM references completed all 42 programs
with identical fixed output bytes: 38 admitted programs and four intentionally
refused physical-record boundaries (84 reference executions).

Before the executor outage, the native generated-C/reference suite passed all
42 checks using undefined-behavior instrumentation. The combined native/WASM
invocation recorded 48 passed checks (all 42 native checks and six WASM-reference
checks), then a WASM test-file process failure without an assertion diagnostic.
A separate WASM-reference attempt also exited unsuccessfully. These incomplete
runs are not a passing WASM-reference suite or a complete compiler qualification.
The executor became unavailable before the second TAP log could be inspected.

This API checkpoint reconstructs the three test files from the authoring input
and the already observed reference outputs. Their contents must be compared
against recovered originals and re-executed on the composed candidate. Three
fixture metadata fields additionally select future actual compiled-WASM runs:
block-if-nested, block-if-return-array, and block-if-error-line. The error-line
fixture requires the existing error-trapping execution mode.

Raw references and initial test logs were written locally before the outage:
reference-probes.json, reference-extra-probes.json,
block-if-reference-suite-initial.log, and block-if-wasm-reference-suite.log.
Do not infer that these local files are included by this checkpoint or that
the failed attempts passed. Recover and preserve them if the executor returns.

The independent implementation review also found that the final continuation
record could become an incorrect GOTO entry. That source fix and its new
regressions require separate qualification; this checkpoint alone does not
resolve or qualify that defect.

## Additional core checkpoint

A second API commit adds a standalone core suite for fixed-output C99/C89
execution, catalog admission/refusal, exact malformed-source locations and
GOTO/GOSUB entry into continued headers. This file was authored after the
executor outage and has not been executed at this checkpoint.

The malformed-source locations were separately observed before the outage;
the catalog loops and core runtime assertions remain unexecuted. The jump
guards test the separately proposed source contract: static middle-record
targets refuse compilation; dynamic targets terminate with an explicit
unsupported-jump diagnostic and cannot be caught as a fabricated BBC error.
Neither those guards nor their new tests are claimed to pass yet.

The core selects binary64 on Windows, uses CRISP_BASIC_C99_CC, creates an
.exe there, and omits unavailable Unix sanitizer flags. Unix core execution
retains undefined-behavior checks. This is portable test design, not an
observed Windows execution result.
