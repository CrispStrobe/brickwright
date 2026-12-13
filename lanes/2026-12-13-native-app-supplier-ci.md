# Reconcile the current supplier identities required by native-app qualification

- Owner: Codex native application contracts integration task.
- Branch: `feat/native-app-contracts`; isolated checkout.
- Base: `d139d5355`.
- Status: DONE; included in PR #2759 for final hosted qualification.
- Scope: resolve the three remaining failures in the exact-head BASIC integration job for PR #2759: two stale GPIO inventory assertions and the Electron Wasm catalogue's older compiler identity.
- Supplier boundary: adopt only CrispBASIC `a0bc96da41df4d617cfd82eeaec6bb41b1680a47`, the two-file backport of already-landed upstream fix `e514db7883bc4f2fd9b7974dc55c4a29ea51d011`. Its parent is the current pin `f7c66b1af6bb6cb851e6130f7e7c9dddd642d5d5`; only `pins.json` and `src/board-target-catalog.mjs` differ.
- Consumer paths: official unmodified `packages/crisp-basic/` export and vendor pin, compiler lock identity, the existing Electron Wasm catalogue, and current derived manifest/provenance records whose existing gates require that identity. Preserve other supplier pins and sealed historical receipts.
- Coordination: explicitly take over this bounded GPIO reconciliation from the historical December 9 intake scope, whose #2615 is closed and #2609 merged on December 11. Leave that historical record, all broader supplier work, the new compiled-application SDK and PR #2747's remaining provenance/DOS work untouched. Reuse PR #2747's catalogue repair after independent validation; do not create a private supplier patch.
- Qualification: verify the complete upstream export, the actual installed board GPIO inventory, every compiler input digest across the two-file backport, the official Electron catalogue check, all 38 shipped program journeys, and fresh byte-for-byte relinking with the exact Emscripten 3.1.64 toolchain. Retain the current browser/runtime gates.

Official sync and its check verify all 2,509 upstream files and modes. All 26
locked compiler inputs are unchanged. The producer's board revision 95d102ff
and the consumer revisions 40cf6beb and 08957c5d share portable-gpio.js blob
da57fb0536f9687fb70bac80c16f7aab35e576bc; all eight vendor, GPIO and Circuit
manifest/mirror checks pass without skips. The existing source and payload
inventory remains intact.

After the independent Controller lane advanced the consumer to 08957c5d, the
same eight checks passed again against a clean installed checkout of that exact
revision. Its two changed files are the 8051 adapter and its test; the GPIO blob
is unchanged, and both ACK Circuit manifests preserve the new consumer pin.

The official Electron packager was run with --check --rebuild against the final
a0bc96da compiler lock and tracked catalogue, using Emscripten 3.1.64 commit
a1fe3902bf73a3802eae0357d273d0e37ea79898. All 38 freshly linked Wasm programs
match the shipped bytes, and all 39 catalogue/execution tests pass without skips.
The final compiler-lock SHA-256 is
33eef8db0b11c127ae1620839613ae605f22e718ca8c60c8042cca8fa60f6397;
the Electron catalogue SHA-256 is
cad2acb76a62a005fbbee7f578d4a5d5ae3669d8ae5adfde96f48254dbb97f6b.
PicoBB and CPC browser qualification passed on the preceding harness-repair head.
