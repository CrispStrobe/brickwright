# Roadmap: 2026-12-12 — testing feedback, profile matrix, AVR binary64

Written from the integration branch `integrate/all-dec11` (head b68c39b12), which
carries main plus every open Brickwright PR, drafts included: #2665, #2647
(with #2641, #2638), #2648 (with #2646), #2653, #2655, #2668, #2670, #2667,
#2642, #2636 and the LLVM stack #2649 → #2678.

Task IDs are stable; add to the end, never renumber. Every task states a
definition of done that someone else can check by running something.

## A. Ship the integration

**A1 — Land integrate/all-dec11 on main.**
Open the PR (one PR, not fourteen), run the focused suites locally first, then
request the full CI on the PR (`ci:full`) and merge with a merge commit.
Done when: main has the merge, main's CI is green, and each contained PR is
closed with a comment naming the merge commit.

**A2 — Unblock the Vercel production deploy.**
The deploy refuses to publish because no commit in the last 60 on main has a
validated CI run; it is not a code defect.
Done when: a main push run publishes and `brickwright-version.json` names the
new commit.

**A3 — Close the remaining draft PRs against the integration.**
#2643 (importer split) is regenerated with
`scripts/lib/pseudocode-importer-source.mjs` rather than hand-merged; bw-board
#868, Pascuals-BASIC #7 and ack #265 (aarch64, red on DOS Occam) are adopted
when their own CI is green or their defect is fixed.
Done when: no open PR is older than the integration head without a stated
blocker.

**A4 — Free the internal disk.**
After the app is verified, move or delete the duplicated `node_modules` and
`build/` trees of the integration worktree; keep ≥15 GB free.
Done when: `df -h /` shows ≥15 GB available and the app still launches.

## B. Controller and Code defects reported while testing

All nine were reproduced or located against the integration build; three are
regressions of #2647/#2648, one is a missing service (D), the rest are older
than the integration.

**B1 — A program screen must outlive the program.** (#2647 regression)
A CPCBasic or CPC/C64 run mounted its Controller screen and released it in the
same `finally` that ends the run, so a short program (MODE 1 / MOVE / DRAW /
END) was cleared before it was seen. Main now keeps the screen when a frame was
published and closes it only when nothing was drawn (`!frames.latest` in the
CPCBasic route, `closeRetroScreen` on stop); confirm on a packaged build that a
one-second program stays.
Done when: the screen keeps the last frame after the run ends and is released
only by the next run, Stop, or dispose; `verify-code-cpcbasic.mjs` asserts the
frame is still visible one second after `done`.

**B2 — CPCBasic must take keyboard input on the screen face.**
Still open on main: the CPCBasic route mounts the CPC screen face with a frame
channel but no `keyboard:` handlers, and the worker throws on any key (`Direct
CPC keyboard and joystick access is unavailable in this profile`), so `INPUT` /
`INKEY$` can only be answered from the Code tab. The B2 lane is claimed in main
by "Claim CPCBasic Controller input" (fbcb502f), so this needs coordinating
rather than a second implementation.
Done when: the worker accepts key events from the face, `INPUT A$` typed on the
Controller runs to completion, and the Code-tab input line stays as a fallback.

**B3 — A machine screen must not survive a machine switch.**
After removing the ZX screen, a CPC 6128 screen face remained and could not be
removed: the face is re-added by the run path and its red X reaches the widget
editor instead of the remove handler.
Done when: switching machine (or closing the machine's run) removes a screen
face the mirror created; the red X removes a face the user placed, in play and
edit mode; a regression test covers both.

**B4 — The Code profile selector must not offer a route that cannot run.**
The profile list is static; only profiles that need a source target are hidden.
A board therefore offers "BBC BASIC (compiled C99)" with no Run button because
no deployed service can build it (see C1).
Done when: every profile declares its run route, the selector offers it only
when that route is available in this build (endpoint set, toolchain allowed,
target supported), and a table test walks machines × languages asserting
"offered implies runnable".

**B5 — Machine × language audit.**
Walking the matrix found: Intel 8086 (DOS bench) runs with no output and no
input in the Controller; Intel 80386 (AT bench) shows "1 has no examples";
micro:bit BASIC asks for a wired circuit with a single supported controller.
Done when: each pair either has a Controller screen and input path, or is not
offered, and the audit is a checked-in table (`docs/generated/…`) whose test
walks every pair.

**B6 — Z80 assembly for the Amstrad CPC 6128.**
The CPC has CPCBasic, CrispBASIC CPC and Compact CPC, but no assembler route
although bw-board carries a 696-encoding Z80 assembler (#864).
Done when: the CPC device offers a Z80 ASM profile that assembles to a CPC
binary, boots it on the 6128 in Code, and the example gallery has one listing
that runs unchanged.

**B7 — micro:bit BASIC profile wording.**
The profile asks the user to open a wired circuit with one supported
controller, because a board's portable CrispBASIC resolves to its
circuit-host profile (4529c25e8). For a micro:bit BASIC run that is the wrong
model.
Done when: the micro:bit offers its in-app interpreter without requiring a
circuit, or the message names exactly which circuit it needs.

**B8 — The packaged app must idle cool.**
An app instance opened on 2026-12-11 held 152 % CPU for nine hours. The build
from main cbba81fe3 (2026-12-12) does not reproduce it: left on the start
screen it settles at 2.4 % CPU / 92 MB from the external SSD and ~5 % / 107 MB
from `/Applications` on first load. So the report narrows to "a run left
spinning", most likely a program whose worker kept ticking after its panel was
gone.
Done when: a run stopped, closed or replaced by a machine switch leaves no
worker ticking (`top -l 120 -pid <pid>` after Stop), and the start screen
stays under 5 % for ten minutes with the Code tab open.

**B9 — The four Electron workshop shortcut test needs a realistic budget.**
(closed 2026-12-12) `the four workshop shortcuts draw translated headings in the
Code preview` drives eight full lesson selections — gallery mount, listing run,
heading wait — and takes 47 s on an idle machine, so its 60 s cap failed under
build load (seen locally and in CI). Not a routing defect: a debug run showed
every lesson choosing the expected profile and filename. The cap is now 120 s
with the reason recorded beside it.
Done when: the test passes in CI on a loaded runner. ✔ timeout raised.

**B10 — CPC and C64 screen-face browser check.** Closed 2026-12-12.
`scripts/verify-code-cpcbasic.mjs` now reads the Controller canvas or the
inline canvas in an embedding. The packaged headless run checked graphics
before INPUT, all 13 CPCBasic examples, and Code Run, Green Flag, Stop, and
machine switching for the C64 and CrispBASIC CPC. A build that denies machine
images reports a C64 media refusal if the runtime presents one. Bundled C64
ROMs still run with networking blocked.

## C. Compiler routes for Arduino BASIC (stc-compiler)

**C1 — Optional avr-gcc 10+ with 64-bit doubles.**
avr-gcc 5.4.0, which stc-compiler vendors in `avr/`, predates `-mdouble=64`, so
BBC BASIC's C99 output cannot be built for AVR anywhere today.
Routes checked on 2026-08-12:
- Debian packages: dead end, as `scripts/fetch-avr-gcc.sh` already records —
  bullseye ships 5.4.0, bookworm's build needs GLIBC_2.36, trixie's needs newer
  than Vercel's Amazon Linux 2023 (2.34).
- Microchip's `avr8-gnu-toolchain-3.7.0` tarball redirects and answers 403 to
  scripts, with or without a browser User-Agent.
- PlatformIO ships `toolchain-atmelavr 3.70300.220127` (avr-gcc 7.3.0, the first
  with `-mdouble=64`) for `linux_x86_64`, but the registry refuses direct
  downloads ("use PlatformIO Core", 403) and `pio pkg install -g -p` does not
  resolve that name; the supported route is a PlatformIO project, which pulls
  5.4.0 by default.
So the remaining route is the repo's own pattern: build binutils + avr-gcc 13 +
avr-libc in a bullseye Docker stage (as the Cowgol bundle already is) and vendor
`avr64/`, then select it with a request option such as `-mdouble=64`.
Done when: an actual BBC BASIC C99 listing with graphics compiles for
`atmega328p` and `arduino-mega`, the HEX runs in Brickwright's avr8js and prints
the expected output, and `avr64/.provenance` records versions and hashes.

**C2 — Enable the compiled-BASIC AVR route once C1 exists.**
Set `BW_CRISPBASIC_AVR_ENDPOINT` (builds) and `BW_CRISPBASIC_AVR_BOARD_ENDPOINT`
(on-board runs) for desktop, Pages and Vercel.
Done when: the Run button appears for the AVR boards that fit the image, and
B4's matrix test turns the pair from "not offered" to "offered and runs".

**C3 — State the flash budget.**
32 KB on the Uno with printf-float and 64-bit maths is tight; the Mega 2560 is
comfortable.
Done when: the gallery says which AVR boards a compiled listing fits, and the
profile refuses with a named reason instead of a linker error.

## D. Corpus differential (sb3-creator + Brickwright)

**D1 — Tones are unrecordable, so stop failing on them.** (done in
`scripts/oracle-differential.mjs` on the integration branch)
A TONE pin reaches the device recorder as raw edges; the referee's tone list can
never agree.
Done when: such a program is skipped with a stated reason, like PWM. ✔ done.

**D2 — Window edges must not turn WHEN into WHAT.** (done, same file)
The device runs late, so its n-th edge on a pin can fall past the horizon; the
comparison now keeps the device's first n level changes per pin and ignores its
t=0 reset level.
Done when: 05-counter and 09-relay-clicker agree. ✔ done.

**D3 — 74HC595 clock phase.** The original Nano and Pico differential each
reported an extra falling clock edge in the reference at 2300 ms.
[sb3-creator #304](https://github.com/CrispStrobe/sb3-creator/pull/304) makes the
reference trace follow the generated driver: clock low, present data, clock
high, then latch high after the eighth bit. The VPS differential now passes
with 501 pin events on each emulator. Two-byte tests cover both polarities.
The upstream fix still needs to land and be adopted with the sb3-creator pin.

## E. Sibling repositories

**E1 — bw-circuit-ui: the instruments column could not be reopened.**
Cause found 2026-12-12 and fixed in bw-circuit-ui #226 (merged a394ca6): the
designer's `rightOpen` started as `!!debuggerOn` and the collapse button's
`setRightOpen(false)` was the *only* call in the file, so the instruments column
was one-way. A KIM-1 (or CARDIAC, Microtronic, CP1) placed from the palette drew
its part on the canvas and no panel could ever appear — the gate's
`[data-kim1-panel]` timeout. Placing or selecting a trainer now opens the
column, which is what test/run-keeps-instruments-closed.test.js already
described ("panels that need it still open it when they appear").
Still open in bw-circuit-ui, with evidence:
- `verify-cardiac.mjs` now fails later, at `[data-cardiac-panel]` in its
  two-machine section (the panel is simply not on screen), and its `.first()`
  panel for the earlier section is the *code* variant, which carries no
  "Open wired I/O example" button — that gate needs the same "open the column"
  step for both sections.
- `verify-kim1.mjs` reaches the designer panel and stops waiting for that same
  wired-example button, so the button is only rendered by the full/designer
  variant, not by whichever panel the gate picks first.
- Both gates still hardcode `[data-…-panel="one"]` in their later sections; that
  id is real for the two-machine demo circuit, so it is not the bug — but the
  cardiac gate's `.first()` picking a code-variant panel is.
- bw-circuit-ui's own CI is red on master independently of this: `ngspice:
  command not found` in the "test" job and "all workflow files reject new
  unpinned checkout or raw clone sites".
Done when: both browser gates open the instruments column before looking for a
trainer panel (and read the designer panel, not the code variant), the cardiac
and KIM-1 jobs are green in CI, and a regression test covers "place from palette
→ panel visible".

**E2 — bw-board #868.** i80386 SingleStepTests remainder (draft).
Done when its own CI is green and the pin is moved with it.

**E3 — ack #265.** aarch64 single-step (draft), red on `msdos386 dos-protocol`
in the DOS Occam step, not reproducible off DOSBox-X.
Done when the author's fix lands or the shared libc stdio change is bisected.

**E4 — Pascuals-BASIC #7.** More C64 entry points (draft, explicitly
"not fully verified"). Done when its rounds run against the c64-basic and
asm6502 corpora with no regressions.

## F. Housekeeping

**F1 — Repaired git object store.** The shared Brickwright object store
(lite-work/.git) names a missing object in its commit graph; a plain
`git fetch --refetch` in the main clone fixes it.
Done when `git fsck --connectivity-only` is clean in the main clone.

**F2 — Stale local processes.** A `node --test` from 2026-12-09 and three
Chrome renderers each above 90 % CPU are still running; they also trip the
GUI build's load gate.
Done when the machine idles under one CPU's worth of load per core before a
build.

## Recorded reports

The nine raw reports from the testing session are kept verbatim in
`/Volumes/PortableSSD/mac-offload/build/bw-ui-bugs.md` (machine-local, not
committed), each mapped to B1–B7, C1–C3 or D1–D3 above.
