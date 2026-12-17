# Building and running the IDE

CrispBASIC supports an interpreter-backed SDLIDE package and a separate
native compiled route for SDLIDE and TouchIDE. Choose the interpreter
package to run the original SDLIDE program, or the compiled build to run
the editors as native code against the pinned BBCSDL SDL host.

| Route | Verified behavior |
| --- | --- |
| Interpreter-backed SDLIDE | Linux x64 recorded 13 directory and 16 relocated-package checks, including open, edit, exact save, Run, return, quit and uninstrumented reopen/run. [PR #79](https://github.com/CrispStrobe/crispbasic/pull/79) |
| Compiled SDLIDE and TouchIDE on Linux x64 | Both editors edited, saved and ran the fixture headlessly. The saves matched the expected 233 bytes and TouchIDE created the 107-byte starter file. [Linux replay](../validation/ide-runtime-qualification-20261205/linux-combined-replay.json) |
| Compiled SDLIDE and TouchIDE on Linux ARM64 | The relocated archive and both launchers passed headless checks. Both editors saved, reopened, edited again, ran and exited. TouchIDE also created a new file. [Linux ARM64 results](https://github.com/CrispStrobe/crispbasic/actions/runs/48937098662) |
| Compiled SDLIDE and TouchIDE on macOS arm64 | Both editors build as ad-hoc signed Finder previews with the opt-in reference fonts. Local headless checks cover edit, save and Run in both editors, SDLIDE breakpoints and stepping, readable menus in light and dark mode, the PRINT tooltip and TouchIDE file operations. [Build and verification](../validation/ide-e2e-20261204/README.md#finder-previews-on-macos) |
| Compiled SDLIDE and TouchIDE on Windows x64 and ARM64 | Relocated portable executables pass SDLIDE chooser, save, Run, light and dark menu rendering, PRINT tooltip, breakpoint and stepping checks, plus TouchIDE tap-to-Run and new-file creation. The same runs exercise standalone compiled graphics, timer progress and Escape during renderer reply publication. The six SDLIDE menu medians with the hidden native Windows SDL driver ranged from 9–14 ms on x64 and 8–10 ms on ARM64. [x64 CI](https://github.com/CrispStrobe/crispbasic/actions/runs/47857077336) · [ARM64 CI](https://github.com/CrispStrobe/crispbasic/actions/runs/47857084595) |
| Web | Both WASM targets build both editors. Headless Chromium replay verified editing, saving, reopening, and running in TouchIDE. SDLIDE passed a headless edit, save, reopen, Backspace and F9 replay with exact saved tokenized bytes. [Build flags and remaining browser checks](ide-compiler-roadmap.md#full-browser-builds) |

Versioned releases build and check packages for macOS, Linux and Windows on
x64 and ARM64. macOS previews are ad-hoc signed and target macOS 15.
Linux and Windows archives contain both launchers and shared resources.
Windows creates a separate workspace and preferences directory per editor
under `%LOCALAPPDATA%/CrispBASIC IDE Preview`. The preview ZIPs do not include
Windows Authenticode signatures or Apple notarization.

For the macOS compiled previews, follow the linked build sequence with
`--readable-menus`. The two native SDL test commands default to the dummy
video driver on macOS. Their command lines and the IDE interaction probes
are listed in the [headless reproduction steps](../validation/ide-e2e-20261204/README.md#reproduce).

The [source lock](../ide/upstream.lock.json) identifies SDLIDE and TouchIDE at
BBCSDL commit `6c302988ee2a08c5f9a65fa3eb8e76bcacc6079f`. It is an audit inventory
of those two source files, **not an IDE distribution manifest**. Brickwright's
Code editor is a separate consumer; its build and packaging belong to
[Brickwright](../BRICKWRIGHT.md).

## 0.1.0-dev.11 Linux ARM64 candidate

The [ARM64 run](https://github.com/CrispStrobe/crispbasic/actions/runs/48937098662)
verified commit `3731d1eaf146c52803a83ef43c84b3da24c58f9e` with the dummy
display. Both editors wrote the same 233-byte file. A fresh process in
each editor opened those bytes and saved the same 246-byte second edit.
All four runs produced the pinned child screenshot and exited normally.
SDLIDE accepted input after 0.96–0.97 s. Its two Run menu samples took
75 ms and 79 ms. TouchIDE accepted input after 0.35–0.36 s. These
measurements cover the headless renderer on the hosted runner.
Each SDLIDE menu sample made ten renderer memory reads (operation 51,
21–23 ms combined), eight SYS requests (operation 22, 16–17 ms combined),
and one event poll (operation 24, under 2 ms). Profile the memory and SYS
calls against the interpreter when repeating the menu check on a desktop.

### Linux ARM64 mailbox comparison

The [ARM64 comparison](https://github.com/CrispStrobe/crispbasic/actions/runs/48952177858)
used the verified dev.11 archive and changed only the candidate's renderer
provider. Each Run menu made ten memory reads across eight distinct ranges.
One range was read three times. The candidate kept those reads in order,
using the Linux file notification to wake as soon as the renderer published
its reply. Sequence validation and the polling fallback still guard delivery.

| SDLIDE headless probe | Dev.11 provider | Candidate provider |
| --- | ---: | ---: |
| Input ready, two runs | 930 ms, 977 ms | 695 ms, 694 ms |
| Run menu, two runs | 92 ms, 72 ms | 47 ms, 55 ms |
| Ten renderer memory reads | 19 ms, 18 ms | 12 ms, 15 ms |
| Eight SYS requests | 19 ms, 17 ms | 9 ms, 10 ms |

Both providers saved the same 233-byte file and produced the pinned child
bitmap. The candidate reopened it under Xvfb, saved the 246-byte second
edit, ran it and exited. The seven native renderer and event checks passed.
The interpreter-backed edition completed the X11 menu and Run probe with
a 24 ms warm menu median.

The [fresh-window X11 comparison](https://github.com/CrispStrobe/crispbasic/actions/runs/48961153357)
measured the first Run-menu opening in each editor instance on the same
Ubuntu ARM64 runner with Xvfb.

| SDLIDE route | Visible Run-menu opening |
| --- | ---: |
| Dev.11 compiled launcher | 126 ms |
| Compiled launcher with reply notifications | 91 ms, 105 ms |
| Pinned interpreter | 25 ms, 28 ms |

All three captured compiled menus had identical pixels in the menu region.
One dev.11 launch, one candidate launch and both interpreter launches
produced the pinned child bitmap and exited cleanly. The second candidate
opened its menu but timed out waiting for the child bitmap after the injected
Run shortcut. An X11 window lookup error stopped the second dev.11 sample
before timing. The samples establish visible menu equivalence for these
fixtures. Repeatable desktop Run and physical-display timing remain open.

### Linux x64 Run input and request trace

The [diagnostic launcher and probe](https://github.com/CrispStrobe/crispbasic/tree/f96221da/validation/ide-e2e-20261204)
ran sequentially in Xvfb on Ubuntu 24.04 x86-64 on a VPS. Both packages used
the public dev.11 editor and runtime, with the current renderer provider in
the candidate package. The launcher recorded renderer calls and responses
while the probe sent X11 input and checked the child's files.

| Provider | Click **Run Program** | Run-menu mnemonic **R** |
| --- | ---: | ---: |
| Dev.11 | 2 of 3, including one retry | 2 of 2 |
| Current | 2 of 2 | 2 of 2 |

Each successful run recorded the mouse-down event or `INKEY(4)` returning
114, a successful `*RUN` reply, the child's startup marker and the pinned
child bitmap. All eight successful samples captured identical menu pixels.
The failed dev.11 attempt received no mouse-down event for the initial
menu-opening click and never reached Run.

Candidate menu samples took 201–515 ms on this VPS. Ten or eleven renderer
memory reads totalled 34–133 ms and eight SYS requests totalled 45–86 ms.
One memory range was read three times in each sample. SYS included three
text-width calls taking 26–34 ms combined, two allocations and two frees.
The data supports profiling repeated font-height reads and text measurement
with their existing renderer ordering preserved.

One candidate mnemonic sample delivered the key promptly and spent 2.15 s
between acceptance and issuing `*RUN`. During that interval the editor made
59 renderer memory reads, 60 writes and 46 VDU batches. The child startup
marker appeared 429 ms after the successful `*RUN` reply. Profile the work
before launch alongside the menu drawing when measuring Run latency.

### Linux x64 in-process IDE preview

The local in-process build can load the compiled editors in the pinned
Linux SDL runtime. The compiled worker uses the same dispatcher as the
macOS and Windows previews. The published Linux archive uses the
separate-process launcher.

On the VPS, with the same generated SDLIDE C and the same staged SDL
runtime, the two dummy-display edit-and-run probes measured 30 and 41 ms
from synthetic input to the first menu poll on the in-process route.
The separate-process route measured 334 and 470 ms. The two build scripts
use their usual optimization flags. Both routes saved the same 233-byte
edit and reproduced the reference child bitmap. In-process TouchIDE also
saved that edit, reproduced the child bitmap through CHAIN and created
the expected starter file in a separate trial.

With the uninstrumented dispatcher under Xvfb, the visible Run menu
appeared in 49 ms for the mouse trial and 73 ms for the keyboard trial.
Both matched the pinned menu pixels and child bitmap, and SDLIDE exited
cleanly. The first X11 attempt timed out at menu detection. The repeat
waited longer for the editor and watched the menu area below the toolbar.

The opt-in Linux archive was extracted and exercised again from a path
with spaces. Both packaged editors saved the same 233-byte edit and ran
the fixture. A fresh SDLIDE launch reopened the exact save and produced
the same child bitmap. The launcher stopped its runtime and removed the
private session directory when it received SIGTERM.

Both Linux SDLIDE launchers accept one document path. In Xvfb, the
in-process and separate-renderer packages opened tokenized `.bbc` and
text `.bas` fixtures using relative paths with spaces. Run wrote the
marker and reference bitmap beside the selected program and preserved
the original document bytes. The final Run-menu trials matched the
pinned menu pixels and exited cleanly.

On Linux, plain **Run Program** in the in-process preview now starts the
child interpreter directly and reports an error if the OS cannot execute
it. The previous package silently accepted an executable file with an
invalid format. In the relocated-package recovery probe, SDLIDE showed
the error, saved a 233-byte edit after the alert was dismissed, and ran
the edited fixture after the original interpreter was restored. The
child bitmap matched the reference. An X11 trial also ran a text BASIC
document passed to the launcher from a path with spaces and verified
that SDLIDE reaped the child while the editor stayed open.

The headless recovery probe now waits for the error dialog's input loop
before dismissing it. It checks the saved file's size before restoring
the interpreter and compares the full edit and child bitmap after Run.
The updated probe passed twice on Linux x64 and once on the retained
macOS arm64 app using SDL's dummy display.

Two debugger trials on the relocated Linux x64 package reached a
breakpoint, stepped into and over code, stopped, then ran again and
matched the reference child bitmap. The SDLIDE UI probe also verified
the PRINT tooltip, readable File and Run menus in both themes, the File
focus outline and the dimmed Save icon. TouchIDE completed rename, copy,
paste, delete and new folder operations. These probes used SDL's dummy
video driver. An X11 trial then set the breakpoint through the Run menu,
stepped into and over code by keyboard, verified that Stop ended the
debugged process, and reran the fixture. The menu action replaced an
initial synthetic Ctrl+B chord that did not reliably set the breakpoint.
The dummy-display debugger replay now uses the same Run-menu action.
Its result includes the position of the breakpoint record in the child
program when that file was observed. A position of zero means SDLIDE
generated the child program without a breakpoint.

### Linux ARM64 in-process IDE preview

The [native ARM64 runner replay](https://github.com/CrispStrobe/crispbasic/actions/runs/49082952565)
built both compiled editors from `4d229ebf` on Ubuntu 24.04 ARM64. It
verified the archive, extracted it under a path with spaces and ran the
packaged editors with SDL's dummy driver. The downloaded archive matched
SHA-256 `89bfc9949819160188170bf7aaec67b1be5c10f225dd0ed297150b28451daccc`.

SDLIDE displayed the expected missing-interpreter alert, saved the
233-byte edit and ran it after the interpreter was restored. The debugger
hit a breakpoint, stepped into and over, stopped the child and ran it
again. TouchIDE saved the same edit and returned status 7 after CHAIN.
All three runs matched the reference child bitmap. The Run-menu screenshot
showed readable active and disabled commands. One headless Run-menu
measurement was 4.6 ms. Physical desktop input and display timing remain
open.

The VPS cross-built the SDL runtime and both editor shared libraries
from `8367cc0e` for AArch64, then packaged them with ARM64 Node 22 under
QEMU user-mode emulation. The archive passed checksum verification and
both launchers ran from an extracted path with spaces using SDL's dummy
display.
Both editors saved the same 233-byte edit and matched the reference
child bitmap. SDLIDE completed Run and exited with status 0. TouchIDE
completed CHAIN and returned the fixture's exit status 7.

SDLIDE's light and dark File and Run menus passed the colour checks.
The File menu focus outline, dimmed Save icon and PRINT tooltip also
passed. TouchIDE completed rename, copy, paste, delete and new folder
operations.

The original ARM64 debugger reached a breakpoint and stalled on Step Into.
Applying the existing ARM64 desktop debugger callback fixes to the Linux
preview made Step Into, Step Over, Stop and Run pass in one emulated
trial. A later replay missed the breakpoint under VPS load. The preview
receipt records the packaged module's digest. Linux verification now
cleans up detached renderer processes on timeout.

The Run-menu replay completed twice in the relocated ARM64 package
under QEMU. Both runs found the breakpoint record in the child program,
stepped into and over code, stopped, then reran the fixture and matched
the reference bitmap. The opt-in Linux ARM64 workflow now includes this
probe in the same job as save and Run recovery.

QEMU user-mode emulation returned success from `posix_spawn` for an
invalid interpreter and exited the child with status 127. This prevented
SDLIDE from seeing the launch error. The same invalid executable
returned `ENOEXEC` from `posix_spawn` inside a headless ARM64 system VM
booting Ubuntu's Linux 6.8 kernel.

The packaged bridge also returned `ENOEXEC` in the VM. After a test
interpreter was restored, the bridge launched it with the original
document path, including spaces, and the child exited successfully.
SDLIDE displayed the expected error dialog during the relocated-package
replay. With the updated modal-input check, the VM captured the dialog
frame before timing out. The document still contained its original
218 bytes at that timeout.

A subsequent system VM replay recorded the error dialog and its
dismissal, saved the 233-byte edit, restored the interpreter, and ran
the fixture. The saved program and child bitmap matched the reference
hashes. The raw VDU stream and captured dialog both showed the expected
launch error. The repeat run checked the diagnostic as printable text,
matched both hashes again, and recorded a clean SDLIDE launcher exit.

### Reopening compiled SDLIDE menus

The compiled preview reuses the printable ASCII widths for its bundled
default menu font while the current cell height matches. The first menu
still measures the font. A custom face uses the live measurements on
every opening.

Headless X11 tests on Linux x64 opened the Run menu twice per editor.
Before saving the pixels behind the menu, the second open made three
renderer requests with the bundled-font cache, down from 16. Each first
opening and both openings with a custom font still measured the table.
The visible second opening took 217–241 ms with the cache and 370–442 ms
in the two baseline trials. All five completed trials matched the
menu pixels on both openings and the child bitmap after Run. An initial
baseline trial delivered Escape but timed out comparing the whole
closed-menu crop. Waiting for the restored menu area passed on retry.

### Compiled SDLIDE status-bar measurement

The compiled preview now measures the four ASCII status fields with one
graphics font table per redraw. The renderer uses the same glyph advances
as VDU printing. The existing measurement routine is the fallback when
that table is unavailable.

The [X11 probe](https://github.com/CrispStrobe/crispbasic/blob/5b6469f3/validation/ide-e2e-20261204/verify-linux-menu.py)
waited for the visible Run-menu hint before sending the mnemonic, forcing
both builds to restore the neutral status bar. In that paired Linux x64 VPS
test, from accepted input to the start of `*RUN`:

| Measurement | Release editor | Rebuilt editor |
| --- | ---: | ---: |
| Elapsed time | 709 ms | 273 ms |
| Renderer requests | 186 | 68 |
| Renderer memory writes | 56 | 1 |
| Caret queries | 24 | 0 |

Eight successful keyboard and click trials across the two builds matched
the menu pixels, the status-bar pixels before and after Run, and the pinned
child bitmap. Two initial click trials captured a toolbar change before
the menu appeared. Both passed on retry when the probe waited for the
complete expected menu. The comparison used Xvfb on the VPS.

The compiled editor also reuses the active menu's font measurements when
restoring the neutral status bar. Each redraw reads the glyph height once.
Two warning-free Linux x64 builds, using the same pipe launcher and renderer,
were compared under Xvfb. The interval ends at the first `*DISPLAY` request
that restores the area behind the menu.

| From accepted Run input to menu restoration | Before | With reuse |
| --- | ---: | ---: |
| Keyboard requests | 48 | 18 |
| Keyboard elapsed time | 467 ms | 203 ms |
| Mouse requests | 57 | 27 |
| Mouse elapsed time | 947 ms | 370 ms |

Both routes dropped 14 renderer memory reads and six SYS requests in that
interval. Each route ran once per build. All four runs matched the menu,
status-bar and child bitmap images, and exited cleanly. The time from input to
child dispatch varied with the work after menu restoration.

### Compiled SDLIDE toolbar hover

The toolbar now reads the window height once per redraw and uses that
height for the background, buttons and focus outline. The top-level menus
keep their original label pixels inside the outline. The previous fill
covered the active label in the compiled Linux preview.

Headless X11 captures confirmed that the Run label stayed visible on hover
in light mode at 960 × 600 and after resizing to 1024 × 648, and in dark
mode at 960 × 600. In both light-mode comparisons the full interval from
pointer movement to the visible outline contained 14 window-height reads
before the change and three afterward, including the surrounding input and
hit-testing work. Each candidate trial ran the fixture once and matched
its reference bitmap.

### Disabled toolbar icons on Linux

The Linux software renderer now applies logical GCOL operations to the
pixels already in a filled rectangle. SDLIDE uses those operations to dim
disabled toolbar icons. With the released runtime, Save, Cut and Paste
appeared as solid rectangles in both themes. Headless X11 captures from the
same compiled editor showed the three dimmed glyphs with the rebuilt
runtime. All four runs launched the fixture and matched its reference
bitmap. The native VDU regression also confirmed clipped OR and AND
rectangle fills against known pixel values.

### Compiled SDLIDE on X11

The Linux x64 package rendered all six menus in both themes at
960 × 600 under Xvfb. Completed baseline runs had per-menu medians of
44–137 ms from mouse-down to the observed menu frame. A short synthetic
press sometimes needed a retry. The saved menu captures were readable in
both themes, including inactive commands and toolbar glyphs.

The portable in-process preview now defaults to the native X11
framebuffer when using SDL's software renderer. An explicit
`SDL_FRAMEBUFFER_ACCELERATION` setting takes precedence. The launcher
also passes the setting to the child interpreter. [SDL2 framebuffer hint](https://wiki.libsdl.org/SDL2/SDL_HINT_FRAMEBUFFER_ACCELERATION)

In an alternating Xvfb run with the same packaged interpreter and fixture,
renderer creation took 147 ms and 442 ms with SDL's default framebuffer
selection and 0.27 ms in both trials with the native framebuffer.
All four trials matched the reference child bitmap and returned the
fixture's exit status 7. These timings cover renderer creation on the
VPS.

With the original and updated launchers alternated in one Xvfb session,
Run reached the child's startup marker in 338–512 ms with the original
launcher and 148–162 ms with the updated launcher. All four editors
exited cleanly and matched the reference child bitmap. A full X11
menu replay with the updated launcher matched all 12 menu crops from
the original launcher's light and dark captures. The explicit override
and the dummy-display Run recovery also passed.

The recovered X11 probe from `work/linux-ide-latency-20261212` ran seven
fresh Xvfb windows on the VPS. Each run matched the child bitmap and
exited cleanly. The in-process click and keyboard trials also matched
the Run menu crop byte for byte. The hint capture showed the expected
Run help text.

| SDLIDE path | Input | Menu visible | Action to child marker |
|---|---|---:|---:|
| In-process preview | Click, two samples | 52–53 ms | 243–252 ms |
| In-process preview | Menu mnemonic | 62 ms | 188 ms |
| Pinned SDLIDE source | Click | 65 ms | 424 ms |
| Separate renderer with request tracing | Click, two samples | 418–535 ms | 1,134–1,144 ms |
| Separate renderer | Menu mnemonic | 417 ms | 830 ms |

The separate-renderer traces recorded 22–23 memory reads in the menu
interval, including 11–12 reads at one range. Both traces recorded a
successful `*RUN` request. The in-process, interpreted and separate-renderer trials
used their respective retained packages. [X11 probe instructions](../validation/ide-e2e-20261204/README.md)

The Linux dummy-display menu probe now flushes the first listing for
the readiness check and supplies the synthetic pointer position.
It completed all 30 menu samples and exited cleanly.

### Compiled TouchIDE on X11

The same Linux x64 package was extracted under a path with spaces and
run under Xvfb. Switching between the original and updated launchers
kept the compiled editor and runtime fixed. Two taps on the fixture with
each launcher preserved the source file, ran it through CHAIN in the
same interpreter, matched the reference bitmap, and returned status 7.
The updated launcher used SDL's native X11 framebuffer. TouchIDE's
right-click file menu also ran the fixture through **Open**.

The fixture marker appeared 471–478 ms after releasing the tap with
the updated launcher and 494–517 ms with the original launcher. The
file-list startup measurements overlapped. TouchIDE draws a selection
highlight and waits 25 centiseconds before leaving its file menu. These
trials qualify the X11 renderer change for TouchIDE's file workflows.
With SDL's dummy driver, the updated package saved and reopened the
exact 233-byte edit, ran it by tapping the file entry, and passed the
rename, copy, paste, delete and new-folder checks.

### Compiled IDEs on Wayland

The relocated Linux x64 package ran under headless Weston 13 on the VPS
with Pixman for the compositor and Mesa llvmpipe for the clients. The
SDLIDE UI probe used a 960 × 600 output. It checked the File and Run
menus in both themes, the focus outline, the disabled Save icon and the
PRINT tooltip.

At 640 × 500, both editors saved the exact 233-byte edit and matched the
reference child bitmap. SDLIDE exited with status 0 after Run, and
TouchIDE returned the fixture's status 7 after CHAIN. A startup trace
confirmed that SDLIDE, its Run child and TouchIDE all used the native
Wayland driver with `SDL_FRAMEBUFFER_ACCELERATION` unset. Input was
injected through SDL during these headless checks.

The Wayland recovery probe chose Run from the SDLIDE menu, checked the
missing-interpreter alert, saved the edit, restored the interpreter and
retried with F9. The recovered Run matched the reference child bitmap.
TouchIDE also passed rename, copy, delete, paste and new folder checks
under Wayland. A fresh Weston instance reopened the saved TouchIDE
program byte for byte and reproduced its CHAIN output and exit status.

On Ubuntu 24.04 x64, a separate replay used Weston 13's X11 backend
inside a private Xvfb display. XTEST sent mouse and keyboard events to
Weston, which delivered them to the unmodified packaged apps as Wayland
input. The apps ran with `SDL_VIDEODRIVER=wayland` and no `DISPLAY`.
The archive SHA-256 was
`98b6fbebb9ef4996022e28a470e1b039bf6470fb8b4fbd6d109e01bd470f73d6`.

SDLIDE ran the fixture by clicking **Run Program**, then again with F9.
Both child processes exited and were reaped before the editor exited
through **File → Exit**. TouchIDE opened the fixture by clicking
`hello.bbc` and returned status 7 after CHAIN. All three 640 × 500
program captures matched the reference bitmap. The Run and File menus
were readable in screenshots of the compositor output. In a separate
960 × 600 SDLIDE trial the compositor sized the child to that output,
so its capture had different dimensions.

### Compiled SDLIDE Run dispatch

When the Run command is queued, the compiled editor defers its periodic
input update and listing repaint until the main loop dispatches the command.
The repaint remains pending. In headless Linux x64 trials, the following
counts cover the interval from menu restoration to
`*RUN`.

| Input | Previous renderer requests | With dispatch priority |
| --- | ---: | ---: |
| Mouse | 70, 109, 13 | 12, 31, 18 |
| Keyboard | 15, 11 | 11, 13 |

Two of the previous mouse runs issued refresh requests and checked the
clipboard before dispatch. All three new mouse runs dispatched without
either. Mouse dispatch after menu restoration took 428, 895 and 66 ms
before the change and 63, 304 and 115 ms with it. Keyboard timings varied.
Each trial issued exactly one successful `*RUN` and matched the pinned
menu and child bitmap. One status-bar capture overlapped the child window.
Both builds matched the neutral status bar when the probe waited for that
window to close.

### Compiled preview path requests

The desktop preview launcher now passes through the renderer's support for
60-byte host text replies. This applies to the launcher's preferences and
temporary directories as well as paths supplied by the renderer. The launcher
also accepts the older 8-byte requests.

On Linux x64 under Xvfb, the same dev.11 SDLIDE binary ran once per input
method with each launcher. Host text requests fell from 740–745 to 208–216
per run. From accepted Run input to dispatch of `*RUN`, they fell from
20 to 7 for the keyboard and from 24 to 5 for a click. Dispatch took
602 and 654 ms for the keyboard and 800 and 589 ms for a click, respectively.
The four trials establish the reduction in requests. They showed mixed
elapsed-time results. All four produced identical menu and status-bar images,
ran the child from the expected workspace and matched the pinned child bitmap.

## 0.1.0-dev.10 package verification

The [tagged build](https://github.com/CrispStrobe/crispbasic/actions/runs/47990603561)
produced both editors for all six desktop targets. The packaged fixtures ran
from paths with spaces. Linux x64 and ARM64 preserved the same 233-byte
edit in both editors and produced matching child output. Their SDLIDE Run
menu took 67 ms and 103 ms respectively in the dummy display probe. Windows
hidden native-window menu medians ranged from 9–11 ms on x64 and 8–9 ms on
ARM64.

The Apple silicon ZIPs were also downloaded and checked locally. SDLIDE
saved and reopened a file before running it, and TouchIDE reopened that
saved file. Both produced the same child screenshot. SDLIDE passed File
and Run menu contrast checks in light and dark mode and opened through
macOS Launch Services. Hidden Cocoa medians ranged from 37–54 ms in that
session. The Linux timing is a single Run-menu sample. The macOS and
Windows medians cover all six menus and use five samples per menu.

## Native host and interpreter-backed package formats

The [SDL target catalog](../scripts/sdl-native-targets.mjs) and
[platform guide](../PLATFORM-SUPPORT.md) define these routes. The package formats
describe the generic SDL application bundler. The compiled IDE preview checks
listed above cover a separate build and packaging route.

| Target | Graphical host and application format | IDE-specific evidence or next gate |
| --- | --- | --- |
| `linux-x64` | ELF host; self-extracting application | Fresh local host build; 13 recorded directory checks and 16 relocated-package checks for unchanged SDLIDE open/edit/save/run/return/quit and uninstrumented saved-file reopen/run, with package resource-lifetime and cleanup checks. Native window-manager behavior, file menus, debugger and add-ins remain separate. |
| `linux-arm64` | AArch64 ELF; self-extracting application | Existing native SDL application gate; the new relocated IDE startup/clean-quit test is selected here. Current candidate execution and broader GUI qualification remain separate. |
| `linux-armv7` | ARMv7 hard-float ELF; SDL audio requires NEON | Existing QEMU execution gate also selects the new relocated IDE startup/clean-quit test. Current candidate execution, full GUI and physical-device evidence remain separate. |
| `macos-arm64` | ARM64 Mach-O; `.app.zip` | M1/native ARM64 route; package code now puts IDE libraries/examples in Resources and retains a link to the signed runtime in MacOS. Native sealing/archive verification of this layout and installed IDE GUI execution remain required. |
| `macos-x64` | Intel Mach-O; `.app.zip` | The same package layout is implemented for Intel; native signing, relocation and IDE interaction require their own execution evidence. |
| `windows-x64` | x64 PE; self-extracting `.exe` | Original-entry packaging and child Job Object lifetime are implemented; native Windows package execution, job membership/termination and IDE GUI qualification remain required. |
| `windows-arm64` | ARM64 PE; self-extracting `.exe` | Native LLVM-MinGW runtime route and the same package implementation; ARM64 execution must qualify the new launcher, child-job lifetime and installed IDE workflow. |
| `web` | Full SDL WASM runtime and an isolated HTML application | Existing graphical runtime/browser gates; no full SDLIDE/TouchIDE browser qualification from these checks. |

Linux/macOS/Windows native host support does not establish a native Android or
iOS IDE package. This repository has no native Android/iOS IDE build recipe.
Browser execution on those devices, actual Safari, signing and store delivery
also need their own evidence. The browser host uses a virtual filesystem and
its supported SYS wrappers; it cannot inherit the native IDE's process/native
library assumptions. See [SDL-WEB.md](../SDL-WEB.md).

## Build the native host

Install the prerequisites in [SDL-BUNDLING.md](../SDL-BUNDLING.md), then run:

```sh
npm run build:sdl:native
```

The default follows the native Node host and writes
`.build/sdl/native/<target>/runtime`. Linux needs matching SDL2, SDL2_ttf and
SDL2_net development/runtime packages, GCC and NASM on x64. macOS and Windows
use the desktop builder with pinned static dependency sources, CMake and Ninja.
The macOS route needs Apple's command-line tools; Windows x64 needs MinGW GCC,
and Windows ARM64 uses the pinned LLVM-MinGW toolchain.

On an M1 Mac, use native ARM64 Node and tools so the default is `macos-arm64`.
An Intel process under emulation selects a different host target. These are
separate architecture builds, not a universal macOS binary.

The public entry also supports the existing Linux-to-Windows cross-builds:

```sh
CRISP_BASIC_TARGET=windows-x64 CC=x86_64-w64-mingw32-gcc npm run build:sdl:native
CRISP_BASIC_TARGET=windows-arm64 CC=/path/to/aarch64-w64-mingw32-clang npm run build:sdl:native
```

The selected toolchain and its required sibling tools must exist. Missing `CC`
and unsupported cross-host requests fail before acquisition. A successful cross
build still needs execution on its Windows target.

## Stage and run the pinned SDLIDE

After building the host, use the versioned
[resource inventory](../ide/resources.lock.json) to create a separate directory:

```sh
ide_target=macos-arm64
CRISP_BASIC_TARGET="$ide_target" npm run build:sdl:native
npm run stage:ide -- --upstream .build/BBCSDL \
  --runtime-pack ".build/sdl/native/$ide_target/runtime" \
  --output ".build/ide/$ide_target"
CRISP_BASIC_TARGET="$ide_target" \
CRISP_BASIC_SDL_RUNTIME_PACK="$PWD/.build/ide/$ide_target" \
  npm run run:sdl -- ".build/ide/$ide_target/examples/tools/SDLIDE.bbc"
```

This POSIX-shell example selects native Apple Silicon. Set `ide_target` to
`linux-x64`, `linux-arm64` or another built native target as appropriate; the
builder's default follows the native Node process. For Windows use PowerShell
for the environment assignments and select `windows-x64` or `windows-arm64`.
The stage's executable is `bbcsdl.exe` on Windows and `bbcsdl` elsewhere.
`CRISP_BASIC_UPSTREAM` may select another checkout for the build; pass that same
checkout explicitly to `stage:ide`.

The output must be a **new directory**. The stager reads immutable Git objects
from the locked commit, verifies each SHA-256/size, and copies only files in the
original runtime receipt and the IDE resource inventory. A partial Git clone
may fetch missing objects through Git. Changed upstream working-tree files are
not used. The runtime pack and source files remain intact; no output replacement
is offered. Missing/corrupt resources, wrong runtime/IDE pins, symlinked runtime
inputs, target path collisions and reserved receipt names are refused.

The manifest contains 27 upstream files: SDLIDE, its two toolbar images,
keywords, core libraries, debugger/default add-in resources, the two default
DejaVu fonts and the BBCSDL licence. It also carries the two fonts' complete
embedded permission notices. The staged receipt includes the manifest digest,
original runtime receipt digest and every new resource hash. The
[third-party notices](../THIRD-PARTY-NOTICES.md#optional-sdlide-resource-stage)
describe their actual licences.

The public runner is `npm run run:sdl -- ...`. Text input keeps the strict
UTF-8-to-Latin-1 preparation contract. Validated tokenized `.bbc` input now goes
to the full native host's original binary loader, preserving literal bytes
and original BASIC record numbers, including zero. Binary inputs above 4 MiB
or paths longer than the host's 255 UTF-8-byte limit fail before launch.
The runner keeps the original `@dir$`, caller working directory, arguments and
batch lifetime. The independent compiler and general bundle/session text
transport are unchanged.

This directory stage does not include the upstream Create Application tool,
other editors/chooser, printing providers, offline help or arbitrary user
add-ins/fonts. Debugger and add-in files are present for separate interaction
qualification; their presence alone does not establish those workflows.
The unchanged chooser selects FreeSans, so it remains separate from the
DejaVu-based SDLIDE stage. Its direct-runner transport repair has its own
unchanged-source screenshot and byte/error-record regressions.

## Package the unchanged SDLIDE

`npm run bundle:ide` packages the checked-in SDLIDE resource closure as a native
development application. It verifies the complete stage again, preserves the
original binary `SDLIDE.bbc` and its argument identity, and uses the native
binary loader. The general `crispbasic bundle --profile sdl` command retains
its normal application contract. Whole-IDE independent compilation is not part
of either packaging route.

For a complete build/stage/package sequence on an M1 Mac, use native ARM64
Node/tools and the prerequisites above:

```sh
CRISP_BASIC_TARGET=macos-arm64 npm run build:sdl:native
npm run stage:ide -- --upstream .build/BBCSDL \
  --runtime-pack .build/sdl/native/macos-arm64/runtime \
  --output .build/ide/macos-arm64
npm run bundle:ide -- --runtime-pack .build/ide/macos-arm64 \
  --target macos-arm64 --output .build/CrispBASIC-IDE-macos-arm64.app.zip
```

Both output paths must be new. If the directory already exists from an earlier
build, choose a new stage name and pass that name to `bundle:ide`. The runtime
must be rebuilt for the new program-entry launcher before staging: an older
launcher is refused. The command accepts only the unchanged checked-in resource
manifest and its verified runtime inventory; custom stages retain separate
package qualification. The [directory launch command above](#stage-and-run-the-pinned-sdlide)
remains available before or after creating the package. The ZIP contains
`CrispBASIC.app`; extract it to a persistent location before launching it. Its
display title is CrispBASIC IDE. Native execution of this new IDE layout still
needs the Mac-specific checks described below.

For an already built and staged Linux x64 runtime, the equivalent package step
is:

```sh
npm run bundle:ide -- --runtime-pack .build/ide/linux-x64 \
  --target linux-x64 --output .build/CrispBASIC-IDE-linux-x64
```

### Resources and child-program lifetime

The unchanged editor parses arguments around the literal `SDLIDE.bbc` name.
The IDE package preserves that name and the original tokenized bytes, instead
of preparing a replacement `program/main.bas`. The package's separate
`crispbasic/entrypoint` descriptor leaves ordinary application assets named
`entrypoint` available to the general bundler.

Linux IDE packages extract to a private temporary directory. They retain that
directory until the editor and its launched descendants have exited, preserving
the editor's own exit status. This matters when the original `-r -a` options
launch a program and then close the editor: the child can still need bundled
libraries or resources. The installed-package regression reproduced a missing
resource before the lifetime repair and passes after it, including a delayed
child read and repeated relocated execution. Windows implements the analogous
ownership through a Job Object; native Windows execution must still qualify
job membership, termination and the complete IDE workflow.

The macOS IDE app keeps executable code in `Contents/MacOS` and places libraries,
examples, fonts and other IDE data in `Contents/Resources`. In particular,
`Resources/lib` and `Resources/examples` preserve the editor's library-relative
resource lookup. The controlled internal link
`Resources/bbcsdl -> ../MacOS/bbcsdl` preserves its child-executable lookup while
the actual runtime remains in the code directory. The archive/signing code
checks this one internal link and the extracted bytes. This replaces the earlier
reverted all-data-under-MacOS experiment; native signing, archive relocation and
actual installed-IDE interaction remain gates for both Mac architectures.

### macOS signing and distribution

On macOS, with no signing environment overrides, packaging applies an **ad-hoc
signature and resource seal**. The bundler verifies the runtime, signs the app,
verifies it with strict/deep checks, extracts the produced ZIP and verifies the
restored signature, file contents and internal link. Any failure prevents a
successful distribution result. A cross-host archive is explicitly recorded as
`unsealed-cross-host`; it does not establish these native macOS checks.

**Developer ID distribution** is a separate explicit configuration. Set
`CRISP_BASIC_MACOS_SIGN_IDENTITY` to the intended Developer ID Application
identity when building the runtime and packaging the app; the signed runtime
must use the same identity and hardened-runtime contract. The optional keychain
and entitlements settings remain those documented in
[SDL-BUNDLING.md](../SDL-BUNDLING.md). Notarization additionally requires an
explicit `CRISP_BASIC_MACOS_NOTARIZE_PROFILE`; the existing path submits the
archive, checks acceptance, staples the app and verifies the restored package.
An ad-hoc seal is not a Developer ID or notarization result. Neither the new
layout nor the Linux GUI evidence establishes credentialed macOS distribution.

The package still has the development inventory's declared exclusions. Upstream
Create Application assumes different dynamic libraries/frameworks and template
downloads and remains excluded. Printing, offline help, arbitrary user add-ins
and the chooser retain their separate boundaries. Versioned releases and full
menu/debugger/add-in interaction on every OS remain Priority 19/20 acceptance
work.

## What the real build and run exposed

The [earlier December 3 evidence](https://github.com/CrispStrobe/crispbasic/tree/5d526889e163ea1c1f049a817dc59b22a51220a8/validation/ide-build-audit-20261203)
records the unchanged IDE blobs, compiler attempts, fresh Linux build, screen
capture and execution probes. The local SDLIDE `-r` probe printed its child
program's marker and displayed the editor afterward. The bounded observation
ended at its timeout with the editor still running; it is not a successful
clean-exit or complete mouse/keyboard/file-menu test.

The [directory continuation](../validation/ide-directory-followthrough-20261203/README.md)
adds fresh Linux x64 builds, a relocated resource-stage test, and a real
interaction verifier. Its 13 checks use public SDL keyboard/text/quit events
against the unchanged editor. Ctrl+S must save independently specified exact
bytes; F9 must produce exact file/stdout markers and a separately observed
child exit code zero; the parent must render afterward, quit normally and
write preferences. A second invocation without the event helper reopens and
runs the saved file with the original `-r -a` options. All 13 checks passed
with the fresh diagnostic runtime; screenshots and process streams are kept.

Reproduce that bounded Linux x64 interaction check after staging:

```sh
node scripts/verify-ide-linux.mjs \
  --runtime-pack "$PWD/.build/ide/linux-x64" \
  --sdl-include /usr/include/SDL2 \
  --output .build/ide-interaction-linux-x64
```

The output directory must be new. This diagnostic needs a C compiler and SDL2
headers; its test-only `LD_PRELOAD` helper is restricted to the exact editor
and generated child paths. It does not modify BASIC or production runtime
code. It is not a macOS/Windows or full-menu qualification. Two retained harness
failures established the editor's exact save formatting and the need to wait
between injected events; neither is presented as an interpreter repair.
The directory verifier's earlier stream-lifetime repair and its regressions
remain in the preserved history; the recorded directory replay passes all
13 checks on the fresh runtime.

The [package continuation](../validation/ide-packaging-20261203/linux/gui-README.md)
adds a recorded **16-check relocated-package replay**. It verifies the original
editor and all 48 extracted runtime resources before permitting any input events,
then performs the editing lifecycle above. Both invocations remove their private
extraction directories and preserve package bytes. The first child's actual
exit code is observed independently; the second invocation uses no preload
helper or injected events. Run that package mode with:

```sh
node scripts/verify-ide-linux.mjs \
  --runtime-pack "$PWD/.build/ide/linux-x64" \
  --bundle "$PWD/.build/CrispBASIC-IDE-linux-x64" \
  --sdl-include /usr/include/SDL2 \
  --output .build/ide-gui
```

The verifier copies the executable to its own relocated path and uses a private
temporary directory. Its process selection proves the actual parent chain back
to the spawned launcher and gates the exact editor PID/argument only after
checking the extracted bytes. The initial attempt relied on an optional procfs
child-list interface absent in this executor and failed before injecting input;
that failure, the repair and the successful replay are all preserved. Reports
bind results to exact verifier/helper/runtime/package hashes. Independent review
then reproduced a failure-cleanup gap when a TERM-resistant runtime descendant
used a separate process group. Cleanup now proves owned process identities and
ancestry, rediscovers groups during its grace period and escalates nested groups
before the wrapper. The first hosted #79 Linux build then exposed rejection of
valid unrelated kernel-process records with group/session zero. The narrow
repair excludes those records from ownership discovery and retains positive
owned-group/signaling guards. Seven focused lifecycle tests and the actual
native-launcher replay pass; the original hosted failure is preserved. The
[final package replay](../validation/ide-packaging-20261203/linux/gui-package-kernel-fix/report.json)
again passes all 16 checks using the repaired verifier and the final package.

Keep the replay output and installation/temporary paths short. On the pinned
Linux runtime, `RUN` copies at most 259 command bytes, including quotes and
arguments. A longer output directory made the unchanged editor's generated
command 269 bytes and truncated a quoted filename, producing an unterminated
shell quote. The identical package and verifier pass all 16 checks with the
shorter directory. This is a retained upstream runtime limit, not a package
repair; the [original failure and diagnosis](../validation/ide-packaging-20261203/linux/gui-README.md)
record the exact paths and byte counts.

Use ordinary filesystem paths for runtime qualification. The pinned non-Windows
interpreter routes every `/dev`-prefixed path to device channels, including
ordinary files under `/dev/shm`; a retained bounded probe demonstrates different
pointer/EOF behavior for those files. That pre-existing limitation caused one
trial suite to fail. The final 39-test native SDL suite passes under `/tmp`
without changing runtime code or test assertions. The
[original failure and diagnosis](../validation/ide-packaging-20261203/validation/native-shm-path-probe/README.md)
remain part of the evidence.

These recorded runs use SDL offscreen/software rendering and command-line
document opening. They do not establish native window-manager or file-picker
behavior, debugger/add-in interaction, concurrent instances or another OS.
The complete current-head/current-main hosted gate remains necessary for PR #79.
Its native macOS/Windows SDL jobs retain the actual IDE development archive or
executable, verified stage and package receipts alongside the runtime. These are
candidate CI artifacts with retention limits, not versioned public releases.

The native resource test is separate: `npm run test:ide:stage-native` checks
relocation, isolated user/temp paths, unchanged SDLIDE startup and original
`-a` clean quit. It is included in the existing Linux x64/ARM64/ARMv7 SDL jobs,
whose receipts are uploaded with the runtime artifacts. macOS/Windows skip
that test explicitly until their OS-profile isolation is qualified.

Four production gaps were repaired across the earlier two continuations:

- The direct SDL runner previously decoded every file as UTF-8. #76 repaired
  file selection; the next continuation preserves validated binary bytes
  through the native loader instead of routing them through strict text.
  This fixes the unchanged chooser's C1-byte failure without changing the
  independent compiler's tokenized-input boundary.
- The public native builder selected its implementation solely from the host
  OS, blocking Linux-to-Windows targets already supported by the desktop
  builder. It now routes by the selected SDL target; bundle help also exposes
  the existing desktop architectures and correct package lifetimes.
- SDL child processes inherited the parent's startup overrides and could run
  the parent source again. The native host now consumes those overrides after
  loading the source/path/cwd and retains batch behavior in process-local
  state. The real child-source, cwd and exit-status regression passes, along
  with ordinary and trapped parent `END` checks. These tests are required in
  the existing native SDL platform jobs.
- The new resource stager initially reserved only the exact `runtime.json`
  spelling. Review reproduced case aliases and directory-prefix collisions
  when preparing Windows/macOS packs on Linux. Target-normalized receipt
  names are now refused before publication, with the original failures kept.

The executor initially lacked Linux SDL development headers. Its diagnostic
prefix combined exact pinned public headers with authenticated CI shared
libraries. An initial build exposed the absence of a generated Linux
`SDL_config.h`; running the pinned configure script supplied the actual libc
and stdio declarations. The resulting fresh build and runtime tests pass.
The receipt preserves this environment failure and the distinct header/runtime
versions; it does not claim identical-source dependency qualification or
replace the normal platform builds.

## Independent compiler boundary

### December 4 baseline (`work/ide-e2e-20261204`)

`node scripts/audit-ide.mjs` now emits C for both unchanged IDEs on exactly one
route, native `native-bbcsdl` with file I/O and native graphics: 2 of 74
attempts. The other 72 refuse. SDLIDE's 36 refuse at 17:1
(`unsupported-memory-profile`): `HIMEM = PAGE + &1000000` needs hosted memory
profile 1, which no compact, board, WASM or `lx*` target has, and binary64 has
no exact address contract. TouchIDE's 36 refuse at 9:4 (`unsupported-sys-call`):
`SYS("SDL_IsChromebook")` needs the native SDL provider, and binary64 cannot hold
native addresses.

The two emitted programs were linked and run on macOS arm64 against the pinned
BBCSDL renderer. Results are in the
[end-to-end record](../validation/ide-e2e-20261204/README.md):

| | SDLIDE | TouchIDE |
| --- | --- | --- |
| C / binary | 11.1 MB / 2.47 MB, 0 warnings | 4.1 MB / 0.90 MB, 0 warnings |
| `cc -Os` time | 30 s (71 s under heavy load) | 14 s (33 s) |
| Drawn and driven | main window, `-t` file load, F9 `*RUN @lib$+"../bbcsdl"` child run, Cmd+Q quit | file list, selection, file menu, Edit listing, CHAIN run (exit 7) |
| Against the reference | same screens; child output identical | `chained.bmp` byte-identical; start-up VDU stream an exact prefix (redraw count differs) |

Running them needs the opt-in reference font layer (`npm run stage:sdl-fonts`).
Without it, `*FONT` raises 246 No such font, as a reference installation without
its `lib/` fonts does. The December 4 run recorded these gaps:

- slow renderer round trips (start-up, and ON TIME handlers that make many
  requests per tick);
- the absent SDLIDE keyword database in the renderer layout;
- input paths that were not exercised (mouse, touch, debugger, saving);
- no Linux or Windows run.


The [December 4 HIMEM audit](../validation/ide-himem-20261204/ide-audit.json)
covers 36 catalog targets plus native binary64. `*ESC OFF`, `*SYS 4` and
`*KEY 2 #` (14–16) compile where a graphics host exists, and
`HIMEM = PAGE + &1000000` (17) compiles through hosted memory profile 1 on the
native `native-bbcsdl` route. That route now stops at the Windows-branch
`SYS "SetWindowText", @hwnd%, Title$` at physical 41:1. The other 36 SDLIDE
attempts stop at 17:1 with `unsupported-memory-profile`. The
[record-join audit](../validation/ide-onclose-20261204/ide-audit.json) admits
TouchIDE's continued `ON CLOSE`/`ON ERROR` handlers, its continued `WHEN` and
its continued `SYS ... TO`. Its whole-file continuation scan now completes. All 37
TouchIDE routes stop at the OS call `SYS("SDL_IsChromebook")` at 9:4;
`ON CLOSE` itself refuses as `unsupported-event-handler`. Both original files
retain their locked hashes. The runnable native SDLIDE package uses the interpreter-backed
route described above.

Reproduce the unchanged-source audit after acquiring the pinned BBCSDL tree:

```sh
npm run --silent audit:ide -- --upstream .build/BBCSDL > .build/ide-audit.json
```

The [audit script](../scripts/audit-ide.mjs) verifies each locked binary's size
and SHA-256, decodes it outside the independent compiler, and attempts C
generation for every catalog target plus native `binary64`. The historical
[#79 audit](../validation/ide-packaging-20261203/validation/ide-audit-current-main.json)
has 36 catalog targets, including EM22: **74 attempts, 74 refusals, no emitted
C**. Its native probes enable file-I/O and graphics; both IDEs pass interpreter
source preparation. The earlier 35-target/72-attempt receipt is also historical.
Neither snapshot qualifies the later #80 compiler changes. Their historical
first diagnostics remain preserved below.

| Unchanged program | First compiler refusal in the historical #79 audit |
| --- | --- |
| SDLIDE | `unsupported-syntax`, physical line 4882, column 52: the `%` in the numeric-named structure field declaration `DIM pal{0%(15)}`. |
| TouchIDE | `unsupported-continuation`, physical line 397, column 64: its continued `ON CLOSE LOCAL IF ...` handler is outside the compiled continuation subset. |

The [#80 candidate audit](../validation/ide-compiler-layout-20261203/ide-audit-candidate.json)
repeats all 74 attempts against the same locked originals: **74 refusals, zero
emitted C**, with both interpreter preparations accepted. All 16 recorded
source-input hashes were checked unchanged before and after the audit.

| Unchanged program | First compiler refusal in the candidate audit |
| --- | --- |
| SDLIDE | `unsupported-continuation`, physical/BASIC line 1866, column 67: a continued `IF` is outside the compiled continuation subset. The historical numeric-member lexical refusal is removed. |
| TouchIDE | `unsupported-continuation`, physical/BASIC line 397, column 64: the continued `ON` handler remains outside the compiled continuation subset. |

These are whole-file scanner diagnostics, not the earliest source-order
dependencies. SDLIDE already uses OS commands at physical line 14 and
interpreter-memory names at 17; TouchIDE uses an OS command at 6 and SYS at 9.
Fixing a later scanner refusal may therefore expose an earlier parser refusal.
It does not establish whole-IDE compilation.

The #80 member-name implementation preserves exact spellings, arrays, nested
structures, strings, prototypes, parameters and dimensioned scope. Its value
model admits `pal.0%(5)` without claiming a native address for `pal{}`. Typed
nested reference chains and whitespace separating numeric reference paths are
explicitly refused. Outer declarations require an unsuffixed adjacent `name{`
and, for structure arrays, adjacent `{(`. `@` names remain outside the new
surface; binary64 numeric `%%` members are admitted on the native and WASM
routes and refused only on binary64 board routes. Numeric DATA structure references retain a conservative
source-wide refusal when any numeric READ is present; quoted literals and
string-only literal DATA have their separate supported behavior.

Active undimensioned LOCAL structure use has an explicit, untrappable runtime
unsupported diagnostic, except direct prototype use retains Bad DIM (10).
Ordinary missing/null PRIVATE/restored-null member lookup retains No such
variable (26). These boundaries are specified in the
[compiler guide](../COMPILER.md#digit-leading-structure-members-and-lookup-boundaries);
they do not imply compatibility for undefined interpreter memory behavior.
The current-head hosted qualification gate remains pending; this audit neither
links an IDE nor executes a generated IDE application.

Further work must preserve the originals and qualify their event handling,
library/native interfaces, memory operations and program-launch behavior in
bounded slices. The compact MCU/retro profiles retain their existing resource
and language limits. Full IDE browser and additional native-platform execution,
complete application assets, signing and durable releases remain independent
delivery gates in [PLAN.md](../PLAN.md).
