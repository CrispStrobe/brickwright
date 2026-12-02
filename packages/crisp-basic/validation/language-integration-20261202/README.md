# Language integration and structure-array context qualification

Implementation: `8f4f0dd2714d889068d2ee456dceac66e230f876`, tree
`d8a8219d788fe3e4cfe350b0d10aaad245b55362`. Language documentation:
`0104905aaf1e98600998f12eaa76a2e6897cf59b`.

## Integrated work and correction

The branch preserves the current heads of #42 (structure-array parameters),
#44 (INPUT prompts), and #46 (continued DIM) as merge ancestors. All three
source merges were clean and the INPUT suite registrations were preserved.

Review found that `a{()}` could reach scalar destination generators through
INPUT, READ, FOR, assignments, SWAP and slice writes. These programs threw an
internal JavaScript TypeError instead of a source-mapped CompileError. The
parser now admits whole structure-array destinations only in parameter and
LOCAL declarations. Call arguments and DIM queries retain their dedicated
support; general whole structure-array expressions remain refused.

Eleven invalid uses are checked on all 34 compiler targets (374 assertions),
including exact filename, physical line, BASIC line, column and error code.
A new shared differential fixture combines a continued structure-array DIM,
a whole structure-array parameter, and multi-segment INPUT into member
lvalues. Native and WASM references independently agree with the fixed output
anchor, including reuse of both fields from one input line.

## Results

| Check | Passed | Failed | Skipped |
| --- | ---: | ---: | ---: |
| Context/core, allocation sanitizers, WASM INPUT | 20 | 0 | 0 |
| Native INPUT, native/WASM structures and continuations | 202 | 0 | 0 |

Commands and source fingerprints are in `qualification.json`; raw output is
retained in `focused.log` and `adjacent.log`. Tests ran before API publication;
the exercised source bytes were compared with the published implementation
commit. Documentation was added afterwards without changing those sources.

The earlier integration baseline (before the parser correction) also passed
369 source tests and static census of 97 programs / 340 emissions with zero
unexpected failures. Those are not labelled as final-source qualification.
Its initial full compiler attempt had 370 passes, 36 toolchain skips and one
missing-native-reference failure; the complete composed candidate is qualified
separately after reference recovery and integration with #41/#48.

## Interpreter references and limits

`native-reference.json` preserves the recovered core-only Linux x64 reference
receipt and its original provenance. Every listed owning source also matches
this language candidate. Standard libraries are incomplete, so only
self-contained sources were exercised. `wasm-reference.json` identifies the
successful #48 Windows WASM artifact; its module/WASM digests were verified,
and every local source input matches after the recorded Windows CRLF
normalization. Both references are reused, not fresh local builds.

The tests execute locally generated native/binary64 C. They do not claim new
generated-WASM execution, cross-host or physical-hardware coverage. ASan/UBSan
uses `detect_leaks=0`; independent allocation counters check the existing
ownership probes. The complete current-head hosted gate and final integration
review remain required before merging into main.

Verify retained evidence with `sha256sum -c SHA256SUMS` from this directory.
