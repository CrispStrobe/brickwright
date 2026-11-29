# CrispBASIC named board targets and prior-work reconciliation

- Owner: ChatGPT, implementing the user's CrispBASIC platform-target request.
- Branch: `feature/crispbasic-board-targets-20261128`.
- Base main: `ccc5c6405bd2065ab85d42fe660fb0bee391422f`.
- Integration source: `integ/followup-lanes-20261128` at `75ef242745ee83ce208835909c88a1b309f9200a`, preserving the recovered CrispBASIC, Code runtime and relevant supplier history.
- Status: DONE (implementation complete; current qualification and landing are tracked in PR #1866).
- Scope: named CrispBASIC board-target discovery and portable execution for 8051/STC, STM32F030, Pico/RP2040, Arduino Nano, ESP8266 and micro:bit; strict target pin validation; CLI/API integration; examples, documentation and focused qualification. Preserve the distinction between host-driven logical simulation and firmware executing on the target CPU.
- Paths: `packages/crisp-basic/`, direct CrispBASIC integration tests and packaging/qualification files, and this claim. Inherited integration repairs cover the Code example-loader/serial fixtures, mirrored Circuit teardown and KIM-1 UI localization, source/pin identity checks, and the unchanged BASIC-oracle workflow's reviewed notice projection. Existing feature branches remain preserved.
- Producer boundaries: reuse exact qualified `bw-board`, `sb3-creator` and CrispCAD revisions; canonical upstream behavior stays upstream.
- Qualification: source/API/CLI negative tests, real WASM execution for each new target, existing runtime and integration CI, mirrored asset identity and guarded remote integration. Missing artifacts and failed checks remain failures.
- Authorization: the user requests incremental remote checkpoints and an eventual proper merge to remote main. Preserve existing branch history; use ordinary non-force updates.

## Saved result and verification

The target API, CLI and browser package expose all 18 canonical board profiles.
Named aliases include the requested 8051/STC, STM32F030, Pico/RP2040, classic
Nano, ESP8266 and micro:bit families. Eight executable program/fixture pairs
exercise the real interpreter; all capability reports distinguish logical
simulation from MCU firmware or physical equipment.

Focused checks passed: 15 target API tests, 32 CLI discovery/refusal checks,
25 real-WASM tests with zero skips, and two real-WASM CLI executions. The
archived runtime's unchanged compiler/C inputs and binary identities were
verified; its sole lock delta is two native ARM32 records. This is execution
evidence, not a fresh distribution build. The detailed scope is in
`docs/receipts/2026-11-28-crispbasic-board-targets.json`.

Inherited repairs preserve their negative controls: four browser-harness tests,
two touch-release tests, the scoped-pin receipt controls, eight oracle/source
seal checks, 52 JSX routing checks, 15 confirmation probes, 11 delivered-output
observer checks, and four locale behavior tests passed. Both modified KIM JSX
sources parse and their locale attributes satisfy the existing literal rule.

Current-head CI, the fresh runtime build, supplier/mirror identity and complete
production-editor qualification remain required before merging implementation
to main. Queued/unassigned hosted jobs are not treated as successful checks.

## Concurrent integration review

The later aggregate `0f56c8be9ed2dfd2e5ce589cc746eda7a54ebd31` was
reviewed against the chosen `75ef2427` base. It leaves the Board and Circuit UI
pins unchanged and does not modify the CrispBASIC package or runtime tests.
Its additional `crispBasicMode.js` copy has the same Git blob as the existing
prefixed module. The newer sb3-creator pin adds Cowgol/RISC-V work and leaves
that CrispBASIC mode source unchanged. No missing target dependency was found;
the exact, already reviewed producer pins remain authoritative for this lane.

## Final inherited-gate corrections

The old integration logs exposed four further deterministic failures in the
inherited tests/inventory. Each correction keeps the product behavior and
existing enforcement in place:

- The console blur fixture now uses the production AT VGA widget shape, so the
  four existing lifecycle and pointer tests execute their assertions. The exact
  original test file passes 0/4 before the fixture correction and 4/4 after it.
- The Arcade motion test is declared for its exact existing GUI package import.
  Six checks through the unchanged boundary judge confirm the old missing-entry
  failure, the reviewed entry, unrelated-test and unknown-specifier refusals,
  and preservation of all remaining inventory entries.
- The supported-language test now executes the actual render method and
  examines its output. Six tests pass, including the original locale/ASM
  checks; four deliberate mutations are refused (lost null guard, wrong
  language, lost standalone exclusion and empty disclosure).
- Arcade tests now accept the implemented hue path and still refuse unsupported
  saturation/brightness/transparency, dynamic parameters and legacy opcodes.
  Three focused tests pass using the actual parser, exporter statement methods
  and emitted helper, including wrapped hue changes and negative controls.
  The committed tests invoke the full project exporter, which remains part of
  the hosted integration gate.

## Initial shared workflow scanner findings

Hosted qualification of `8918704a` exposed one additional shared-tool defect:
JavaScript receipt properties inside a YAML block scalar were interpreted as
checkout fields. CP1/CP5 browser execution passed, but that census failure also
blocked the PXT controls gate.

The canonical owner is `CrispStrobe/bw-circuit-ui`. Its initial proposed fix was saved
in PR #186 at `f2ee9d32244f898a7c329a10e36070e46c72eed6`, scanner Git blob
`6e79894bc2c4f09a38f13c4c98de04eb33ade3c3`. Independent review then found a
multiline quoted-YAML counterexample, prompting further producer corrections
before adoption. The initial checkpoint saved the consumer regression while
canonical repair, hosted qualification and normal merge were pending.

The exact 43 consumer workflow sources were loaded with the actual scanner,
vendor-pin helper and complete existing consumer test file. With the added
regression, the old scanner passes 7/9 and fails the two scalar cases at the
same production workflow line. The proposed canonical scanner passes all 9,
auditing all 33 external checkout sites. The new regression retains exact
line numbers and rejects missing, moving, dynamic and duplicate checkout refs,
as well as raw clones inside scripts.

This standalone tooling adoption has its own producer history. The installed
runtime CUI pin and sealed HDD/source identities remain unchanged.

## Independent hosted-gate repairs

The desktop UART fixture was probing the same reader mutex as the worker.
The worker could therefore correctly return Busy before the observer detected
ownership. Commit `3fe655d9ceaee0edb3b840e4fba9e4b3b1f3ea53` replaces that
competing probe with a per-connection, one-shot `cfg(test)` rendezvous after a
real retryable read under acquired ownership. Busy, Close, Cancelled, peer EOF
and second-socket assertions remain. The five-second setup bound and 300 ms
cancellation bound are unchanged. Independent source review found no trait,
lifetime or lock issue; actual Rust compilation/execution requires hosted CI.

Build preflight and focused debugger qualification also found exactly two
tracked-pair mismatches. Commit `9f719245aa4c7e5c5f95f49fba59f4005089e7f0`
copies the canonical overlay ROM provenance blobs to the package mirrors:

- `i8086-bios.provenance.json`: `8030af9615a3fd225491d82036fd15981603cc7b`.
- `i8086-demos.provenance.json`: `5c4a04ef505bbeac76fb85ee68553e44bd872075`.

The current Board pin is `cda715c16d4b733ceb73f7720a236b5ea9e3f21d`;
all ROM, assembler and source-content hashes already agree. This preserves the
canonical original metadata verbatim and retains the existing parity gate.

The known mirror preflight prevents every unit shard from reaching its full
tests. These independent repairs are integrated now to let that matrix advance.
The separately reviewed shared-scanner adoption is recorded below.

At the preceding `8918704a` head, native x64/ARM64, real WASM including
14 mounted-browser scenarios, ARM CPU emulation and all three portable CLI
platforms passed. These results are historical evidence; this new candidate
must receive its own required hosted qualification.

## Reviewed canonical scanner adoption

The quoted-YAML counterexample is corrected in canonical producer commit
`ad3941e5417da7ffe162dc31cc5f5de8bdca5c67`. The helper is copied byte-for-byte
from its checked normal merge, `a89c071ce4abba1323a701d7bd09d3c9372e35df`, in
`CrispStrobe/bw-circuit-ui` PR #186. Its exact Git blob is
`e3b63262b4d80167130b4a882833d2f459628b75`.

All nine focused producer tests and 31 YAML fixtures passed. Independent source
review also passed. All ten complete consumer tests passed using the exact
43 workflow sources and 33 external checkout sites. The quoted-YAML consumer
regression was separately checkpointed in
`999abb5f265a302200ea87d8e9c987b4ce33e23a`; this integration preserves it.
The original raw-clone and invoked-script validation remains intact.

Canonical [CI run 46176227396](https://github.com/CrispStrobe/bw-circuit-ui/actions/runs/46176227396) completed successfully on exact producer head `ad3941e5417da7ffe162dc31cc5f5de8bdca5c67`: the `test`, `interaction-gate` and `kicad-oracle` jobs all passed before its normal merge.

The installed CUI runtime pin is unchanged. This tooling adoption records its
own canonical source history here; it does not alter runtime supplier pins,
sealed source hashes or artifact receipts.

The combined integration commit still requires its own selected hosted CI
and completed production-editor qualification before landing on main.

## Hosted evidence for the UART repair

On integration commit `cd5770a0cf92ab67d75e23b779bbb5236630986d`,
the [actual hosted Rust job](https://github.com/CrispStrobe/brickwright/actions/runs/46175419688/job/141072872684) passed. Its repaired
`synthetic_close_cancels_pending_read_and_only_its_own_socket` test passed;
the default suite reported 276 passed, zero failed and 11 existing ignored.
The isolated lockstep test and all nine peer tests also passed. This verifies
real Rust compilation and execution of the test rendezvous. The debugger
contracts passed on that same checkpoint. The subsequent combined head
still requires its own selected CI qualification.

## Concurrent compiler stack

Draft [PR #1867](https://github.com/CrispStrobe/brickwright/pull/1867) at
`f9d828a9b320d26b163c9d4566bf2fa4d933277f` explicitly targets this PR's
branch and has the sole parent `8918704a62ba0a5534ed12ec334456c73933a82d`.
It adds an independent C99 compiler/editor route. Against current
`cd5770a0cf92ab67d75e23b779bbb5236630986d`, its entire
`packages/crisp-basic` tree (`f6ee41984d41beeddbe8f0f379741e226ffe99d4`)
and `vendor-pins.json` blob (`9ade41e99c3cf94d2fabffe07c1f1d798a85c8d8`)
are identical. It is subsequent work that depends on this integration, not
an omitted prerequisite. Its draft and source branch remain untouched.

## Concurrent STC15 distribution provenance repair

Preserve concurrent commit `0f4920cbba99214fd5262439e274d0eb67d20210`,
a direct child of the scanner adoption checkpoint. It regenerates the outer
STC15 distribution manifest and source archive at the installed Board pin
`cda715c16d4b733ceb73f7720a236b5ea9e3f21d`, following the unchanged
`scripts/sync-bw8051-firmware.mjs` contract.

Independent review compared both archives and exactly reproduced the new gzip:
`0007ad2a1db63b048186c5422f0a63ed4799996e073ed1dbc62ba4fefa084b54`.
All 71 real entries preserve names, payloads, modes, links and ownership fields;
all 52 archived regular-file blobs match the exact pinned Board tree. All ten
loose assets match the upstream blobs and unchanged manifest hashes. Only Git
archive commit/time metadata, tar checksums and the resulting digest change.
The existing HEX images, source/build records (including SDCC 4.5.0), licenses
and README retain their bytes. The tracked package static tree has no firmware
directory; the unchanged integration copy stages these overlay assets.
This is distribution regeneration, not new compilation or measured evidence.

## Fetch-pinning fixture correction

The canceled `6d3d685d` unit job exposed a real failed guard before cancellation:
[unit (5/8)](https://github.com/CrispStrobe/brickwright/actions/runs/46179137996/job/141088390274)
reported a red fetch-pinning baseline, 15/16 passing, and exited 2. Its sole
undeclared census hit is the inert unsafe-clone command inside the new workflow
scanner regression fixture. The gate correctly treats literal content-fetch
commands as census subjects even in test sources.

The one-file repair checkpoint is `98f5016ddc411a64e0e6701da13cd1f3f26366ad`,
with tested consumer blob `207fb1a705e60751dda4445e1972532dfe984146`.
On Node 24.22.3, the unchanged full fetch-pinning gate reproduces 15/16 before
and passes 16/16 after the correction, with zero skips. All ten complete
consumer workflow regressions pass with zero skips. The unchanged prover
catches all eleven mutations for their stated reasons, restores seven files
byte-for-byte and finishes with a green gate. Capturing the actual regression's
generated `clone.yml` before and after proves identical runtime fixture bytes
and the same real unsafe-clone refusal.

This runs against the exact `0f4920` Git index: the untruncated source inventory
contains 24,241 entries and 22,298 tracked blobs. The audit materializes and
Git-blob-verifies all 12,479 required census-visible/dependency files
(196,933,826 bytes); the census is not replaced with a reduced mock.

The correction assembles the exact same fixture command at runtime. It keeps
the unsafe-clone negative assertion and all checkout/ref cases intact. The
fetch census, declared inventory, production fetch sites, canonical scanner
and mutation prover remain unchanged. Implementation release is recorded as
DONE in this same integration candidate; the selected exact-head hosted suite
and completed production-editor qualification are still the landing gates.
Their final outcomes and the guarded main advance are recorded in PR #1866,
without a later ledger-only successor or duplicate qualification cycle.


## Complete imported-history qualification repair

The complete 3f unit matrix exposed inherited source/API, test-fixture and
provisioning drift. The next implementation candidate preserves the reviewed
remote checkpoint histories and resolves their overlaps explicitly:

- The editor offers an explicit CrispBASIC browser profile without rewriting
  the authored board target. Existing native/media profile defaults and Pico
  standalone drafts retain their separate behavior; optional Circuit GPIO
  still uses the actual board resolver and ownership refusals.
- Compile receipts now track the buffer object actually published by the
  document adapter, while rejecting stale requests and editor revisions.
- Firmware-dependent Pico CI cases use the real production loader and retain
  checksum, dialect and machine refusals. Compiled keypad tests distinguish
  the current lesson's clear action from raw key scanning.
- Current UI, source-module and gallery fixtures follow the actual component
  contracts; their refusal and mutation controls remain enforced. The exact
  gallery cohorts explain analog-only additions, the real HC-SR04 refusal and
  signed-16 literal boundaries instead of absorbing compiler failures.
- Canonical sb3-creator PR #268 fixes 8255 electrical output writes at the
  producer. All three producer workflows passed before normal merge
  `83b9890e56df052e5cf408a1f3fb421eee76016b`. Consumer checkpoint `e93fcb9d`
  adopts the exact reviewed `e2d9021e746f3bb1de6fe03c8f30bed50437e8ad`
  through the canonical pin/sync workflow, with no unrelated producer drift.
  Both emitter mirrors are blob `1ca29f3d78b93ad7b5838809e35be4d083f92a82`.
- The original four coupled CAD physics tests have one mandatory built-runtime
  route, `test/crispbasic-wasm/cad-physics.test.mjs`. Their bodies, deadlines and
  assertions are unchanged. Current CAD codec provenance reproduces the same
  canonical DWG bytes and retains the earlier codec identity.
- Historical FreeDOS acceptance source and its fixed digest are retained.
  The current-UI derivative is explicitly unqualified; no fresh guest-browser
  result is inferred from source tests.
- CI observations come from genuine completed runs and exact workflow sources.
  The branch-scoped refresh refuses mixed proposal data. New browser budget
  entries contain zero readings; historical measurements remain unchanged.
- The strict child-process coverage recognizer checks the actual executed
  program. The 29 imported manual probes are individually registered with
  prerequisites and qualification limits, not credited as executed. Existing
  mandatory routes, shape/wait ratchets and frozen acceptance hashes remain.

Focused results and exact checkpoint/run links are recorded in PR #1866.
The feature branch's final composed head still requires its selected enabled
CI set and all fourteen complete-editor scenarios before the guarded main
advance. This record remains DONE in the same implementation candidate; final
hosted results and landing are recorded in the PR without a ledger-only
successor.

## Preserve qualification evidence outside the claim registry

The complete lane registry remains one dated Markdown file per claim. Hosted
Build run 46199315544 at `88993f6c5f09070ac4fbeb1e3b7b8ace9a7bd8ea`
found misfiled qualification evidence beneath `lanes/`; the unchanged reader
refused that layout. The following relocations preserve every evidence byte,
Git blob identity and relative link. The reader, validator, claim filename
rules and existing negative controls are unchanged. Every valid dated claim
remains in `lanes/`.

All destinations are under the existing `docs/validation/` directory. JSON,
TAP and log files retain the ordinary strict source-pin role. Markdown files
are historical explanatory prose under the existing documentation role; no
new pin-policy exception is introduced.

Three archived JSON fields still name their original capture locations:
`crispbasic-concurrent-reconciliation-20261128/census-verification.json`,
`crispbasic-unit-gates-20261128/census-qualification.json`, and
`crispbasic-unit-gates-20261128/qualification.json`. Those historical fields
are preserved verbatim. Resolve their original `lanes/` paths through the map
below; this relocation does not claim a new measurement or alter an outcome.

| Original path | Current path | Preserved Git blob |
| --- | --- | --- |
| `lanes/crispbasic-browser-profile-20261128/README.md` | `docs/validation/crispbasic-browser-profile-20261128/README.md` | `a290f9765236e428a3d4990edaf8840b95aceff3` |
| `lanes/crispbasic-browser-profile-20261128/board-node.tap` | `docs/validation/crispbasic-browser-profile-20261128/board-node.tap` | `eb7d9e010baee2a6c3125c2fe5c88831e822cb94` |
| `lanes/crispbasic-browser-profile-20261128/pico-firmware.tap` | `docs/validation/crispbasic-browser-profile-20261128/pico-firmware.tap` | `7e25441183cb9ce06a20894a2af296ff9d339f89` |
| `lanes/crispbasic-cad-runtime-20261128/README.md` | `docs/validation/crispbasic-cad-runtime-20261128/README.md` | `a31faaf65b540eb2ef99ace1fada528c1cd3e86b` |
| `lanes/crispbasic-cad-runtime-20261128/physics.log` | `docs/validation/crispbasic-cad-runtime-20261128/physics.log` | `25463df34df50e2d6f93978cf9b35b344052cfbd` |
| `lanes/crispbasic-cad-runtime-20261128/runtime.json` | `docs/validation/crispbasic-cad-runtime-20261128/runtime.json` | `4ac08824cc4dd2bda9a0daa1d4d1f5d18d25a4d2` |
| `lanes/crispbasic-cad-runtime-20261128/source-guards.log` | `docs/validation/crispbasic-cad-runtime-20261128/source-guards.log` | `7d2d6e1ba7e822965580e7bbe38a0537f6ca6adb` |
| `lanes/crispbasic-composed-board-20261128/arcade-checksum-triage.md` | `docs/validation/crispbasic-composed-board-20261128/arcade-checksum-triage.md` | `74f07b8d973be7a7c7e7520165aff344f5fe36d7` |
| `lanes/crispbasic-composed-board-20261128/combined-board-editor.tap` | `docs/validation/crispbasic-composed-board-20261128/combined-board-editor.tap` | `eb50b7ae3e0d370839bb3094aae2a2ac4e627819` |
| `lanes/crispbasic-composed-board-20261128/combined-mirrors.json` | `docs/validation/crispbasic-composed-board-20261128/combined-mirrors.json` | `fe51488c7066f6687ef680d6bfaa4f7768ef205c` |
| `lanes/crispbasic-composed-board-20261128/final-composed-gates.tap` | `docs/validation/crispbasic-composed-board-20261128/final-composed-gates.tap` | `1a3d79af9d5655ff5c242e1e00141aff4e5c4f57` |
| `lanes/crispbasic-composed-board-20261128/landing-gates.md` | `docs/validation/crispbasic-composed-board-20261128/landing-gates.md` | `a549492b4dbf860153a9c5bac32744d2dce31432` |
| `lanes/crispbasic-composed-board-20261128/preference-fixed.json` | `docs/validation/crispbasic-composed-board-20261128/preference-fixed.json` | `08825c37a924925f5dc3d5cc233c6c37a0a9d353` |
| `lanes/crispbasic-composed-board-20261128/preference-fixed.tap` | `docs/validation/crispbasic-composed-board-20261128/preference-fixed.tap` | `9e932e389c3b41233292d9b58e20c189354f62f6` |
| `lanes/crispbasic-composed-board-20261128/qualification.json` | `docs/validation/crispbasic-composed-board-20261128/qualification.json` | `53dde4e1f72938bdc20b25f1f4386f9d2be05498` |
| `lanes/crispbasic-concurrent-reconciliation-20261128/census-verification.json` | `docs/validation/crispbasic-concurrent-reconciliation-20261128/census-verification.json` | `ff2cd183c17af0b504b611794dfaca0809fd8061` |
| `lanes/crispbasic-concurrent-reconciliation-20261128/focused.tap` | `docs/validation/crispbasic-concurrent-reconciliation-20261128/focused.tap` | `e01544423a297a8ed41a224057ea17643aa3a42b` |
| `lanes/crispbasic-concurrent-reconciliation-20261128/qualification.json` | `docs/validation/crispbasic-concurrent-reconciliation-20261128/qualification.json` | `d4aa560e40a4abe4fc0eae441db0a1988e8c8a21` |
| `lanes/crispbasic-concurrent-reconciliation-20261128/runtime-workflow-observation.json` | `docs/validation/crispbasic-concurrent-reconciliation-20261128/runtime-workflow-observation.json` | `967a2305725e0989c4ee1b5f69f0e835ad3da8c2` |
| `lanes/crispbasic-portable-preference-20261128/README.md` | `docs/validation/crispbasic-portable-preference-20261128/README.md` | `f2813554583fa8434b17a8655af3765853d31445` |
| `lanes/crispbasic-portable-preference-20261128/hosted-before.log` | `docs/validation/crispbasic-portable-preference-20261128/hosted-before.log` | `5bfbb82156fac66b582ac4c099ece48fa0dceaa9` |
| `lanes/crispbasic-portable-preference-20261128/node.tap` | `docs/validation/crispbasic-portable-preference-20261128/node.tap` | `1b9b53462a08c9df812650d12d11e537cc15680f` |
| `lanes/crispbasic-pr1868-driver-20261128.tap` | `docs/validation/crispbasic-pr1868-driver-20261128.tap` | `e531a81a59d4cd7a17580bd7d107884d50bf3c14` |
| `lanes/crispbasic-pr1868-reconciliation-20261128.md` | `docs/validation/crispbasic-pr1868-reconciliation-20261128.md` | `b4aca07baa3c815891013bb83ce2a10ff43756d4` |
| `lanes/crispbasic-production-composition-20261128.md` | `docs/validation/crispbasic-production-composition-20261128.md` | `9da968cda1ec28bf1054de6a063ec53d06436563` |
| `lanes/crispbasic-production-ui-20261128.md` | `docs/validation/crispbasic-production-ui-20261128.md` | `983a54c47df5d5245a5f00db62fdef8ad64c8366` |
| `lanes/crispbasic-unit-gates-20261128/canonical-census.log` | `docs/validation/crispbasic-unit-gates-20261128/canonical-census.log` | `782976ccfe521ea9ba32d7b355d41984d4385a69` |
| `lanes/crispbasic-unit-gates-20261128/census-qualification.json` | `docs/validation/crispbasic-unit-gates-20261128/census-qualification.json` | `43832670099494e5b60d6abc3e1ac032c1d214cd` |
| `lanes/crispbasic-unit-gates-20261128/composed-cardiac-locale.tap` | `docs/validation/crispbasic-unit-gates-20261128/composed-cardiac-locale.tap` | `df544454e2b991bdab9e65dd95989241600dce7d` |
| `lanes/crispbasic-unit-gates-20261128/composed-gate-census.tap` | `docs/validation/crispbasic-unit-gates-20261128/composed-gate-census.tap` | `d77e7adc014d34a2a98ad71ee7ddd2ae5a3d47a0` |
| `lanes/crispbasic-unit-gates-20261128/composed-harness-qualification.json` | `docs/validation/crispbasic-unit-gates-20261128/composed-harness-qualification.json` | `820a0a91cbcb4a2943aa1105e21f7d20f72d1f72` |
| `lanes/crispbasic-unit-gates-20261128/composed-i8086-guards.tap` | `docs/validation/crispbasic-unit-gates-20261128/composed-i8086-guards.tap` | `6a2a354be94ea9ad53fa77c17d72feeb32306e42` |
| `lanes/crispbasic-unit-gates-20261128/composed-shapes-and-freedos.tap` | `docs/validation/crispbasic-unit-gates-20261128/composed-shapes-and-freedos.tap` | `a0fc4a5777f590bbf4a34caeb0929f8fc691d299` |
| `lanes/crispbasic-unit-gates-20261128/composed-unit3.tap` | `docs/validation/crispbasic-unit-gates-20261128/composed-unit3.tap` | `6e51ad3f82957e6d8989fd1503ebfc75e8fcb876` |
| `lanes/crispbasic-unit-gates-20261128/composed-ux.tap` | `docs/validation/crispbasic-unit-gates-20261128/composed-ux.tap` | `3649d17265ad9a10ab00757d49abb238db276f5c` |
| `lanes/crispbasic-unit-gates-20261128/composition-review.json` | `docs/validation/crispbasic-unit-gates-20261128/composition-review.json` | `7121a50bef5dfbc97c13b0fab96bb8fd6151b68d` |
| `lanes/crispbasic-unit-gates-20261128/coverage-and-interim-census.log` | `docs/validation/crispbasic-unit-gates-20261128/coverage-and-interim-census.log` | `f41b4b56acfe4ef801e86cb7edc880a5c6a1d74f` |
| `lanes/crispbasic-unit-gates-20261128/focused.log` | `docs/validation/crispbasic-unit-gates-20261128/focused.log` | `2327aceba46cc43286ed8f265194e295154b3d7d` |
| `lanes/crispbasic-unit-gates-20261128/qualification.json` | `docs/validation/crispbasic-unit-gates-20261128/qualification.json` | `0f165103ed332aca353e527c9a800851cbfc398b` |
| `lanes/crispbasic-unit-gates-20261128/workflow-observations.json` | `docs/validation/crispbasic-unit-gates-20261128/workflow-observations.json` | `943f88c093e84e99657f446b4b917645afa641cd` |
| `lanes/crispbasic-unit3-harness-20261128/README.md` | `docs/validation/crispbasic-unit3-harness-20261128/README.md` | `c2e3738edbda7de76161b3f49c35836b156d90c3` |
| `lanes/crispbasic-unit3-harness-20261128/focused.tap` | `docs/validation/crispbasic-unit3-harness-20261128/focused.tap` | `30efa47580feb26e9ac2ddb6e7c7e97f520151ac` |
| `lanes/crispbasic-unit3-harness-20261128/wait-mutant-before-census.tap` | `docs/validation/crispbasic-unit3-harness-20261128/wait-mutant-before-census.tap` | `0a4f76282cacc00172956e471cfaf1c9da1349c8` |

## Compiler-side evidence relocation

The compiler composition at `5bdcbe3fe570daf8315e8263e40305d3c5a15da2`
contains the same 43 original evidence blobs plus these 18 compiler records.
The board relocation checkpoint is retained as an ancestor. These additional
relocations likewise preserve every complete evidence blob and relative link.
Archived captured paths and outcomes are unchanged. The exact supplier-audit
path bindings in the existing pin-history test move with their files; its
sealed SHA-256, manifest size/hash checks, installed-pin authority and all
negative controls remain unchanged. No general directory exception is added
to the strict lane registry or the supplier-role policy.

| Original path | Current path | Preserved Git blob |
| --- | --- | --- |
| `lanes/crispbasic-compiled-batching-20261128/README.md` | `docs/validation/crispbasic-compiled-batching-20261128/README.md` | `811c5607d2c65b0ac6c3c32219894bdb4ac3e0d6` |
| `lanes/crispbasic-compiled-batching-20261128/after.tap` | `docs/validation/crispbasic-compiled-batching-20261128/after.tap` | `9bdb6faeae247bf7a3a707a3b6fee21d59ab06ad` |
| `lanes/crispbasic-compiled-batching-20261128/before.tap` | `docs/validation/crispbasic-compiled-batching-20261128/before.tap` | `4b0291bfa7e1f8b0c75c0a50fc9d629bd4d439ff` |
| `lanes/crispbasic-compiled-browser-profile-20261128/README.md` | `docs/validation/crispbasic-compiled-browser-profile-20261128/README.md` | `14561c1a7694974432b02ce2baf9e3fcf05ec65d` |
| `lanes/crispbasic-compiled-browser-profile-20261128/hosted-3e-browser.log` | `docs/validation/crispbasic-compiled-browser-profile-20261128/hosted-3e-browser.log` | `94cce6e3f5b5ee8f72d1dbf40ae1cd80314e92e9` |
| `lanes/crispbasic-compiled-browser-profile-20261128/node.tap` | `docs/validation/crispbasic-compiled-browser-profile-20261128/node.tap` | `a21a5a2959a374623281404076763bd485508a07` |
| `lanes/crispbasic-compiled-browser-profile-20261128/pico-firmware.tap` | `docs/validation/crispbasic-compiled-browser-profile-20261128/pico-firmware.tap` | `a3ffc551029027a74a14c055f94d4f0c96069693` |
| `lanes/crispbasic-compiled-harness-20261128.md` | `docs/validation/crispbasic-compiled-harness-20261128.md` | `dd2047f78bfaee970e01684fd61fddb3e39eed6d` |
| `lanes/crispbasic-compiled-portable-preference-20261128/README.md` | `docs/validation/crispbasic-compiled-portable-preference-20261128/README.md` | `3763dc652e9362566dc7f9e11aa6b0860dbd741a` |
| `lanes/crispbasic-compiled-portable-preference-20261128/node.tap` | `docs/validation/crispbasic-compiled-portable-preference-20261128/node.tap` | `a21335cd7bacbc616947d8616258f17169deb384` |
| `lanes/crispbasic-compiled-portable-preference-20261128/parent-hosted-browser.log` | `docs/validation/crispbasic-compiled-portable-preference-20261128/parent-hosted-browser.log` | `79d8ca24ed911012b3b7fca0b7e95e262399f655` |
| `lanes/crispbasic-composed-compiler-20261128/editor.tap` | `docs/validation/crispbasic-composed-compiler-20261128/editor.tap` | `70fe0be3f8cd7fc0d8cd9b3ce00b5a62d2903441` |
| `lanes/crispbasic-composed-compiler-20261128/four-supplier-policy.tap` | `docs/validation/crispbasic-composed-compiler-20261128/four-supplier-policy.tap` | `61eab9164efb4fe1f53a816ef5358b4e4801a3bc` |
| `lanes/crispbasic-composed-compiler-20261128/qualification.json` | `docs/validation/crispbasic-composed-compiler-20261128/qualification.json` | `d5bc6d33f3784b83fd7c991a48de7620c12c594e` |
| `lanes/crispbasic-composed-compiler-20261128/supplier-audit.json` | `docs/validation/crispbasic-composed-compiler-20261128/supplier-audit.json` | `c5bb003fc97eccdb58de46d961db6e5e39adb19c` |
| `lanes/crispbasic-final-concurrent-20261128/focused.tap` | `docs/validation/crispbasic-final-concurrent-20261128/focused.tap` | `86c3710e121a6411b3c36e6144bd793fba340027` |
| `lanes/crispbasic-final-concurrent-20261128/identity.tap` | `docs/validation/crispbasic-final-concurrent-20261128/identity.tap` | `676321005282d9709462545f9e85280931844ef1` |
| `lanes/crispbasic-final-concurrent-20261128/qualification.json` | `docs/validation/crispbasic-final-concurrent-20261128/qualification.json` | `3faa12811f9ffa4b442a6dcb309fa434a41d61af` |
