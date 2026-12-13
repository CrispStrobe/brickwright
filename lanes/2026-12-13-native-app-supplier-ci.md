# Reconcile the current supplier identities required by native-app qualification

- Owner: Codex native application contracts integration task.
- Branch: `feat/native-app-contracts`; isolated checkout `/tmp/brickwright-na-work`.
- Base: `d139d5355`.
- Status: CLAIMED.
- Scope: resolve the three remaining failures in the exact-head BASIC integration job for PR #2759: two stale GPIO inventory assertions and the Electron Wasm catalogue's older compiler identity.
- Supplier boundary: adopt only CrispBASIC `a0bc96da41df4d617cfd82eeaec6bb41b1680a47`, the two-file backport of already-landed upstream fix `e514db7883bc4f2fd9b7974dc55c4a29ea51d011`. Its parent is the current pin `f7c66b1af6bb6cb851e6130f7e7c9dddd642d5d5`; only `pins.json` and `src/board-target-catalog.mjs` differ.
- Consumer paths: official unmodified `packages/crisp-basic/` export and vendor pin, compiler lock identity, the existing Electron Wasm catalogue, and current derived manifest/provenance records whose existing gates require that identity. Preserve other supplier pins and sealed historical receipts.
- Coordination: explicitly take over this bounded GPIO reconciliation from the historical December 9 intake scope, whose #2615 is closed and #2609 merged on December 11. Leave that historical record, all broader supplier work, the new compiled-application SDK and PR #2747's remaining provenance/DOS work untouched. Reuse PR #2747's catalogue repair after independent validation; do not create a private supplier patch.
- Qualification: verify the complete upstream export, the actual installed board GPIO inventory, every compiler input digest across the two-file backport, the official Electron catalogue check, all 38 shipped program journeys, and fresh byte-for-byte relinking with the exact Emscripten 3.1.64 toolchain. Retain the current browser/runtime gates.
