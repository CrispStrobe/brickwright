# INPUT prompt-state qualification

Implementation: [`462fb38708f3f777c5ce62cf576114878ba35e0c`](https://github.com/CrispStrobe/crispbasic/commit/462fb38708f3f777c5ce62cf576114878ba35e0c)
in PR #44; tree `3064f7da6d2ef371f1dadc560ca95d8083dd554c`.

The accepted statement `INPUT "X"A;B` incorrectly added a `? ` prompt before
reading `B`. With input `1\n2\n`, BBCSDL produces
`X\r\n\r\n1,2\r\n` after the following `PRINT ;A;",";B`, while the previous
compiler produced `X\r\n? \r\n1,2\r\n`. `INPUT 'A;B` had the same defect.
A bounded pre-fix matrix of 120 accepted executions found those two
mismatches, both caused by resetting question mode after a variable semicolon.

The parser now preserves the existing question mode at that separator.
Shared fixtures retain the original nine cases and add both regressions and
an enabled-question control case. Native and WASM interpreter comparisons are
registered in the respective differential suites. The compiler core retains
the source-mapped `SPC`/`TAB` refusal check without requiring an interpreter.

## Executed result

**25 tests passed, zero failures or skips**: one core contract, twelve native
BBCSDL comparisons and twelve WASM BBCSDL comparisons. Generated native and
binary64 executables are compared byte for byte with their interpreter
references and fixed expected output. The reference executables are reused
locked artifacts, with hashes in `qualification.json`.

```sh
node --test tests/compiler-input-prompts-core.test.mjs \
  tests/compiler-input-prompts.test.mjs \
  tests/compiler-input-prompts-wasm.test.mjs
```

`focused.log` preserves the complete result and `qualification.json` binds it
to the implementation and test inputs. This is not a fresh generated-WASM
artifact qualification. PR #44 has `ci:compiler` selected and remains held
pending the complete current-head hosted gate. Its package test-list changes
must be retained alongside #41/#42/#48 when those independent branches are
eventually composed.
