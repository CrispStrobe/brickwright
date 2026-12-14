# Controller lifecycle and trainer handoff — 14 December 2026

The complete six-file affected group passed **185/185 tests**, with **zero
failures, skips, cancellations or TODOs**. It ran serially and exited 0.
All **1,686 recorded input files** remained unchanged during the run.

## Observed source and scope

The run exercised the working-tree combination including main
`011d926798859e7f1363932ae05c0afdcb912e1c` and its Controller lifecycle implementation
`c541c9aaf28e50143ffc488ba18405d6fba84dbc`, together with the native application integration
and the single trainer-fixture `syncCodeRunRoute()` setup call. The recorded
local HEAD was `b0bd3d49c2ea75d32b90c026b2c4d18b76d6fbde`; that observation is not a claim that
the entire tested working tree had already been committed or published there.
The exact tested files are identified by their hashes in [inputs.json](inputs.json).

The selected suppliers were Board
`af38f0f266724f9b13e557e9f12afa7bafdeb387` and Circuit UI
`ac8a1d98774287d2abf284420059e7f02f4a38cf`. The complete input seal covers tracked GUI
source, the micro:bit simulator assets, test helpers, the six test files,
changed tracked mirrors and package/pin metadata. Installed supplier payloads
retain their separate package-authority qualification.

The complete files were:

- `test/controller-route-lifecycle.test.mjs`
- `test/controller-machine-screen-faces.test.mjs`
- `test/controller-screen-faces.test.mjs`
- `test/machine-terminal-ui.test.mjs`
- `test/microbit-controller-board.test.mjs`
- `test/code-example-selection-handoff.test.mjs`

The tests exercise the production Controller effect and component logic,
including retired VM/runtime callbacks, same-session remount release, foreign
VM and same-device profile events, simulator serial ownership, retired terminal
input/reset handlers, and late trainer source delivery and cancellation.
The one-line handoff fixture setup change leaves all prior assertions and
production ownership guards intact.

## Execution and limits

The observation began at `2026-12-14T10:24:09.694730+00:00` and completed at
`2026-12-14T10:24:47.310864+00:00`. [qualification.json](qualification.json) preserves the
exact command, its process-local dependency resolver and output hashes. The
resolver asserts the selected GUI dependency versions against the actual lock;
no dependency payload, application source or module contents were substituted.
The run used existing Babel/jsdom dependencies through the recorded `NODE_PATH`.

This is local headless integration evidence. It does not claim a browser or
physical-board replay, a new native executable build, the complete source
suite, or success of the final candidate's required hosted gates.

## Original byte identities

These four files are exact copies of their original captured bytes. Machine
paths, observed identities and results have not been normalized or restamped.
No wrapper or new historical-supplier admission is needed: the non-Markdown
payloads contain only current identities from the four audited supplier
histories. This does not change any guard, receipt role or frozen file.

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| `inputs.json` | 301,483 | `1d64e5be2ac399466e4e5fcf94e386b75aa5e2760007eded0853f8bd1f1c2f9c` |
| `controller-handoff.tap` | 43,298 | `1c2bb43a02add1a69d5df51e74a3100f0c5f7fe1f0dad57c0ff2bc8e977cce22` |
| `controller-handoff.census.json` | 1,212 | `483211e81986498d37e2b44d4895e8090be2d2e8c929d06862f9d726d0fb7693` |
| `qualification.json` | 2,776 | `e4117653fc41afa8590da17aa24c07137f3f66205d7966370f49bbfeab36b206` |
