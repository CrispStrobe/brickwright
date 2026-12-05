# Cowgol EM22 CP/M route in Code

- Owner: Claude Code (Cowgol/ACK EM lane).
- Base: 1acc417f20e2
- Status: ACTIVE
- Scope: a third EM22 boot profile, `em22-cpm`, in
  `overlay/scratch-gui/src/lib/bw-lang/cowgol-compile.js` (with the CP/M link
  route in `linkCowgolEm`), its compiler-matrix requirement text, the
  regenerated `docs/generated/LANGUAGE-DEVICE-MATRIX.md`, the EM22 gallery test
  in `test/cowgol-wasm.test.mjs` and a note in
  `docs/ACK-EXECUTION-QUALIFICATION.md`. The native Z80 and 8080 Cowgol routes
  stay as they are; this adds an alternative route, it does not replace one.
- Qualification: every EM22 gallery program compiled offline, linked by ACK
  for CP/M and run on the CP/M machine with its expected output.
