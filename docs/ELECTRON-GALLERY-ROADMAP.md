# Electron Starter in the shared Code Examples Gallery

Date: 2026-12-11. Status: approved requirement; implementation pending.
Parent: [PLAN.md](../PLAN.md). This is an integration/UX task, not a rewrite
of the activities or a reduction to a common hardware subset.

## Non-negotiable product contract

**Code → BAS → Examples Gallery is the only example-selection surface for
Electron Starter.** Remove the separate `Electron examples…` selector
(`bw-crispbasic-electron`, `basicStarter`); do not introduce a replacement
special-purpose picker, duplicate cards, or a second loading path.
Use the gallery's existing category, search, localization, variant,
machine, language and profile affordances. The INTRO program's own
in-program teaching/menu interface is not an editor picker and remains.

Keep the full-featured/high-resolution supplier BASIC sources canonical
and available as editable examples. Hardware-specific and compiled
editions are additional variants, never replacements. No regression in
graphics resolution, RGB palettes, activity depth, controls, storage,
sound, teaching functionality or language coverage is acceptable for
an existing target. Do not silently downgrade an edition to make it fit.

Existing implementation stacks (unmerged at planning time):
[#2646](https://github.com/CrispStrobe/brickwright/pull/2646) →
[#2648](https://github.com/CrispStrobe/brickwright/pull/2648) →
[#2653](https://github.com/CrispStrobe/brickwright/pull/2653) →
[#2655](https://github.com/CrispStrobe/brickwright/pull/2655) →
[#2657](https://github.com/CrispStrobe/brickwright/pull/2657);
the BASIC II fork of #2648 runs through
[#2650](https://github.com/CrispStrobe/brickwright/pull/2650) →
[#2654](https://github.com/CrispStrobe/brickwright/pull/2654) →
[#2656](https://github.com/CrispStrobe/brickwright/pull/2656).
Integrate and qualify both stacks without changing unrelated ownership.

## EGallery-01 — Shared catalogue and variants

**Scope:** register Electron Starter through
`overlay/scratch-gui/src/lib/code-example-library.js` and the existing
gallery grouping/variant/filter contracts. Generate a small metadata
catalogue from the pinned supplier manifest, existing Wasm catalogue and
BASIC II export inventory; lazy-load source and executable assets using
the current verified loaders. Do not embed all listings or binaries in
the gallery bundle. Keep stable IDs for activity, language, edition and
target/profile; reuse the existing gallery title and tag conventions.

| Edition | Machine / profile | Required gallery inventory |
| --- | --- | --- |
| Full-featured interpreted | Stage / crispbasic | 18 standalone activities in EN and DE; readable bilingual source |
| Full-featured interpreted | Stage / crispbasic-sdl | Same 18 in EN and DE, without Wasm substitution |
| Compiled compact | Stage / crispbasic-sdl | INTRO + 18 in EN and DE; paired editable source and offline Wasm |
| Z80 | Z80 bench / bbc | INTRO + 18 in EN and DE |
| PicoBB BBC BASIC | Raspberry Pi Pico / pico-bbcbasic | INTRO + 18 in EN and DE |
| PicoBB CrispBASIC | Raspberry Pi Pico / pico-crispbasic | INTRO + 18 in EN and DE |
| Original BASIC II | Acorn Electron / actual BASIC II machine route | INTRO + 18 in EN and DE; standalone, individual visits and guided UEF tours, and the PIANO/SKETCH/SOLVER cassette project editions where applicable |

Full-featured INTRO currently depends on companion files/CHAIN; track
a working editable interpreter menu/launcher as part of this task.
Until qualified, do not mislabel compiled INTRO as full interpreted
INTRO or expose a broken Run. Use BYE as the existing standalone
activity, not an extra nineteenth standalone item. Keep future CPC
ports absent or explicitly unavailable until genuinely qualified.

**DoD:** all 19 logical activity identities (INTRO plus 18) are searchable
in the shared gallery, grouped with EN/DE and meaningful edition/target
variants. The 36 full-featured standalone selections remain independently
reachable on both Stage profiles. No duplicate variant key or broken
asset reference. Tests assert the matrix, stable IDs, filtering/search
under both UI locales, asset provenance and digests, availability and
absence of duplicates. Source listings remain editable; compare the
supplier and full-resolution assets to pre-migration digests or document
intentional improvements separately.

## EGallery-02 — Shared selection, routing and state ownership

**Depends on:** EGallery-01. Extend the existing
`chooseCodeExample` / `loadCatalogExample` selection transaction and
`codeExampleBasicProfile` / `resolveCodeExampleTarget` routing. Factor
the necessary Electron loader/session services out of
`loadElectronStarter`; do not call an invisible legacy dropdown.
Select the exact machine, BASIC profile, source language and execution
edition from the chosen card/variant, honoring existing compatibility
filters and explicit confirmation for target or draft replacement.
Preserve existing learner slot, file identity, help/controls,
source-draft and project-save contracts; save/restore exact edition in
SB3 and retained drafts. Edited compiled selections fall back to the
SDL interpreter under existing rules; undo restores the matching
compiled route. Cancel, load failure, stale asynchronous completion,
Stop and profile change must leave the previous document and runtime
owner intact or release the correct owner.

**DoD:** choose and run full SKETCH/PLANETS, compact Wasm INTRO/PIANO,
Z80 INTRO/PIANO and both PicoBB profiles through the shared gallery.
Correct display, colours, controls, sound and learner persistence match
pre-migration behavior. Reopen saved projects, reject stale selection,
test cancellation and missing/corrupt assets, and prove that selecting a
different language or variant never silently replaces edited work.
Unmodified modern editions keep their existing cross-engine learner
transfer and visitor-consent semantics. Wasm capability and Pico media
availability checks are explicit; no silent runtime fallback.

## EGallery-03 — Original 32 KiB Electron route

**Depends on:** EGallery-01/02 and the BASIC II runtime/export stack.
Use the actual Acorn Electron machine and BASIC II profile; inspect the
existing machine catalog before adding a new route. Connect the gallery
to the independently generated numbered listings and UEF export/loader
rather than the modern VDU simulator. Support source editing, standalone
run, INTRO, two-file visits, guided tours and separate project tapes.
Keep ROMs user-provided or separately licensed; no proprietary ROM,
historical cassette software, or unauthorized emulator distribution.
If a compatible ROM/emulator is absent, give a precise setup/download
or export option and do not claim that Run works. No automatically
swapping data cassettes during a continuous tour.

**DoD:** select each of the 38 EN/DE BASIC II editions from the shared
gallery, verify source identity and correct machine, load the appropriate
cassette through the real emulated ROM and run both complete tours.
Exercise saving/loading PIANO, SKETCH and SOLVER with their project
variants, independent cassette CRC and capacity checks, correct key
focus, return to INTRO and Stop. Test missing-ROM/missing-media behavior.
Keep original-machine memory limits and reduced modes clearly labeled,
and keep physical-hardware verification separate from emulator evidence.

## EGallery-04 — Remove duplicate UI and qualify the packaged IDE

**Depends on:** EGallery-01/02; EGallery-03 can land incrementally but
must use the same gallery. Once modern gallery coverage is complete,
delete the dedicated dropdown and its dead labels/selector-specific
dispatch. Retain the necessary per-activity runtime controls (learner
slots, Transfer work, Direct keys, Run/Stop), not a new example selector.
Update DEVELOPMENT.md, ELECTRON-PROFILES.md, ELECTRON-COMPILERS.md,
ELECTRON-MEMORY.md, cassette/project guides and tests to show the single
gallery route; remove obsolete examples-picker instructions. Update
HISTORY.md only when a slice is implemented and its evidence recorded.

**DoD:** the actual packaged browser IDE (not just component fixtures)
shows one Examples Gallery entry point, including at a narrow viewport
and in German. An assertion verifies absence of the old selector.
Both locales cover all supported gallery variants; representative
full-resolution pixel/palette checks, source editing, sound, learner
round trips, full original-machine tours and offline/lazy asset loads
remain green. Extend existing gallery filters/selection handoff,
Code document/runtime ownership and CrispBASIC/Electron tests, reuse
the production Chromium tests and run the relevant hosted CI workflows.
Keep non-Electron BASIC and other-language examples working. Record
optional external ROM tests as optional, not silently counted as
hosted CI successes.

## Delivery and merge policy

Implement as bounded PRs with explicit acceptance evidence, following
the existing coordination lanes and integration ownership. Preserve the
two runtime stacks and their independent checks; combine only through
a reviewed, CI-qualified integration head. Do not mark the roadmap
done or delete the current loading path before the shared gallery works.
Merge only the exact current PR head when all applicable required checks
and relevant hosted workflows have completed successfully (explicitly
inapplicable conditional skips are allowed). Pending, failed, cancelled,
missing or stale required evidence blocks merge. Never bypass branch
protection. For stacked branches use ancestry-preserving merge commits
and land children before parents; recheck every changed parent head.
Conflicts or absent required evidence need resolution, not forced
merges. Docs-only roadmap approval is not implementation qualification.
