# ACK language integration — plan and first service slice

- Owner: Codex, branch `codex/ack-language-plan-20261129`.
- Status: PROPOSED CLAIM, pending default-branch review. The owner requested the cross-repository plan and initial implementation; no new repositories.
- Base: `90ce67caaa0646f9a67d6fedf1c31346f840599e` (`main`).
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

Automatic approval review rejected direct publication of the claim to `main`
because default-branch writes were not explicitly authorized. The claim and
plan are therefore offered together for review. The merge-before-implementation
rule remains in effect for the service slice: no service or workflow code is
changed in this candidate. Build/compile helpers in the ACK fork and execution
qualification in media-lab can proceed under their own repository processes.

Run dependency-free service contract/transport tests including invalid
language/platform, diagnostic errors, missing compiler, timeout and legacy
request behavior. Compile with the pinned real ACK where available and record
actual guest execution separately from compiler acceptance. Check source-pin
and workflow controls for any edited build paths. Preserve complete Git trees,
use guarded non-force publication, and leave implementation reviewable on its
own branch until applicable checks pass. Do not deploy or mark hosted routes
verified from this lane's documentation or unit tests.
