# Permissive Logo runtime and compiler — notes

Detail for the `logo` lane. Open tasks with their definition of done are in
[PLAN.md](../PLAN.md); finished work is in [HISTORY.md](../HISTORY.md). The sections below
were moved here verbatim from the old PLAN.md and ROADMAP.md (ROADMAP.md was removed on
2026-12-15); they are context and evidence, and any status they state is as of their own date.

## Task detail (triage of 2026-12-15)

The fuller wording of the tasks that PLAN.md condenses, as extracted from the
sections below when PLAN.md and ROADMAP.md were restructured.

- CL04: qualify the Logo Code/Controller route after reconciling active shared Code work: exact authored Logo, console and turtle adapter, preserved save/reopen.
  *Done when:* edited Logo runs in Code with console and turtle output, survives save/reopen, has no stale output, and existing Berkeley Logo guest launch shows no regression.
- CL05: add Logo source stepping via the shared IDE adapter: pause/continue/step, current line, frames/variables, breakpoints where supported.
  *Done when:* stepping tests pass with source/revision ownership, stale-state refusal, Stop/reset and nested-procedure checks.
- CL06 + CL09: deliver SDL desktop turtle (keyboard, sound) and console/SDL executable plus offline web/PWA bundles with source, runtime, assets and notices.
  *Done when:* first native host passes graphics/input/close/clean-session evidence, and bundles pass integrity, clean extraction/relocation and launch tests, labelled as bundled interpretation.
- CL07: add versioned clock/GPIO/sensor/motor callbacks with deterministic simulation and safe Stop/reset.
  *Done when:* at least one board/transport is independently qualified in simulation with Stop/reset safety; physical claims carry separate execution receipts.
- CL00 + CL08: finish source/dependency admission and dialect metadata, curate the private Logo corpus, pin jslogo, and compare semantics and turtle traces.
  *Done when:* per-file license admission recorded, curated corpus tiers defined, and a comparison report lists matching, intentionally different and unsupported cases versus jslogo.
- CL13: author original EN/DE Logo lessons (turtle, arithmetic, procedures, recursion, lists, robotics) on the existing curriculum engine after CL04.
  *Done when:* lessons ship with provenance, accessible editor journeys, meaningful assessment and saved progress.
- CL10–CL12: specify and implement Logo-to-JavaScript, Logo-to-C99 and compact bytecode/VM profiles, each refusing unsupported dynamic behavior.
  *Done when:* each declared profile has semantic comparison tests, source diagnostics and explicit refusals; MCU/retro targets only after measured capacity studies and destination execution.
- Confirm whether pico-logo PR #4 (CL02 serial session, `85c19ea8`) has merged in the supplier.
  *Done when:* PR #4 merge state and landing commit recorded in docs/LOGO-LANGUAGE-PLAN.md. Done.

<!-- moved verbatim from PLAN.md on 2026-12-15 -->
## Permissive Logo runtime and compiler programme — 2026-12-03

Approved scope: develop a portable Logo implementation in the existing
[CrispStrobe/pico-logo fork](https://github.com/CrispStrobe/pico-logo), with
Brickwright as a consumer. The [Logo language plan](../docs/LOGO-LANGUAGE-PLAN.md)
defines ownership, priorities, supported-profile decisions and acceptance.
The fork owns the C runtime, native CLI, portable host API, WASM/SDL ports,
standalone packaging and future compiler work. Brickwright owns exact-source
Code integration, turtle rendering, the shared IDE/stepper adapter, simulator
connections and Academy content. Use jslogo as a separately pinned Apache-2.0
reference and evaluate its browser adapter; do not assume both dialects agree.

The initial CL01 Linux x86-64 text CLI and CL00 six-file host package slices
are complete in the supplier; the [qualification receipt](https://github.com/CrispStrobe/pico-logo/blob/568ef32a4381db487248fb53e86aaf9c9a2d1c0b/docs/qualification/2026-12-03-portable-host.md)
records local execution and the remaining system-library license boundary.
The native serial CL02 session slice is now locally qualified in supplier
[PR #4](https://github.com/CrispStrobe/pico-logo/pull/4), on implementation
[`85c19ea8`](https://github.com/CrispStrobe/pico-logo/commit/85c19ea8342c0f9b31285ab151e50d611fc4b50a). It adds fresh interpreter globals per run,
explicit lifecycle callbacks, run-tagged output/errors, latched Stop and
cooperative poll, elapsed-time and output limits; the
[session checkpoint](../docs/LOGO-LANGUAGE-PLAN.md#cl02-serial-session-supplier-checkpoint--3-december-2026)
records the evidence and blocking-callback limits. The initial CL03 standalone
Linux Chromium runtime is now qualified in merged supplier PR #5; its
[permanent browser record](https://github.com/CrispStrobe/pico-logo/blob/e4c554af58c61159e67309e115a082230eaaf053/docs/qualification/2026-12-04-browser.md)
preserves all 13 real-browser scenarios and the exact hosted archive. The
[CL04 package-admission slice](../docs/LOGO-WASM.md) stages those 21 unchanged files
with an independent archive lock, strict local importer and production-byte
preservation. Next qualify an owned Code session with editable source,
console and turtle graphics, followed by source stepping, native SDL graphics,
GPIO/robotics and executable/offline-web bundling. Reuse existing Code/IDE,
runtime-package, simulator and curriculum contracts; land supplier work before
adopting a reviewed immutable package identity. Keep language execution,
firmware compilation, emulation and physical-device results separate.

The later compiler track specifies supported semantics before implementing
Logo-to-JavaScript, Logo-to-C99 and a compact bytecode runtime. Interpreter
bundling is a separate deliverable. Runtime procedure definitions, dynamic
scope and lists evaluated as code must be implemented or explicitly refused
by each declared compiler profile. Larger 32-bit boards are port candidates;
AVR, 8051 and historical 8/16-bit machines require separately measured reduced
profiles, not an assumed port of the full Pico runtime.

Production inputs must satisfy the owner's permissive, non-NC/non-copyleft
policy file by file, including libraries, SDK components, fonts, examples and
generated packages. Curate the existing private Logo research corpus before
using it as a compatibility denominator; its tiers do not authorize a bulk
product import. Original and reviewed permissive fixtures can start the work.
The existing optional Berkeley Logo DOS guest and its 5.3 AT route
remain independently owned and qualified. This new programme does not replace
their machine/media routes or change their distribution policy.

Status: **initial CL01/CL00, native serial CL02 and standalone CL03 supplier
slices qualified; CL04 package admission implemented and locally verified,
Code/Controller integration remains open**. The matching [roadmap](../PLAN.md) records CL00 through
CL13. The staged browser package does not enable a Code profile or add a compiler,
board capability or completed Academy course.

<!-- moved verbatim from ROADMAP.md on 2026-12-15 -->
## Permissive Logo runtime and compiler programme — 2026-12-03

See the [Logo language plan](../docs/LOGO-LANGUAGE-PLAN.md) and
[owning runtime fork](https://github.com/CrispStrobe/pico-logo). The scope is
approved; completion is recorded per supplier/consumer profile with linked
execution evidence. Existing Code IDE, language/device and Academy owners
retain their contracts, and the optional Berkeley Logo guest remains separate.

The initial Linux x86-64 CL01 text CLI and CL00 minimal-package slices are
complete in merged supplier PR #2. The immutable [qualification receipt](https://github.com/CrispStrobe/pico-logo/blob/568ef32a4381db487248fb53e86aaf9c9a2d1c0b/docs/qualification/2026-12-03-portable-host.md)
records local checks, package identity and limits. At that checkpoint,
Brickwright had not adopted or pinned a runtime package. The native serial CL02 slice is now locally
qualified in supplier [PR #4](https://github.com/CrispStrobe/pico-logo/pull/4),
on implementation [`85c19ea8`](https://github.com/CrispStrobe/pico-logo/commit/85c19ea8342c0f9b31285ab151e50d611fc4b50a); the
[session checkpoint](../docs/LOGO-LANGUAGE-PLAN.md#cl02-serial-session-supplier-checkpoint--3-december-2026)
records the separate lifecycle, cancellation and limit evidence.

The initial standalone CL03 slice is now qualified in merged supplier #5:
[13/13 real Chromium scenarios and permanent artifact evidence](https://github.com/CrispStrobe/pico-logo/blob/e4c554af58c61159e67309e115a082230eaaf053/docs/qualification/2026-12-04-browser.md).
The [CL04 package-admission slice](../docs/LOGO-WASM.md) stages the exact hosted
archive with no supplier byte changes. Shared Code integration remains open.

| Item | Priority and owner | Deliverable and acceptance |
| --- | --- | --- |
| CL00 | P0; runtime supplier and consumer admission owners | Initial six-file host package slice done with MIT/BSD notices and integrity/refusal checks. Further source/dependency admission, dialect/capability metadata, corpus curation and consumer admission remain open; no whole-repository or system-library license closure. |
| CL01 | P0; pico-logo | Initial Linux x86-64 text CLI done: file/eval/source-stream modes, separate program input, deterministic startup, nonzero failures and actual-process semantic/error tests; source-bound local receipt above. Other hosts require separate qualification. |
| CL02 | P1; pico-logo | Initial Linux x86-64 serial session slice locally qualified: fresh globals, explicit begin/end and borrowed devices, run-tagged output/errors, latched owner-thread Stop and cooperative poll/time/output limits. Repeated runs, cancellation and recovery pass; blocking external callbacks remain the host's responsibility. Browser input, concurrent execution and reentrancy are not qualified. |
| CL03 | P1; pico-logo | Initial Linux Chromium standalone slice qualified: 13/13 real-browser scenarios, pinned Emscripten package, owned worker Stop/restart, bounded transport and local-only HTTP loading. Other browsers and consumer routes remain separate. |
| CL04 | P0 consumer; Brickwright | Exact authored Logo in Code, console/turtle adapter and preserved save/reopen; integrate a qualified supplier without block conversion, stale output or regressions to existing guest launch. |
| CL05 | P1; supplier plus shared IDE adapter | Real source pause/continue/step, current line, frames/variables and breakpoints where supported; source/revision ownership, stale-state refusal, Stop/reset and nested-procedure checks. |
| CL06 | P1; pico-logo | SDL desktop turtle, keyboard and supported sound; first native host, then each declared OS/architecture with graphics/input/close and clean-session evidence. |
| CL07 | P1; supplier plus existing simulator/device owners | Versioned clock/GPIO/sensor/motor callbacks, deterministic simulation and safe Stop/reset; independently qualify each board/transport and physical execution claim. |
| CL08 | P0/P1; pico-logo qualification | Curated corpus language/license selection, pinned jslogo reference and original/permissive fixtures; compare supported semantic cases and turtle command traces, report intentional dialect differences and unsupported cases. |
| CL09 | P1; supplier and Brickwright exporters | Console/SDL executable bundles and offline web/PWA packages with source/runtime/assets/notices, integrity checks, clean extraction/relocation and launch; distinguish bundled interpretation from compiled Logo. |
| CL10 | P2; pico-logo compiler | Explicit supported Logo-to-JavaScript profile; independent semantic comparisons, source diagnostics and rejection of unsupported dynamic behavior; host API and execution limits retained. |
| CL11 | P2; pico-logo compiler | Logo-to-C99 profile and native output through declared toolchains; recursion/scope/value/error semantics and exact compile/run tests, with no silent interpreter fallback presented as compilation. |
| CL12 | P3; pico-logo and board owners | Compact bytecode/VM and selected MCU/retro profiles after measured capacity studies; validate image/version/instruction limits and real destination execution before advertising a target. |
| CL13 | P1 after CL04; Academy/content owners | Original EN/DE turtle, arithmetic, procedures, recursion, lists and robotics lessons on the existing curriculum engine; provenance, accessible editor journeys, meaningful assessment and saved progress. |

With the standalone CL03 slice qualified and package admission implemented,
next qualify the CL04 Code/Controller route after reconciling active
shared Code work. Publish
incremental remote checkpoints. CL05/CL06/CL07/CL09 can
proceed as separately claimed slices on that host contract. CL10/CL11/CL12
do not block useful interpreted products. A planned device cell, successful
cross-build or firmware artifact is not a physical execution result.

## Verification of 19 December 2026

Checked on main `cd11d893e` for the PLAN.md "(verify whether done)" audit.

- pico-logo #4 merged on 2026-12-03 at `7d003e4c` (from `gh pr view`); docs/LOGO-LANGUAGE-PLAN.md
  section "CL02 serial session supplier checkpoint" records that commit. Moved to HISTORY.md.
