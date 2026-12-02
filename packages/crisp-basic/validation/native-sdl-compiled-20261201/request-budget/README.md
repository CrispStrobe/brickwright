# Native graphics request-history bound — 2026-12-02

Implementation: `46771532ea5fd2d43520065c2717de0e9e3a78d2`.
Tree: `4e9dbbe7892ce746755cc7412cf857c3e0b58dfa`.

The native pipe runner retained each completed request's argument snapshot.
Bounding the number of requests and the outstanding queue did not adequately
bound this history: 100,000 legal 65,536-byte WIDTH payloads could retain more
than 6 GiB. `maxGraphicsBytes` now defaults to 16 MiB and accepts 1 byte through
64 MiB. Every admitted packet charges its 28-byte header and full argument
payload before provider invocation. The existing independent request-count,
output, deadline and queue limits remain enforced. The byte limit measures
wire request sizes, not exact JavaScript heap use.

Two independent packet-producer regressions failed before the repair with
“Missing expected rejection” and pass afterward. They cover repeated WIDTH
payloads, the exact accepted byte boundary, rejection before the second
renderer effect, preserved immutable evidence, and header charging for
zero-argument queries. Invalid byte-limit options fail before process spawn.

The same qualification run also executes actual generated C graphics through
all 16 operations, ASan/UBSan, process-group cancellation/deadlines, all ten
real SDL provider cases, and the wrapper's two fresh renderer executions.

```sh
CRISPBASIC_REQUIRE_NATIVE_SDL=1 node --test --test-reporter=spec \
  tests/compiler-native-graphics-host.test.mjs \
  tests/compiler-native-graphics-options.test.mjs \
  tests/native-sdl-graphics.test.mjs tests/compiled-native-sdl.test.mjs
```

Result: **57 passed, 1 explicit Windows-only skip, 0 failures**.
The 12 real SDL/provider-wrapper tests all executed successfully. Counts
overlap the implementation's focused suite and must not be added to earlier
qualification totals.

The real renderer reused the Linux x64 runtime from
[run 46761085238](https://github.com/CrispStrobe/crispbasic/actions/runs/46761085238),
artifact `15553085511`. Archive SHA-256:
`8d102db166925aa4514e7fc0c726e0e4f0bacfb35ab1219716ee0783b2528f41`.
It was extracted without changing runtime bytes; the normal bundler checks
the pinned upstream, every runtime hash and the executable format. This is
not a fresh runtime build. Software rendering/dummy audio and the offscreen
Linux SDL video driver were used. The receipts preserve runtime and source
hashes for both direct full-SDL BASIC and independently generated C programs.

`summary.json` retains the implementation identity and scope;
`qualification.log`, `native-sdl-results.json`, and `wrapper-results.json`
retain executed results. `SHA256SUMS` verifies these local records. The repaired
current head still requires its complete hosted qualification; historical
Linux/macOS jobs at `666f45a0` do not qualify this later commit. This run does
not claim local ARM64/macOS execution, Windows native pipes, physical input or
audio, LeakSanitizer, or completed injected-key GET behavior.
