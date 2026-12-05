# Cowgol EM22 offline compiler re-pin

- Owner: Claude Code (Cowgol/ACK EM lane).
- Base: 3b8d9b4d352b
- Status: ACTIVE
- Scope: the EM22 stages of the bundled offline Cowgol compiler
  (`overlay/scratch-gui/src/lib/cowgol-wasm/dist/em22`, its manifest entries and
  `pins.js`), `scripts/stage-cowgol-em-wasm.py`, and the EM tests in
  `test/cowgol-wasm.test.mjs`. EM44 and every other payload stay unchanged.
- Change: rebuild the EM22 stages from Cowgol `8879575e` (#75), which keeps
  16-bit `MIN / 1` and `MIN % 1` away from the 8086 divide error. The staging
  script gains per-model Cowgol revisions and an order-preserving `--replace`.
- Qualification: the bundle verifier, the Cowgol WASM tests, and a new PC/XT
  and DOS regression program, shown to fail with both the old Cowgol stages and
  the pre-#152 ACK package.
