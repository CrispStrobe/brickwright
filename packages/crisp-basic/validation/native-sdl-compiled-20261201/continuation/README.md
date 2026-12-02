# Native graphics process cleanup and ARM qualification continuation

This record qualifies implementation
[`c1a6039647df50a49165a73ea750ad8acba26875`](https://github.com/CrispStrobe/crispbasic/commit/c1a6039647df50a49165a73ea750ad8acba26875),
tree `1ae4be6c8a57cd64b10b910578766cd671cbbb7a`, in PR #48.
It incorporates native process-group cleanup at `3241310f` and the file-I/O
qualification repair from PR #41 at `d2c2e233`. Main remains `ae996ea`.

## Reproduced defect and correction

The native graphics runner killed its immediate child on timeout or
cancellation. A helper inheriting stdout, stderr or a graphics pipe could
keep the child's `close` event pending after the deadline, including after
the original process exited. A 100 ms timeout took about 1,973 ms to settle
with an 1,800 ms helper; a helper without a deadline could block indefinitely.

The runner now owns a POSIX process group and terminates that group on
failure, even when its leader has exited. Three executed regressions cover
a live leader, an exited leader, and cancellation while the graphics provider
ignores its signal. Helpers that would otherwise hold the pipes for five
seconds are terminated at the deadline or on cancellation. Existing successful
execution, protocol validation, output ordering and Windows refusal remain
covered by the compiler suite.

The same integration preserves the repaired #41 test layout: ordinary guest
file-I/O differential execution remains in `test:compiler:parity`, and the
shared byte-stream fixture runs under ASan/UBSan in `test:compiler` on native
hosts. The Windows-specific contract list stays independent of sanitizer
availability. The separate [ARM64 diagnosis and exact execution record](https://github.com/CrispStrobe/crispbasic/tree/897f3d28b3259edca33eecfcd2d0b39a5ecb9a1f/validation/arm64-file-io-sanitizers-20261201)
contains the independent two-line sanitizer failure and all 47 repaired
AArch64 file-I/O comparisons.

## Executed qualification

| Suite | Passed | Explicit skips | Failed |
| --- | ---: | ---: | ---: |
| Source/API | 381 | 0 | 0 |
| Compiler | 431 | 35 | 0 |
| Real native SDL provider and wrapper | 12 | 0 | 0 |
| Workflow contracts | 29 | 0 | 0 |

Counts overlap and are not a unique-test total. The compiler skips comprise
34 unavailable optional toolchains and one Windows-only transport refusal.
The real SDL tests executed on Linux x64 with software rendering and dummy
audio, including the complete text/readback fixtures, two fresh renderer
boots, cancellation of blocked input, corrupt-pack rejection and process
cleanup. `results.json` and `wrapper.json` retain their actual source/runtime
fingerprints; `summary.json` records this continuation's source hashes.

Reproduce on Linux with the locked full SDL runtime pack:

```sh
npm test
npm run test:compiler
CRISPBASIC_REQUIRE_NATIVE_SDL=1 \
  CRISP_BASIC_SDL_RUNTIME_PACK=/path/to/verified/linux-x64/runtime \
  node --test tests/native-sdl-graphics.test.mjs tests/compiled-native-sdl.test.mjs
node --test .github/tests/*.test.mjs
```

## Remaining gate

The implementation remains held until every selected hosted job succeeds
against the current head and integration base. This local continuation does
not replace Linux ARM64/macOS execution or relabel historical #32/#48 results.
The compiler implementation is unchanged by this transport/test-layout delta;
earlier full native/WASM differential and corpus results retain their original
revision identities. No new generated-WASM, physical-device, Windows pipe
runner, release or downstream supplier-pin qualification is claimed here.
