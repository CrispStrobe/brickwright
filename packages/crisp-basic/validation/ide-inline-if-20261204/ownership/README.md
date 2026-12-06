# Continued inline-IF ownership verification

Source checkpoint: `a14ee6880e332ab426ef3a2a0141031d4fd13a35`.
The report binds the generated programs to compiler input SHA-256 hashes.
No tracked files or source revisions were changed for this check.

Four original repeated-PROC programs each ran for one and 25 iterations:

1. An owned-string condition with string RETURN copyback and selected output.
2. An outer false block that must skip a continued condition and its function effects.
3. A caught string truth-conversion error after successful RETURN copyback.
4. A caught selected-body error after copyback, abandoning an intermediate owned concatenation.

Before generating any C, both locked native and WASM interpreters executed
all eight program sources and agreed exactly on their bytes and status.
`reference-anchors.json` preserves those observations separately. Generated
native-bbcsdl and binary64 C then matched every anchored result under both
AddressSanitizer and UndefinedBehaviorSanitizer.

| Case | Native live allocations, 1 → 25 iterations | Binary64 live allocations, 1 → 25 iterations |
| --- | --- | --- |
| Successful string condition / copyback | 2 → 2 | 2 → 2 |
| Outer false skip | 0 → 0 | 0 → 0 |
| Caught string truth-conversion error | 3 → 3 | 3 → 3 |
| Caught selected-body error | 3 → 3 | 3 → 3 |

The independently instrumented malloc/realloc/free counters found no allocation
growth with repetition. Nonzero process-end counts are reported as observed;
this result is stability evidence, not a claim that every process-lifetime
allocation has been freed.

## Sanitizers and local host limit

All sixteen compiled executions used `-fsanitize=address,undefined` and
`-fno-sanitize-recover=all`. No address/undefined sanitizer diagnostic occurred.
The default LeakSanitizer failed on a separate leak-free control program with
its explicit ptrace-host fatal error. Its original C, executable, stdout and
stderr are retained as `lsan-host-probe.*`. Only that unsupported leak-checker
phase was disabled through `ASAN_OPTIONS=detect_leaks=0`, matching the existing
repository allocation harness; the address and undefined checks stayed enabled.
Independent live-allocation counters supplied the repetition check instead.
This does not qualify hosted LeakSanitizer or replace the full integration gate.

## Evidence and replay

`probe.mjs` contains the exact original sources, interpreter-first procedure,
compiler arguments and allocation instrumentation. `results.json` contains
all source strings, reference and generated outputs, build/binary hashes and
the eight stable comparisons. Per-case directories retain generated C, binary,
compiler stderr and execution stdout/stderr. `probe.log` preserves the run.

From the original workspace layout:

```sh
node inline-ownership/probe.mjs
```

The script's relative module imports identify the neighboring `crispbasic`
checkout. This is a local executable ownership result at the stated source
checkpoint, separate from full native/WASM/browser or hosted qualification.
