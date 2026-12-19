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

Controller screen faces release a physical key through the input route that
received its press. Entering edit mode, switching the input owner, or handing
focus to the Code input form releases held inputs. A Chromium component check
covers Shift, joystick toggling, and mode and session changes.
A saved Controller VGA widget clears the departing machine's picture on Stop
or machine switch. The widget keeps its layout and preserves a newer picture
from another producer. A VPS guest check switched between the shipped 8086 CGA
and VGA graphics ROMs on one saved monitor.
Mirrored Controller monitors can now be removed from Play or Edit. Removing
one detaches only its mirror, exits fullscreen when active, and leaves the
layout change in the undo history. CPC and C64 screen faces use their own
session lifecycle.

The Controller machine screen releases keys and pointer capture when its
page is hidden. Replacing either input route releases that route's state
and preserves any gesture owned by the other route. The screen clears an
invalid frame and paints the next complete frame. Chromium verified all
three behaviours, and the OpenSE BASIC guest still receives keyboard input.

**B4 — The Code profile selector must not offer a route that cannot run.**
The profile list is static; only profiles that need a source target are hidden.
A board therefore offers "BBC BASIC (compiled C99)" with no Run button because
no deployed service can build it (see C1).
Done when: every profile declares its run route, the selector offers it only
when that route is available in this build (endpoint set, toolchain allowed,
target supported), and a table test walks machines × languages asserting
"offered implies runnable".

The C99 and C89 board BASIC profiles now use the same firmware availability
check in Code, its toolbar, and the language and compiler matrices. When a
firmware compiler is absent or disallowed, these profiles are marked as
source export and keep the C download available.

**B5 — Machine × language audit.**
Walking the matrix found: Intel 8086 (DOS bench) runs with no output and no
input in the Controller; Intel 80386 (AT bench) shows "1 has no examples";
micro:bit BASIC asks for a wired circuit with a single supported controller.
Done when: each pair either has a Controller screen and input path, or is not
offered, and the audit is a checked-in table (`docs/generated/…`) whose test
walks every pair.

A saved widget occupying the guest keyboard or screen name no longer blocks
input or overlaps the fallback display. Controller places the actual fallback
widgets clear of the saved layout and removes them on shutdown. The shipped
XT keyboard ROM echoes keys from a fallback widget into CGA memory.

The Machines importer now recognizes DOSBox A-drive images and explicit boot
drives, selects the AT for hard disks with automatic CPU settings, and picks
the 386 DOS services route for standalone executables. It follows guest drive
and directory changes, drops unmounted media and unsupported optical mounts,
and forwards the command tail. Hosted Media Lab paths resolve against the
manifest origin and legacy floppy checksums are verified on launch.
Local HDD, AT firmware, FreeDOS, 68000, XT/floppy library, ELKS, MINIX and
xv6 picks verify the actual read extent and retain their own bytes before
emulation. Boot cancellation preserves its reason even if a pending file
read later fails. The VPS xv6 check saved and reopened the live filesystem.

Fourteen FreeDOS guest launchers now pass cancellation through their program
archives and dependencies, including CWSDPMI, DJGPP and CuteMouse. A cancelled
file read or checksum keeps the original cancellation reason. The shared local
reader gives ZIP extraction the same owned bytes that passed verification.

Saved-machine backups now use the same ID order in memory and IndexedDB.
An invalid numeric field or binary object in configuration metadata is
rejected before it can silently change during JSON serialization. Chromium
verified that an invalid import leaves the existing backup intact after
reloading the app page.

Machine preflight now rejects invalid modes, memory maps, ROM addresses and
byte counts before launch. The boot selector ignores companion files and
checks the declared sizes of downloaded and guest-mounted media. Hosted AT
manifests can declare BIOS and VGA option ROM URLs next to the hardware,
including paths relative to the manifest. The VPS probe booted both declared
ROMs to VGA POST on the 386 emulator.

The Code gallery and loader now agree on the selected destination. A
bundled example uses the confirmed board, while a refused retarget leaves
the source draft intact. Board-only Python aliases stay on their shared
interpreter. Scratch-stage selections reject device-bound source, and the
library preserves ASM variants and resource editions when grouping examples.

Hosted boot images and downloadable DOS guest archives enforce their
declared decoded byte count during transfer. An oversized stream is
cancelled, a truncated image reports its actual size, and cancelling a
launch releases its open response. A live HTTP check booted gzip-compressed
AT and VGA ROMs to 386 VGA POST and confirmed early connection closure for
an oversized response.

The CP/M VDP Controller accepts pasted ASCII source. Serial input is
paced so BBC BASIC finishes processing each carriage return before the
next line arrives. CP/M disk reopen owns the validated file bytes and
checks the import session before booting. Chromium clipboard input drove
the real BBC BASIC guest to print 42, and the saved-disk test reopened
the image and ran a program from it.

Local Spectrum and OpenSE media preserve the selected ROM banks, tape and
snapshot formats, and validated bytes throughout one launch. Hosted OpenSE
ROM transfers stop if they exceed 16 KiB. Emulator tests exercised 48K and
128K tape loads, both snapshot formats, and keyboard input to the pinned
OpenSE BASIC ROM.

**B6 — Z80 assembly for the Amstrad CPC 6128.**
The CPC device offers an offline Z80 ASM profile alongside its BASIC profiles.
The bundled Cowasm worker assembles the listing at `ORG &8000`. Code runs it
on the open CPC 6128 firmware and streams the display to Controller. The Code
examples picker includes **Print on the CPC screen**.
The emulator tests and the production browser check passed. The starter
runs offline from Assemble & Run and the green flag. Stop releases the
Controller screen for each run.

**B7 — micro:bit BASIC profile wording.**
The wired CrispBASIC profile asks for a circuit containing one micro:bit or
micro:bit breakout when the canvas is empty or uses a different controller.
Its preflight leaves the circuit untouched if the required controller is missing.
The standalone micro:bit V2 simulator remains a separate Run action.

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
The built-in CPC and C64 sessions now release their machine and audio when
startup fails. A scheduled frame failure also clears the timer and reports
the original error to Code. Fault tests cover late callbacks after cleanup.
The PC Controller keyboard now wakes on widget input and retries only while
input remains queued. The XT keyboard ROM test exercises wake, echo into CGA
memory, and return to idle. The packaged-app CPU check remains open.
The machine speaker allocates each oscillator when its voice first sounds.
Stop and session replacement invalidate pending polls. A headless Chromium
probe verifies that a Web Audio tone goes silent on Stop and polling ends.
CHIP-8 Controller teardown and instruction traps release guest keys immediately.
Late frame callbacks leave the stopped guest idle. The Pulse Panel verifier
checks teardown with the pinned WebAssembly runtime and ROM.

Controller file exports release temporary browser links and object URLs
when setup or handoff fails. Cancelling Web Share ends the action, while an
unsupported share still falls back to a normal download. A headless Chromium
probe saved the exact disk bytes, verified object URL cleanup, and exercised
the Share cancellation path.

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
The upstream fix landed at `dc97fc9ac5ef`. Brickwright adopts it in [#2710](https://github.com/CrispStrobe/crispwright/pull/2710).

## E. Sibling repositories

**E1 — bw-circuit-ui: the instruments column was one-way.** (closed 2026-12-12)
Two defects in bw-circuit-ui, plus two gates that pin the opposite contract from
what the first reading assumed:
- `rightOpen` started as `!!debuggerOn` and `setRightOpen(false)` in the collapse
  button was the only call in the file, so a collapsed column could never come
  back and a placed KIM-1 sat on the canvas with no reachable panel. The fix is
  an "Expand instruments panel" button (`CircuitDesigner.jsx:2564`).
- The KIM-1 gate pins panel-closed-until-asked:
  `assert.equal(page.locator('[data-kim1-panel]').count(), 0)` right after a
  palette drop, and then it clicks that Expand button. An auto-open on placement,
  selection or trainer load breaks it (1 !== 0) and is reverted in #230.
- "CI sibling pin integrity" refused `ref: ${{ steps.pin.outputs.sha }}` in
  `kim1-circuits.yml`, so the workflow that deliberately measures the pin
  `package.json` records read as a floating ref and the `test` job was red on
  master. #229 counts a step-output ref as a pin when the step constrains the
  value to 40 hex characters from the recorded manifest, and still refuses an
  unanchored step.
State: `test` and `cardiac` pass on bw-circuit-ui master; KIM-1 Circuits is being
verified on 8e389b6. Landed as #226, #229, #230.
Local note: Chromium launch on this Mac fails with `setTypeOfService EINVAL`, so
the browser gates can only be judged in CI — two gate runs here looked like logic
failures when they were environment failures.
Done when: KIM-1 Circuits is green on bw-circuit-ui master, then this item closes.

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
