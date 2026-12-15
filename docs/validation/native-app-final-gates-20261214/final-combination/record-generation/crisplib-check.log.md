# CrispLib consumer-binding refusal — 2026-12-14

This original `node scripts/package-crisplib-circuit.mjs --check` invocation exited 1. The unchanged checker identifies `sources.crispbasic.revision` as the current CrispBASIC consumer binding and compares it directly with `vendor-pins.crispbasic`. The recorded manifest still named `f7c66b1af6bb6cb851e6130f7e7c9dddd642d5d5`, while the selected consumer was `a0bc96da41df4d617cfd82eeaec6bb41b1680a47`. This failure was not converted into a pass.

The subsequent correction changed only that consumer field. The manifest SHA-256 moved from `060175a1b56ccab389ac8311c4f46cdddc4cf57a282d3097641a6d964687d7c0` to `c464806ed87950d2584b0587bee18423f65487cebfa0b7c8a4963f4bc998e8b9`. All 24 asset inventory entries, asset hashes, other producer records, simulation ABI and toolchain fields remained unchanged. The actual CrispLib producer remains `6c8db4d2e19f0821e32c99d914b7a93f3f9ef577`. The complete CrispBASIC delta from the old consumer to the selected descendant changes only `pins.json` and `src/board-target-catalog.mjs`; both revisions retain compiler tree `8ad63629379f23900eb5122bfa75ccf1c81ddb76` and WASM tree `7502c0b73a854d93083ce7beca79b6dcdb9e64a3`.

The unchanged `node scripts/package-crisplib-circuit.mjs --record` and `--check` commands then both exited 0, reporting respectively `CrispLib Circuit recorded 24 assets` and `CrispLib Circuit verified 24 assets`. Their captured log SHA-256 values are `4b18674900c40e82297ab1edb713e37b17ca2747a121343c16251d23581dbd71` and `ca6a5c0b03e97ac8a98fd3b7ceeda5b4010c68901faa24c8a1622a5f374ef7fa`. Those targeted results establish the consumer-field correction; the full later contract run remains a separately recorded observation.

## Capture and publication identities

- Original captured file: `crisplib-check.log`.
- Original payload: 568 bytes; SHA-256 `6df58f1fc52d7c3bc7fdcf1656404d29b1e5ca2783981440c7bfe9a714f52f46`.
- Former path-normalized attachment: `docs/validation/native-app-final-gates-20261214/final-combination/record-generation/crisplib-check.log`; 526 bytes; SHA-256 `8f91b91280f1962057a6ec18fe36bea8411121ad80305c28853fd478da9ad43e`.

The fenced payload below is the original observation byte for byte, including its original paths, identities, status and trailing newline. The earlier published attachment replaced machine paths only; its separate hash is retained for traceability. The wrapper has its own `publishedSha256` in `docs/receipts/2026-12-14-native-final-record-generation.json`; that value does not replace the original measurement hash.

This dated narrative uses the existing `docs/**.md` prose role. No supplier guard, admission or frozen file was changed. The raw output is quoted historical evidence, not a current executable or generated supplier input.

## Unchanged original payload

````text
node:internal/modules/run_main:107
    triggerUncaughtException(
    ^

AssertionError [ERR_ASSERTION]: CrispBASIC consumer pin
+ actual - expected

+ 'f7c66b1af6bb6cb851e6130f7e7c9dddd642d5d5'
- 'a0bc96da41df4d617cfd82eeaec6bb41b1680a47'

    at file:///home/agent/brickwright-work-17864bbddc93/scripts/package-crisplib-circuit.mjs:135:12 {
  generatedMessage: false,
  code: 'ERR_ASSERTION',
  actual: 'f7c66b1af6bb6cb851e6130f7e7c9dddd642d5d5',
  expected: 'a0bc96da41df4d617cfd82eeaec6bb41b1680a47',
  operator: 'strictEqual',
  diff: 'simple'
}

Node.js v24.24.0
````
