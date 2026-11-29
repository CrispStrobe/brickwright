# ACK language integration — plan and first service slice

- Owner: Codex, implementation branch `codex/ack-service-profiles-20261129`.
- Status: DONE for the scoped service implementation candidate; hosted qualification and review govern landing. The plan and claim merged with explicit owner approval in [PR #1870](https://github.com/CrispStrobe/brickwright/pull/1870), commit `5890b43a1f6be35bc40bc07ff65c8279bed70db2`. The owner requested the cross-repository plan and initial implementation; no new repositories.
- Base: implementation starts at approved claim merge `5890b43a1f6be35bc40bc07ff65c8279bed70db2`; original audit base `90ce67caaa0646f9a67d6fedf1c31346f840599e` (`main`).
- Isolation: a dedicated clone and branch for this lane; no shared dependency or vendored-source edits.

## Scope

Record `docs/ACK-LANGUAGE-PLAN.md` and discovery links in `PLAN.md`,
`ROADMAP.md` and `README.md`. Coordinate repository-local plans in the existing
`ack`, `brickwright-media-lab`, `bw-board`, `crispbasic`, `stc-compiler` and
`sb3-creator` repositories. Use the owner's `CrispStrobe/ack` fork, retaining
the audited upstream compiler revision until a separately qualified pin move.

First implementation is confined to `services/pascal-ack-compiler/**`: preserve
the Pascal-to-DOS contract while adding allowlisted ANSI C, Pascal, Modula-2
and ACK BASIC compile requests for `msdos86` and `cpm`, with explicit CPU/ABI
metadata. The source-build recipe, Docker image and focused tests belong here.
The two ACK workflows, fetch-pinning inventory and exact workflow-preservation
controls may receive narrowly documented updates required by this service
change. Review builds must not replace the published `latest` image.

No browser route is enabled by compilation alone. No compiler-package pin,
emulator core, authored-source conversion, MCU runtime or deployed endpoint is
changed in this slice. CP/M floating-point support and ACK BASIC execution are
explicit qualification gates, not assumed capabilities.

## Qualification

The initial direct claim publication was refused by automatic approval review.
The owner then explicitly approved merging the reviewable plan/claim PR. Its
exact-head Build, vendor-freshness and 386 workflow checks passed before merge.
The service implementation starts from that merged claim. Independent compiler
helpers remain in ACK PR #1 and the guest harness in media-lab PR #46; neither
consumer pin adoption nor a public endpoint is implied.

Implemented explicit language/platform profiles, shared HTTP validation,
legacy Pascal compatibility, bounded source/diagnostics/artifacts, process-group
timeouts, nonblocking regular-file artifact checks and compiler-only metadata.
Both build paths use the fork at the unchanged compiler pin and select DOS86
and CP/M without editing tracked ACK source. Image validation is read-only;
main-only publication transfers and verifies the exact tested image.

Focused local evidence on the candidate:

- Service suite: **12 passed, 10 real-ACK checks explicitly skipped** because
  this workspace has no complete compiler installation. Tests include all
  eight routing profiles, aliases, malformed/oversized requests, learner and
  infrastructure failures, timeout/process cleanup, symlink/FIFO refusal and
  Node/function transport parity, including double-encoded JSON rejection
  without invoking ACK. CI sets `ACK_REQUIRE_REAL=1`; a negative
  control proves that missing ACK then fails rather than silently skipping.
- Workflow controls: **4** new ACK tests and **4** existing CrispBASIC projection
  tests passed; **2** targeted HDD tag/concurrency controls and **16** fetch-pin
  controls passed. Historical hashes remain intact through an exact inverse of
  only the claimed workflow changes. Mutation controls reject publication from
  a review branch, missing real-compile requirements and unrelated source drift.
- Both edited workflows parse as YAML; build script syntax and diff whitespace
  checks pass. Full service-image and real compiler qualification run on this
  candidate's automatic CI; local mocks do not substitute for those checks.
- Independent [ACK matrix CI](https://github.com/CrispStrobe/ack/actions/runs/46232485163)
  compiled all eight cells at both retained and candidate compiler revisions.
  Media-lab's genuine runtime receipts record 5/8 and 6/8 smoke passes,
  respectively; those failures remain explicit in the coordinated plan.

Preserve complete Git trees and guarded non-force publication. This DONE status
releases the scoped implementation claim; it does not complete the broader
roadmap, adopt a newer compiler, deploy an endpoint or verify an editor route.
