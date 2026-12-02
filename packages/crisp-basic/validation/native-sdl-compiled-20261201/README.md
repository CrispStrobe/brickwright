# Compiled native SDL integration qualification

This record qualifies the implementation published in
[`76179a04966dc101d776dbd8846386d208bc2017`](https://github.com/CrispStrobe/crispbasic/commit/76179a04966dc101d776dbd8846386d208bc2017)
on [PR #48](https://github.com/CrispStrobe/crispbasic/pull/48).
Its tree is `b47f785149c7c2d708ec2ce5a660484fb335f2c4`, identical to locally
tested commit `2a31b1ce85515e765ae2a4e35774585c894471b2`. The evidence-only
commit containing this record does not change the qualified implementation.

## Integration and behavior

The branch preserves `main` at `ae996ea436a5882d36578718f61e5b86c68e9c1c`
and the existing heads of PRs #41 (native-only file I/O), #32 (graphics host
revision 2), #43 (native transport), #47 (CLI flags), and #40 (plan refresh)
as ancestors. Conflicts preserve strict boolean/native-only file-I/O
admission, independent opt-in flags, and the separate native file-I/O oracle
suite. PRs #42, #44, and #46 remain separate compiler feature workstreams.

The native graphics transport now associates each request with a cumulative
stdout byte count. The host waits until those bytes and asynchronous output
delivery have completed before querying the renderer. The version-2 pipe
envelope rejects stale versions, malformed counts/results, overlapping or
truncated requests, and impossible output watermarks. Provider failures,
cancellation and timeouts abort pending work and reap the compiled child.

A separate provider validates a locked full BBCSDL runtime pack, snapshots
it privately, and starts one native renderer with a fixed BASIC dispatcher.
It preserves partial VDU and UTF-8 output, implements graphics operations
1–16, bounds queued work, and cleans up the renderer process group and
mailbox. The compiled application remains independent generated C.
`runCompiledNativeSDL()` and `scripts/run-compiled-sdl-native.mjs` own both
lifetimes. Graphics remains an explicit native C99 opt-in.

## Executed local checks

All commands exited successfully on Linux x64, with Node `v24.22.3` and GCC
`14.2.0`. Counts overlap across suites and must not be added as unique tests.

| Suite | Passed | Failed | Explicit skips |
| --- | ---: | ---: | ---: |
| Source/API suite (`npm test`) | 381 | 0 | 0 |
| Compiler suite (`npm run test:compiler`) | 427 | 0 | 35 |
| Native compiler differential parity | 813 | 0 | 0 |
| WASM-reference compiler differential parity | 719 | 0 | 0 |
| Full native SDL provider and compiled wrapper | 12 | 0 | 0 |
| Release/workflow policy tests | 29 | 0 | 0 |
| Focused graphics CLI/options tests | 26 | 0 | 0 |

The compiler skips are 34 unavailable optional toolchain tests and one
Windows-only pipe refusal test. They are not passes. Native parity and
WASM-reference parity compare independently generated C execution with the
corresponding pinned interpreter; they do not imply that a compiled WASM
artifact or every target architecture executed locally.

The repository corpus audit prepared all 97 programs, emitted 340 outputs,
recorded 48 expected refusals, executed 156 interpreter runs and 170
compiled runs, and made 154 exact comparisons with **zero unexpected
failures**. Its 38 unavailable native-pin reference cases remain explicit.

### Actual SDL coverage

The ten provider tests include 44 fixed text/cursor/binary-WIDTH queries
across five fixture groups, matching independent direct BASIC output.
Additional compiled graphics execution matches direct BASIC byte for byte.
Coverage includes explicit-palette POINT/TINT anchors, successful completion
of operations 1–3 and 5–16, WIDTH at its 65,536-byte limit, Latin-1 and UTF-8 screen bytes,
partial output chunks, pending bottom-right cursor wrap, timing, dummy-audio
SOUND/ENVELOPE calls, malformed packs, failed startup, resource limits and
process-group cleanup. The wrapper execution test launches two fresh renderers
and retains identical successful output digests.

The real blocking GET path is exercised through dispatch, cancellation and
timeout. Successful completion with injected keyboard input is **not**
qualified. Software rendering and dummy audio do not qualify physical
devices. Native transport operation fixtures also ran generated C under
ASan/UBSan with `detect_leaks=0`; LeakSanitizer cannot operate under this
executor's ptrace setup, so no LSan pass or general zero-leak claim is made.

## Reproduction

With the pinned native and WASM references at their normal `.build` paths:

```sh
export CRISP_BASIC_TEST_NATIVE_EXECUTABLE="$PWD/.build/crispbasic-native"
npm test
npm run test:compiler
npm run test:compiler:parity
npm run test:compiler:wasm-parity
npm run audit:corpus
node --test .github/tests/*.test.mjs
```

For native SDL, build a matching pack with `npm run build:sdl:native` or
point `CRISP_BASIC_SDL_RUNTIME_PACK` to a verified pack. The local execution
used the following display settings:

```sh
export CRISPBASIC_REQUIRE_NATIVE_SDL=1
export SDL_VIDEODRIVER=offscreen
export SDL_RENDER_DRIVER=software
export SDL_AUDIODRIVER=dummy
npm run test:compiler:sdl-native
```

Linux hosted CI uses Xvfb instead of the offscreen driver. The required SDL
jobs run this suite on Linux x64/ARM64 and macOS x64/ARM64 and retain its
machine-readable qualification results.

## Runtime provenance and retained files

The native and WASM reference interpreters were reused from existing builds
at locked BBCSDL commit `6c302988ee2a08c5f9a65fa3eb8e76bcacc6079f`; no fresh
interpreter build is claimed. Actual native/module/WASM hashes match their
receipts. All ten recorded WASM local input fingerprints match after the
explicit Windows LF-to-CRLF conversion recorded in `runtime-provenance.json`.

The full native SDL pack was downloaded from artifact `15534820013` of
[run 46718354853](https://github.com/CrispStrobe/crispbasic/actions/runs/46718354853).
The 2,475,345-byte ZIP has SHA-256
`9fa771f45e1ff4b73297fd3c5ba109a8af1d111e10fa577f446075ed6f71a5bb`.
Its locked upstream identity, launcher and all declared runtime files were
verified. The pack itself is not duplicated in this evidence directory.

- `summary.json`: exact implementation revisions, test counts and limits.
- `source-inputs.json`: hashes of changed executable source/test/workflow inputs.
- `runtime-provenance.json`: reference hashes, runtime receipt and normalization.
- `native-sdl-results.json`: actual renderer assertions and source identities.
- `wrapper-results.json`: two independently started renderer executions.
- `corpus-summary.json`: aggregate counts and the complete report fingerprint.
- `qualification-logs.tar.gz`: complete test logs and corpus report output.
- `SHA256SUMS`: checksums of every retained evidence file.

## Hosted qualification still required

This local record is not a hosted CI pass. The `ci:compiler` selection
requires 26 executed jobs on the current head: three source/history/catalog,
twelve compiler/native/WASM/portable, two ARM, eight SDL, and one Windows
WASM. Unselected direct/compact jobs may be skipped; selected jobs may not.
PR #48 retains `hold` while current-head CI and merge policy are reviewed.
The existing auto-merge repair remains in PR #45, stacked on #41.

Windows native graphics pipe execution is explicitly refused. Linux ARM64
and macOS execution remain hosted requirements, not local claims. The native
SDL readiness timeout starts after runtime hashing, packaging and signing;
those preparation phases are not covered by that deadline. No standalone
compiled graphics bundle or wider graphics target support is claimed.
