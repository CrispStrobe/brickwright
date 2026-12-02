# Native file-stream continuation qualification

This record qualifies implementation
[`3eab7821fcc345a20996306398bbb89e6cb60881`](https://github.com/CrispStrobe/crispbasic/commit/3eab7821fcc345a20996306398bbb89e6cb60881),
tree `5b73cebbe9a6c7453ebe877b7ddc4191c974ceb3`, after reconciling PR #41
with main `ae996ea436a5882d36578718f61e5b86c68e9c1c`.

## Changes and observed defects

- `BPUT#` and `CLOSE#` consume one primary channel expression. Before the
  repair, `BPUT#f%+1,65` could write a byte where BBCSDL reports `Missing ,`,
  and `CLOSE#f%+1` could complete where BBCSDL reports `Syntax error`.
  Parenthesized channel arithmetic remains supported; source-position
  refusals and successful file-byte comparisons cover the distinction.
- Real `BPUT#` values outside signed 64-bit range now report an explicit,
  untrappable subset boundary. The earlier compiled code substituted a
  catchable range error for native x64 behavior that writes zero; other native
  architectures' unchecked conversion is not advertised as qualified.
  Ordinary fractions and signed64 integer edges remain byte-exact.
- `compile --allow-file-io` exposes the existing native byte-stream opt-in
  for executable builds and `--emit-c`. Actual executables in both documented
  numeric profiles write the expected binary bytes and read them back.
  Default refusal, compile-only option handling, source diagnostics and
  unsupported-target rejection remain covered.

`PRINT#`/`INPUT#` records remain refused. Standard compiled WASI and
Brickwright hosts have no filesystem ABI. No file sandbox is claimed.

## Executed local checks

| Suite | Passed | Explicit skips | Failures |
| --- | ---: | ---: | ---: |
| Source/package | 370 | 0 | 0 |
| Compiler | 385 | 34 | 0 |
| Native compiler differential | 813 | 0 | 0 |
| WASM compiler differential | 719 | 0 | 0 |
| Workflow contracts at the file-I/O branch | 26 | 0 | 0 |
| Focused file contracts, included in the suites above | 58 | 0 | 0 |

The public corpus audit passed 97 programs, 340 emissions, 48 reviewed
refusals, 156 interpreter executions, 170 compiled executions and 154 exact
comparisons, with zero unexpected failures. Its 38 unavailable native pin
references remain explicit. Suite counts overlap and must not be added.

The native interpreter was built from the locked sources with the normal
build script. Its SHA-256 is
`2cd1a2a36b80c63bb049cebbdfae34d1092e912f8bfab8c6d3cf5625de0b5d1e`.
The independent review's temporary oracle was byte-identical to that canonical
build. The native receipt records the compiler and assembler versions.

The portable WASM reference was restored from artifact `15532201372` of
[Windows qualification run 46718354272](https://github.com/CrispStrobe/crispbasic/actions/runs/46718354272).
The downloaded archive, module and WASM binary hashes were verified. All ten
local source-input fingerprints match the recorded Windows inputs after
accounting for CRLF checkout line endings; this normalization is recorded
per file, not reported as byte identity. No runtime source, interpreter
lockfile or toolchain lockfile was changed for this continuation.

## Reproduction and retained evidence

Run the following on the implementation revision with the pinned native and
WASM references available:

```sh
npm test
npm run test:compiler
npm run test:compiler:parity
npm run test:compiler:wasm-parity
node --test .github/tests/*.test.mjs
npm run audit:corpus
```

`qualification.json` records exact source/reference identities and results.
`local-qualification.tar.gz` retains complete logs, native/WASM build receipts,
the full repository corpus report and an internal `SHA256SUMS`. The adjacent
`SHA256SUMS` verifies both published files.

Hosted tests must qualify the final PR head, including native Windows/macOS
and ARM. These local Linux results do not replace them. The separate
auto-merge repair has its own tests and is not included in this branch's
26 workflow checks. No external-corpus pin, downstream consumer, release
or physical board was updated by this continuation.
