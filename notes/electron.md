# Electron in Code and the shared Examples library — notes

Detail for the `electron` lane. Open tasks with their definition of done are in
[PLAN.md](../PLAN.md); finished work is in [HISTORY.md](../HISTORY.md). The sections below
were moved here verbatim from the old PLAN.md and ROADMAP.md (ROADMAP.md was removed on
2026-12-15); they are context and evidence, and any status they state is as of their own date.

## Task detail (triage of 2026-12-15)

The fuller wording of the tasks that PLAN.md condenses, as extracted from the
sections below when PLAN.md and ROADMAP.md were restructured.

- Qualify the hosted editor: deployed compiler accepts mixed BASIC/6502 debug requests, cancellation and project replay from the isolated editor.
  *Done when:* a hosted check against the deployed compiler passes all three; original Electron RAM/timing work stays under IDE-08.
- Land the Electron gallery/ports work with green hosted checks on the current head (EGallery-04, CPC 6128 ports).
  *Done when:* exact-head hosted CI is green and the integration is merged. Done; see the verification below.
- EGallery-03 and physical media: check physical timing, sustained play, additional ROM revisions, hardware key scans, and DODGEMS cached comparisons/data on physical media.
  *Done when:* results recorded in docs/ELECTRON-ROM-RUNNER.md / ELECTRON-MOTION-6502.md for each item.
- CPC follow-ups: check other help/editor states and adjacent GRID stamps, monitor German SOLVER gap, speed up initial CLOCK face (~8 emulated s) and check large digits.
  *Done when:* each item has a recorded result in docs/ELECTRON-CPC-LAYOUT.md.
- Repeat full learner-work exchanges and the four 37-load MARSLANDER/DODGEMS tours in BASIC II with private/local ROMs; recheck BIORHYTHMS (date correction, help, calendar, both tours) before making it default.
  *Done when:* all runs pass with pinned ROMs and the BIORHYTHMS default decision is recorded.
- Check the PicoBB terminal on a physical board: both languages, key latency, redraws, note spacing and disconnect recovery.
  *Done when:* physical-board results recorded in docs/ELECTRON-PICO-UART.md.
- Resolve open historical-comparison scoring, controls, timing and teaching questions with new observations.
  *Done when:* each open question in docs/ELECTRON-HISTORICAL.md is answered or explicitly closed.

<!-- moved verbatim from PLAN.md on 2026-12-15 -->
## Electron in Code — 11 December 2026

- [x] **ASM-11c** shares the [Electron debugger](../docs/BBC-BASIC-6502.md#choose-how-to-run-electron) across the offline interpreter and two optional compiled Wasm targets. A single gallery feeds all three. Rewind and restore reproduce the paused CPU and live operand edits.
- [x] **ASM-11e** carries language, visits, clock, cassette and book tours, and both DODGEMS records between activities. The execution copy retains physical source lines.
- [x] **Debug compiled BASIC and 6502 together.** Both Wasm targets support F9 source breakpoints, F10 statement steps, F11 CPU steps, scalar and indexed array reads, operand edits and rewind across USR. [Walk through PIANO](../docs/BBC-BASIC-6502.md#trace-a-piano-note-in-compiled-basic).
- [x] **ASM-11e learner records.** [Starter progress](../docs/BBC-BASIC-6502.md#save-completed-starter-work) carries PIANO, TURTLE, SKETCH, PATTERNS, KEYBOARD and eleven more activity records. Save a separate project copy or transfer a versioned JSON file. Restore does not execute a listing.
- [x] **Qualify transfers locally.** All 152 listing and target combinations passed both ordinary and debug builds. Chromium completed all 19 Expanded activities across both targets and recovered their shared project offline.
- [x] **Preserve the offline editor during project restore.** A missing optional chunk can no longer trigger cache deletion on a worker-controlled page without evidence of a new build. Chromium verified a second offline reload after the origin closed.
- [x] **Trace [MARSLANDER](../docs/BBC-BASIC-6502.md#change-gravity-in-marslander) in the editor.** Follow the English and German listings from a BASIC breakpoint to a 6502 operand edit. Keep the instruction highlighted through checkpoint replay, watch the velocity store and compare both results in BASIC. The production CI build now runs the compiled exercise against the pinned loopback service.
- [ ] **Qualify the hosted editor.** Verify the deployed compiler accepts mixed debug requests, cancellation and project replay from the isolated editor. Keep the [original Electron RAM and timing work](../docs/CODE-IDE-ROADMAP.md#ide-08--runtime-expansion) separate.

<!-- moved verbatim from PLAN.md on 2026-12-15 -->
## Shared Examples library and Electron projects · 11 December 2026

[Integration PR #2668](https://github.com/CrispStrobe/brickwright/pull/2668)
combines the two runtime branches for the [gallery roadmap in #2667](https://github.com/CrispStrobe/brickwright/pull/2667).
Keep the original stacks and review the combined head before merging.

| Work | Implemented in the integration branch | Still open |
| --- | --- | --- |
| EGallery-01 | 19 cards and 372 choices. The 266 modern choices include 38 CPC editions. Of the 106 BASIC II choices, 16 use optional 6502 routines. Both full-resolution interpreters launch editable INTRO with all 18 companions. | Repeat the edited launcher, language switch and all returns when the supplier changes. |
| EGallery-02 | Shared selection transaction, draft and SB3 identity, capability checks, learner isolation | Repeat the full browser and hardware matrix whenever the pinned runtimes change. |
| EGallery-03 | [In-app BASIC II](../docs/ELECTRON-ROM-RUNNER.md) with private ROMs, keyboard, Stop and seven data tapes. UEF export remains available without ROMs. | Check physical timing, sustained play, additional ROM revisions and hardware key scans. |
| EGallery-04 | Removed the separate selector. Packaged browser checks cover EN, DE and narrow screens. | Require green hosted checks for the current head before landing. |

See [profiles and limits](../docs/ELECTRON-PROFILES.md) and
[transferring learner work](../docs/ELECTRON-TRANSFER.md). Keep the gallery
independent of each runtime. A new collection supplies labels, variant
IDs, compatibility and a loader. File exchange belongs to the activity.

### Electron ports and longer sessions · 11 December 2026

| Work | Local result | Next check |
| --- | --- | --- |
| [CPC 6128](../docs/ELECTRON-CPC.md) | All 38 standalone actions, both 18-visit firmware tours and three edited INTRO returns per language in Chromium passed locally. The browser checks cover PIANO sound and mute. | Require hosted checks on the latest head and repeat the tests after firmware changes. |
| [CPC layout and speed](../docs/ELECTRON-CPC-LAYOUT.md) | Reviewed 38 action screens, both TURTLE GRID views and 32 teaching screens. Fixed Home/Pos1 instructions, typing feedback, charts and both PIANO staves. Checked 1,678 fixed row placements. All six longer sessions passed. SKETCH reached 512 marks in both languages. KEYBOARD saves 1,221/1,224 bytes. Weirs takes about 48% fewer emulation slices. | Check other help and editor states and adjacent GRID stamps. Monitor German SOLVER's 471-byte sampled minimum gap. |
| [CPC CLOCK](../docs/ELECTRON-CPC-LAYOUT.md#clock-and-the-midnight-exercise) | Both languages showed 27 consecutive seconds across midnight. The restored dial matched all 16,384 display bytes of a fresh draw at 00:00:11. | Initial face construction still takes about eight emulated seconds. Check large digits separately. |
| [CPC learner work](../docs/ELECTRON-TRANSFER.md) | All seven full tapes passed EN CPC → DE CPC → compact Wasm → live Z80 and both simulated PicoBB profiles. KEYBOARD rolls 730 days in JSON and exports the latest 28. The browser checks downloading a continued score. | Repeat the full exchanges in the BASIC II listings with private ROMs. Edited listings, guided visits and the offline page remain session-only. |
| [PicoBB terminal](../docs/ELECTRON-PICO-UART.md) | Optional Web Serial action uses the computer for graphics, keys and sound. The pinned firmware in rp2040js ran edited INTRO → PIANO → visited INTRO. | On a physical board check both languages, key latency, redraws, note spacing and disconnect recovery. Keep learner files disabled on this route. |
| [BIORHYTHMS](../docs/ELECTRON-WAVE-6502.md) | Opt-in standalone, visit and guided tour. The earlier 6502 wide plot used about 37% fewer frames. All four accelerated listings save 252 bytes. The NMOS plotter passed 8,172 calls and 223,728 points. | Strongest default candidate. Recheck date correction, help, calendar limits and both language tours with the pinned ROMs before switching. |
| [MARSLANDER and DODGEMS](../docs/ELECTRON-MOTION-6502.md#gallery-choices) | Opt-in standalone, visit and guided tour plus DODGEMS project tape. The synthetic NMOS drive tests exercise 148 loads and 46 learner transfers, including all seven formats. All 88 existing source hashes are unchanged. | Repeat the four 37-load tours and the long sessions with local firmware. Keep MARSLANDER optional given its 321-byte minimum sampled gap. Check DODGEMS cached comparisons and data compatibility on physical media. |
| [Historical comparisons](../docs/ELECTRON-HISTORICAL.md) | 109 archived trials cover all 19 entries and 403 checkpoints. Matched 15 displays across reports. Reproduced the 2,952-day exercise on both CPC editions. | Resolve open scoring, controls, timing and teaching questions with new observations. Keep the historical material separate from the new activities. |

<!-- moved verbatim from PLAN.md on 2026-12-15 -->
## Electron Starter — one Code Examples Gallery (approved 2026-12-11)

[EGallery-01–04 roadmap](../docs/ELECTRON-GALLERY-ROADMAP.md): catalogue and
edition variants, shared selection/routing and learner-state ownership,
original Electron BASIC II and cassette integration, removal of the
separate Electron dropdown and packaged-IDE qualification. All editions
must use Code → BAS → Examples Gallery; preserve the full-featured/high-
resolution sources and add machine-specific variants without downgrading
them. Implementation remains open; use exact-head green CI for merging.

## Verification of 19 December 2026

Checked on main `cd11d893e` for the PLAN.md "(verify whether done)" audit.

- EGallery-04 / CPC 6128 ports: #2668 closed on 2026-12-12 with every commit an ancestor of main,
  landed through integration #2687 (`913a5bd68`). #2668's own head had 23 successful and 0 failed
  checks; #2687 itself merged with 3 failed checks, which belong to the other integrated branches.
  Moved to HISTORY.md.
