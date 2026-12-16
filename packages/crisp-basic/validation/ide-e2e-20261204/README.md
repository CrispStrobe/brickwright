# SDLIDE and TouchIDE native validation on macOS arm64

This record covers the locked originals (BBCSDL `6c302988`, `ide/upstream.lock.json`)
on the only route that emits C, native `native-bbcsdl` with file I/O and native
graphics. They are compiled, linked, launched against the pinned BBCSDL renderer
and driven through start-up, file loading and program launch. The same steps run in
the pinned BBCSDL interpreter as the reference. The compiled build receipts record
the editor adjustments.

Host: macOS 26.2 arm64, Apple clang 17.0.0. The machine was heavily loaded
throughout (load average 10–15), which matters for the timing notes below.

## Audit at head

`node scripts/audit-ide.mjs` ([receipts/ide-audit.json](receipts/ide-audit.json)):
74 attempts, **2 emitted C, 72 refused**.

| IDE | Emitted (native, native-bbcsdl) | Other 36 routes |
| --- | --- | --- |
| SDLIDE | 11,111,296 bytes, sha256 `cef02c1a…` | `unsupported-memory-profile` at 17:1 (`HIMEM = PAGE + &1000000`): each compact, board, WASM and `lx*` target has no hosted memory profile 1, and binary64 has no exact address contract |
| TouchIDE | 4,091,867 bytes, sha256 `f86ef9f8…` | `unsupported-sys-call` at 9:4 (`SYS("SDL_IsChromebook")`): no native SDL SYS provider; binary64 cannot hold native addresses |

## Build

[build-ide.mjs](build-ide.mjs) reads the locked blobs from git and checks their hashes.
It compiles with the locked libraries (`compileSource`, as the audit does) and links
with the same `cc` command as `buildCompiledC` for native targets. Receipt:
[receipts/build.json](receipts/build.json). (The CLI refuses tokenized `.bbc`
input, so this probe calls the compiler API.)

| IDE | C generation | `cc -std=c99 -Os … -Wl,-dead_strip` | Warnings | Binary |
| --- | --- | --- | --- | --- |
| SDLIDE | 1.1–3.3 s | 30.3 s (lighter load) / 71.7 s (final head, load ~10) | 0 | 2,466,232 bytes, Mach-O arm64, sha256 `4d3f3e98…` |
| TouchIDE | 0.4–1.2 s | 14.3 s / 33.4 s | 0 | 898,280 bytes, Mach-O arm64, sha256 `e06b1e06…` |

## Runtime pack

The renderer is the pinned BBCSDL pack (`build:sdl:native`) with the opt-in
reference font layer: `npm run stage:sdl-fonts -- --upstream .build/BBCSDL
--runtime-pack .build/sdl/native/macos-arm64/runtime --output …/runtime-fonts`.
Stage the locked IDE resources on top of that pack with `npm run stage:ide`
for SDLIDE’s keyword database and libraries.
Without it, both IDEs stop on `*FONT` with error 246, No such font. A reference
installation without its `lib/` fonts does the same. The layer adds the nine pinned
`lib/` fonts, hash-locked in `sdl/reference-fonts.lock.json`, and their embedded
notices. Because FreeFont and Unifont are copyleft, it is opt-in (see
THIRD-PARTY-NOTICES.md).

## How the runs were driven

- [drive.mjs](drive.mjs) runs the compiled exe with `runCompiledNativeGraphics`
  and the native SDL provider, using `SDL_RENDER_DRIVER=software`. With OpenGL,
  an occluded window blocks in `Cocoa_GL_SwapWindow`. The driver logs every
  request to `requests.jsonl`. When asked, it injects a renderer-side `*SCREENSAVE`
  (operation 40) before the program's next request; that is how the compiled
  screenshots were taken.
- [wininput.swift](wininput.swift) posts key events to one process
  (`CGEventPostToPid`), so the user's focus is untouched. [session.sh](session.sh)
  is the per-IDE step list. Mouse clicks cannot be posted this way, so
  touch and mouse paths were not exercised.
- Reference: the pinned `bbcsdl` beside the full pinned `lib/`, the layout that
  the upstream macOS makefile installs. It ran the original `.bbc`, with window
  screenshots taken with `screencapture -l`.
- [fixtures/hello.bbc.bin](fixtures/hello.bbc.bin), copied into each run as
  `hello.bbc`, is a tokenized test program written by
  [make-hello.mjs](make-hello.mjs). It prints, draws a filled circle, writes
  `chained.txt` with `@dir$`, saves `chained.bmp` with `*SCREENSAVE`, waits 3 s
  and ends with `QUIT 7`.

## TouchIDE

Compiled (final head; [steps](receipts/touchide-compiled-steps.log),
[summary](receipts/touchide-compiled-summary.json), [shots](shots/touchide-compiled)).
Every step works: start-up, the file list (`..`, `@lib$`, `@usr$`, `hello.bbc`),
arrow selection, the Tab file menu (Open/Edit/Delete/Rename/Copy/Cut), and Edit
with the syntax-coloured listing of the tokenized file. Escape returns to the list.
Return then CHAINs the program (operation 80): the chained program exits 7 and
writes `chained.txt` = `chained <dir>/`. That run made 2,918 requests in 37 s.

The reference ([shots](shots/touchide-reference),
[steps](receipts/touchide-reference-steps.log)) runs the same flow, with the same
screens and exit 7.

Comparison:

- **`chained.bmp`** is byte-identical across all five runs (sha256 `a549acab…`,
  [receipts/chained-bmp-sha256.txt](receipts/chained-bmp-sha256.txt)): TouchIDE
  compiled and reference, SDLIDE compiled (twice) and reference.
- **Start-up VDU stream** (same directory contents, `CRISP_BASIC_VDU_STDOUT=1`;
  [streams/](streams)): the compiled 1,310 bytes are an exact prefix of the
  reference's 7,911 bytes. Both share the head and every redraw-frame body. Only
  the number of redraws differs (6 compiled, 47 reference): FNmenu redraws on
  every loop pass during its first 300 cs, and a compiled pass is slower (each
  INKEY/MOUSE is a renderer round trip).
- `05-back.png` (compiled) is a frame caught mid-redraw: the injected
  `*SCREENSAVE` fires at the program's next request, which here fell while the
  list was being drawn. The program carried on normally.

## SDLIDE

Compiled (final head; [steps](receipts/sdlide-compiled-steps.log),
[summary](receipts/sdlide-compiled-summary.json), [shots](shots/sdlide-compiled)),
started with `-t <path>/hello.bbc`:

- the main window is drawn with its menus, toolbar, status bar ("SDLIDE version
  1.44a"), DejaVu fonts, and the loaded file syntax-coloured;
- F9 runs PROCrun, which issues
  `*RUN "<app>/Contents/Resources/lib/../bbcsdl" "<tmp>/hello.bbc" ;` (operation 40).
  The child interpreter runs the program, writing `chained.txt` and the identical
  `chained.bmp` in the program's directory;
- Cmd+Q goes through ON CLOSE; the file is unchanged, so SDLIDE quits with
  exit 0. The run made 7,157 requests in 44 s.

Reference ([shots](shots/sdlide-reference)): the same window and listing. The F9
event posted to the directly launched interpreter opened the Edit menu instead (a
key-injection artefact; the compiled renderer received it as F9). Run → Run
Program via the keyboard menu gave the same child run, with the same
`chained.txt` and `chained.bmp`.

## Bugs found and fixed (commits on `work/ide-e2e-20261204`)

1. **`*DIR` refused at run time** (TouchIDE's directory scan, line 279). It is now
   a native port of the reference `DIRCMD`: same `*.bbc` default, `wild()`
   matching, header and 20-column layout, printed by the program itself through
   its own COUNT and WIDTH. It is refused on WASM and without file I/O. Six parity
   cases against the native console reference are in
   `tests/compiler-os-command-native.test.mjs`. (8b3b7a8)
2. **`*FONT` error 246**: fixed with the opt-in reference font layer, its lock and
   tests (`tests/sdl-reference-fonts.test.mjs`). (8b3b7a8, 82e9bfc)
3. **SDLIDE `*RUN @lib$+"../bbcsdl"` had no target.** Every macOS SDL app now
   carries `Resources/bbcsdl -> ../MacOS/bbcsdl`; before, only the IDE app did.
   The renderer app also always has `Resources/lib/`, as every installation does.
   The parity test in `tests/compiled-native-sdl-chain.test.mjs` runs SDLIDE's
   exact form against an installed BBCSDL. (e3c412d)
4. **Compiled SDLIDE livelocked in nested ON TIME handlers.** SDLIDE sets
   `*TIMER 100`, and its handler makes about 8 requests plus event polls. At
   10–15 ms per renderer round trip, the next tick arrived before the handler
   returned, so handlers nested without end and the main loop never ran. The
   symptoms were no keyboard response and no file load (`sample` showed the
   recursion). The dispatcher no longer yields for 2 cs after a request, then
   uses `WAIT 0` for 50 cs before falling back to `WAIT 1`. The provider polls the
   reply every 1 ms for the first 50 ms. The median round trip in SDLIDE is now
   3 ms (p90 11 ms under load), and the main loop, F9 and Cmd+Q all work.
   (e3c412d)

## Headless edit, save and run

[headless.mjs](headless.mjs) injects keyboard and close events into the native
SDL renderer and uses its `dummy` video driver. It copies each executable and
the input fixture into a scratch directory with separate preferences and undo
files. The original source blobs remain unchanged.

On macOS arm64 both IDEs built with Apple Clang and zero warnings.
SDLIDE saved an edit with Ctrl+S, read the renderer's keyboard macro state
when the cursor moved, then opened the Run menu from a synthetic mouse click
and ran the edited program from the menu. TouchIDE edited and saved the
fixture and CHAINed it to exit 7. Both child screenshots matched the pinned
interpreter. The separate TouchIDE `--new-file` run exercised the context
menu and checked that the 107-byte starter file matched the output of the
original BBCSDL routine.

The compiled SDLIDE build suspends its timer inside `PROCtimer` with
`ON TIME LOCAL OFF`. Returning from the procedure restores the trap.
This keeps a slow renderer from repeatedly interrupting the timer handler
and preventing the editor's main loop from processing input.

The compiled previews put the per-session temporary directory under `/tmp`.
A long directory under Application Support can truncate SDLIDE's 255-byte
`*RUN` command, which contains both the interpreter and the temporary
program paths.

SDLIDE's toolbar images and add-ins have to sit beside the compiled
executable. The build probe copies them from the locked upstream files.
The staged renderer exposes the keyword database beside its `lib/` directory,
where SDLIDE reads it.

## What still differs or is not covered

- **Event timing under request-heavy handlers.** The compiled native SDL
  provider now shares a pending-event byte with the application. The
  application requests operation 24 when the renderer has an event or Escape
  to deliver. Handlers can still overrun their timer period if their own
  graphics requests take too long.
- **Start-up time.** Compiled SDLIDE reaches its main loop in about 18 s, against
  about 1 s for the reference. That is about 860 start-up round trips
  (operation 41 host text, operation 22 SYS); this is speed, not behaviour.
- **Outside this coverage:** physical touch, the debugger, profiler, other
  SDLIDE menus and add-ins. Nothing ran on Linux or
  Windows; the renderer's `@lib$` layout there was not checked.
- `*DIR` does not poll Escape between entries (documented boundary).

## Interpreter apps on macOS

Use the runtime staged with IDE resources and the opt-in fonts, as in the
reproduction below. Each archive contains one ad-hoc signed Apple silicon
app that runs the locked tokenized editor directly in BBCSDL.

```sh
npm run bundle:ide -- --runtime-pack .build/sdl/native/macos-arm64/runtime-ide \
  --readable-menus --output SDLIDE.app.zip
npm run bundle:ide -- --runtime-pack .build/sdl/native/macos-arm64/runtime-ide \
  --editor touchide --output TouchIDE.app.zip
```

Expand each archive into its own directory to avoid a folder-name collision.
The extracted apps can be renamed in Finder.

The readable-menu option draws active and disabled SDLIDE text with solid
foreground colours. It measures printable ASCII labels from a snapshot of
the current graphics font and retains VDU-based measurement for other text.
An open menu redraws when its selection changes or the window resizes.
The bundle records the original locked program hash and the adjusted program
hash. Packaging with the default flags uses the original tokenized SDLIDE.

SDLIDE draws its selected title, disabled toolbar icons and disabled rows by
applying bitwise `GCOL` operations to their existing pixels. The macOS runtime
handles logical filled rectangles directly. This applies to the locked
interpreter IDE and to compiled programs using the same renderer.

[sdlide-menu-images.mjs](sdlide-menu-images.mjs) captures the actual menu
drawing with a dummy video driver. Use `--hidden-cocoa` to capture it with the
normal macOS renderer while keeping the window hidden. Add
`--readable-menus --fast-menus` to capture the packaged SDLIDE variant.
`--all` captures all six top-level menus. Add `--dark` for dark mode.

## Menu timing on macOS arm64

One headless click on the compiled SDLIDE Run menu took 1.22 s to reach its
first input poll after drawing. An instrumented copy of the interpreter IDE
on the same Mac took 49 ms from the synthetic click to the same point.
The two runs used the dummy SDL video driver and were sampled separately.

The smaller [menu probe](in-process-menu.mjs) measured representative Run-menu
drawing across 24 repetitions on the same host. It checks matching text
width and pixel colour on all three paths.

| Path | Mean per draw |
| --- | ---: |
| Compiled, out-of-process SDL renderer | 93.3 ms |
| BBCSDL interpreter | 2.1 ms |
| Compiled, direct SDL calls in the BBCSDL process | 1.7 ms |

The probe maps only the operations needed for this workload. The whole
compiled preview apps use the out-of-process renderer.

```sh
node validation/ide-e2e-20261204/in-process-menu.mjs \
  .build/sdl/native/macos-arm64/runtime-ide NEW_TIMING_DIR
```

The local [in-process IDE build](build-in-process-ide.mjs) loads compiled
code in the renderer's process and exchanges requests in memory with the
BBCSDL interpreter thread. It reuses the BASIC operation handlers. Use this
build with the locked IDE sources and their fixtures. The standard native
graphics path keeps the separate renderer with its address and SYS checks.

Both in-process IDEs ran the fixture and reproduced its reference
screenshot. After suppressing SDLIDE's nested timer callbacks, a separate
headless sample measured 217 ms to the first Run-menu input poll. The full
menu performs more work than the small drawing probe above.

With the font snapshot and redraw changes, three alternating headless
edit-and-run trials on the same Mac measured a median of 21 ms for the full
Run menu, down from 142 ms for the prior in-process editor. The first menu
frame matched the reference build pixel for pixel. The hidden-Cocoa File
and Run captures also matched the readable-menu build pixel for pixel.
The final macOS app build measured 14–16 ms across three headless Run-menu
trials with readable menus enabled.

To time the six menus in the packaged SDLIDE, run the verifier with
`CRISPBASIC_IDE_MENU_TIMING=1`. It waits for the fixture listing to render
before sending the first click. It records five samples per menu from
click injection to the first input poll after drawing, with the median and
maximum in `summary.json`. These timings use SDL’s dummy video driver.

```sh
CRISPBASIC_IDE_MENU_TIMING=1 node validation/ide-e2e-20261204/verify-in-process-ide.mjs \
  --app "APPS/CrispBASIC SDLIDE.app" SDLIDE_MENU_TIMING_RESULTS
```

On macOS, add `--hidden-cocoa` to use the Cocoa driver for the timing run.
The preview starts in the background with SDL's hidden-window flag. The
verifier checks the actual driver and window flags before clicking the
menus. VSync is disabled for this probe because Cocoa OpenGL can wait
indefinitely for a hidden window to refresh. The measurement ends at
SDLIDE's first input poll after drawing, with the window hidden throughout.
Add `CRISPBASIC_IDE_PROFILE=1` to record call counts and cumulative
milliseconds in `menu-profile.csv` by renderer operation and in
`menu-oscli-profile.csv` by `FONT`, `GSAVE`, `REFRESH` and other OS commands.
The pipe-based [headless replay](headless.mjs) records the same OS command
categories for its Run-menu sample in `summary.json` under `menuCommands`.
The `menuRequests` section breaks down the sample by renderer operation,
with separate totals for VDU output and synthetic input injection.
The pipe timings include the renderer round trip, and both measurements
end at the first menu input poll. Reading the viewport height once per
hit test reduced operation 51 from 12 to 10 requests in each of six
matched macOS pipe replays. With alternating run order, the three quieter
replays per build measured about 67 ms before and 71 ms after at the median.
The File and Run first frames matched byte for byte in both themes.

The pipe replay also reports `firstInputMs` from compiled-process launch
to the first input poll, with the renderer already running. In three
paired macOS dummy-display replays per editor, wide host-text replies
reduced the median from 873 to 649 ms for SDLIDE and from 289 to 173 ms
for TouchIDE. The saved program and child screenshot matched the
three-word reply runs. These are local launch measurements for the
pipe renderer.

Three headless launches per package measured median startup of 1.90 s for
compiled SDLIDE and 2.81 s for interpreted SDLIDE. TouchIDE measured 1.04 s
compiled and 0.41 s interpreted. Timing starts at process launch and ends at
the first editor status text. The compiled SDLIDE preview also opens the
fixture, so the launch comparison includes the previews' different initial
states. A matched headless SDLIDE typing trial injected 12 SDL text events
per route and measured the median time through the drawing-queue barrier.
The compiled editor measured 0.92 ms and the interpreter measured 1.83 ms.

```sh
node validation/ide-e2e-20261204/build-ide.mjs OUT --emit-only
node validation/ide-e2e-20261204/build-in-process-ide.mjs OUT IN_PROCESS
node validation/ide-e2e-20261204/verify-in-process-ide.mjs SDLIDE \
  IN_PROCESS/SDLIDE .build/sdl/native/macos-arm64/runtime-ide NEW_RUN_DIR
node validation/ide-e2e-20261204/bundle-macos.mjs IN_PROCESS \
  .build/sdl/native/macos-arm64/runtime-ide --output APPS
```

The verifier uses the dummy video driver. Set `CRISPBASIC_IDE_EDIT=1` to
edit and save the fixture before launching it. The verifier compares every
byte of the saved tokenized program. Set `CRISPBASIC_IDE_NEW_FILE=1`
for the TouchIDE starter-file scenario. `CRISPBASIC_IDE_FILES=1` checks
rename, copy, delete, paste and new folder on a disposable TouchIDE fixture.
`CRISPBASIC_IDE_UI=1` captures SDLIDE’s File and Run menus in light and dark
mode and a populated keyword tooltip. For an app built with `--readable-menus`,
it checks the text colours of active New and Run Program and disabled Save
and Stop. `CRISPBASIC_IDE_DEBUG=1` exercises SDLIDE breakpoints, the step
commands, Stop and Run after debugging. `CRISPBASIC_IDE_PROFILE=1` records
SDLIDE menu timing by renderer operation.

The Apple silicon in-process SDLIDE preview gives BBCSDL's debugger timers
an executable mapping while keeping interpreter data writable. It checks the
pinned debugger library before making the adjustment. The bundled runtime
receipt records the adjusted library's digest. The preview launcher shares a
private BASIC temporary directory with each IDE's child interpreters.

## Portable previews on Linux

The package includes the compiled editors, a matching SDL runtime and the
Node executable from the build host. Use an official Node distribution with
its `LICENSE` beside `bin/`, and install the SDL system libraries for your
Linux distribution.

```sh
node validation/ide-e2e-20261204/build-ide.mjs OUT --readable-menus
node validation/ide-e2e-20261204/bundle-linux.mjs OUT RUNTIME_IDE APPS
"APPS/CrispBASIC SDLIDE"
"APPS/CrispBASIC TouchIDE"
```

`RUNTIME_IDE` is a Linux SDL pack staged with `stage:sdl-fonts` and `stage:ide`.
Keep both launchers beside `Resources` when moving the package. The launchers
store each editor's workspace below `$XDG_DATA_HOME/CrispBASIC IDE Preview`,
using `~/.local/share` when `XDG_DATA_HOME` is absent. They seed missing
companion files from the package and preserve local edits. The desktop preview
workflow's `linux-x64` and `linux-arm64` options test the relocated archive and both launchers
with SDL's dummy video driver. Its artifact retains the compiled binaries and
verification receipts.

## Local in-process builds on Linux

Use the [staged Linux runtime](../../docs/ide-build-status.md#linux-x64-in-process-ide-preview)
with the locked fonts and IDE resources. The following commands build and
exercise both editors with SDL's dummy video driver. Pass the staged
runtime directory in place of `STAGED_RUNTIME`.

```sh
node validation/ide-e2e-20261204/build-ide.mjs OUT --emit-only --readable-menus
node validation/ide-e2e-20261204/build-in-process-ide.mjs OUT IN_PROCESS
CRISPBASIC_IDE_EDIT=1 node validation/ide-e2e-20261204/verify-in-process-ide.mjs \
  SDLIDE IN_PROCESS/SDLIDE STAGED_RUNTIME SDLIDE_RESULT
CRISPBASIC_IDE_EDIT=1 node validation/ide-e2e-20261204/verify-in-process-ide.mjs \
  touchide IN_PROCESS/touchide STAGED_RUNTIME TOUCHIDE_RESULT
```

This preview loads the editor library into the BBCSDL process. Use it with
the trusted compiled assets produced by the build. The standard Linux
package launches its editor with a separate renderer.

Pass the in-process build directory to the Linux bundler to make a
relocatable preview. After extracting the archive, run either launcher
beside its `Resources` directory. The default workspaces are under
`$XDG_DATA_HOME/CrispBASIC IDE In Process`, or under `~/.local/share`
when `XDG_DATA_HOME` is absent. The preview seeds missing files and
keeps existing edits and preferences.

Either Linux SDLIDE package can open a document supplied on the command
line. Relative paths resolve from the shell's working directory.

```sh
./'CrispBASIC SDLIDE' 'My Programs/hello.bbc'
```

```sh
node validation/ide-e2e-20261204/bundle-linux.mjs IN_PROCESS STAGED_RUNTIME 'CrispBASIC IDEs In Process'
tar -czf crispbasic-ides-in-process-linux-x64.tar.gz 'CrispBASIC IDEs In Process'
CRISPBASIC_IDE_EDIT=1 node validation/ide-e2e-20261204/verify-in-process-ide.mjs \
  --app 'CrispBASIC IDEs In Process/CrispBASIC SDLIDE' PACKAGE_SDLIDE_RESULT
CRISPBASIC_IDE_EDIT=1 node validation/ide-e2e-20261204/verify-in-process-ide.mjs \
  --app 'CrispBASIC IDEs In Process/CrispBASIC TouchIDE' PACKAGE_TOUCHIDE_RESULT
```

The recovery probe injects a failing child launch into a private copy of
the package, then dismisses the alert, saves an edit and retries Run.

```sh
CRISPBASIC_IDE_RECOVERY=1 node validation/ide-e2e-20261204/verify-in-process-ide.mjs \
  --app 'CrispBASIC IDEs In Process/CrispBASIC SDLIDE' PACKAGE_RECOVERY_RESULT
```

Run the debugger, File and Run menu colour, or TouchIDE file-management
checks against the same archive. The colour check expects an editor
built with `build-ide.mjs --readable-menus`.

```sh
CRISPBASIC_IDE_DEBUG=1 node validation/ide-e2e-20261204/verify-in-process-ide.mjs \
  --app 'CrispBASIC IDEs In Process/CrispBASIC SDLIDE' PACKAGE_DEBUG_RESULT
CRISPBASIC_IDE_UI=1 node validation/ide-e2e-20261204/verify-in-process-ide.mjs \
  --readable-menus --app 'CrispBASIC IDEs In Process/CrispBASIC SDLIDE' PACKAGE_UI_RESULT
CRISPBASIC_IDE_FILES=1 node validation/ide-e2e-20261204/verify-in-process-ide.mjs \
  --app 'CrispBASIC IDEs In Process/CrispBASIC TouchIDE' PACKAGE_FILES_RESULT
```

To exercise the Wayland driver without opening a desktop window, point
`XDG_RUNTIME_DIR` and `WAYLAND_DISPLAY` at a headless compositor and add
`--wayland` to a packaged Linux probe. Use a 640 × 500 output for the
child bitmap comparison when the compositor maximizes application
windows.

For window-system input, run Weston 13 with
`--backend=x11 --renderer=pixman --shell=kiosk-shell.so` inside a private
`xvfb-run -a` session. Use a fresh compositor for each editor. Start the
packaged launcher with `SDL_VIDEODRIVER=wayland`, unset `DISPLAY` for the
launcher, and set `CRISPBASIC_IDE_PREVIEW_HOME` to a disposable directory.
Keep Xvfb's `DISPLAY` for `xdotool` and target the Weston output window.
This sends input through Weston's seat and works without a desktop
window. The fixture writes `chained.txt` and `chained.bmp` beside
`hello.bbc` in the workspace.

For the SDLIDE X11 timing probe, install Python Xlib and Pillow and start
a fresh private display for each run. Give it a new result directory.

```sh
xvfb-run -a -s '-screen 0 1280x1024x24 -nolisten tcp' \
  python3 validation/ide-e2e-20261204/verify-linux-menu.py \
  'CrispBASIC IDEs In Process' /tmp/sdlide-run-click
```

Use `--input keyboard` to select Run Program with the menu mnemonic,
`--expected-menu RESULT/run-menu.png` to require a matching crop, and
`--wait-hint` to capture the Run hint before launching the program. The
separate-renderer archive also supports `--reference` to launch its
pinned SDLIDE source and `--trace` to record compiled renderer requests.
The trace requires an archive built with the trace-enabled launcher.
Every mode checks the 640 × 500 child bitmap and SDLIDE's exit status.

When a packaged Linux editor exits and a probe fails, look in
`NEW_RESULT_DIR/failure` for its exit status, output and any captured
probe files. The verifier still removes its temporary workspace and
returns a failing exit status. The Linux preview workflow attempts each
selected replay even if an earlier replay fails.

The **Compiled desktop IDE previews** workflow also accepts
`linux_in_process=true` when dispatched for `linux-x64` or `linux-arm64`.
The selected Linux job builds one archive, checks its checksum and runs
the relocated SDLIDE recovery and TouchIDE edit probes before uploading
it. The ARM64 job also runs the relocated SDLIDE debugger probe. The
default workflow selection builds the separate-renderer preview.

## Finder previews on macOS

Bundle the compiled editors and locked resources into two ad-hoc signed
`.app` bundles. The packager builds a macOS launcher linked to Foundation.
The apps start their own SDL renderer and use separate workspaces under
`~/Library/Application Support/CrispBASIC IDE Preview`. SDLIDE opens a copy of
`hello.bbc`; TouchIDE starts in its workspace file list. SDLIDE seeds
missing workspace add-ins and other companions from the bundle, preserving
any local edits. On exit, the launcher stops the remaining processes in its
renderer group before removing the private runtime.

```sh
node validation/ide-e2e-20261204/build-ide.mjs OUT --emit-only --readable-menus
node validation/ide-e2e-20261204/build-in-process-ide.mjs OUT IN_PROCESS
node validation/ide-e2e-20261204/bundle-macos.mjs IN_PROCESS \
  .build/sdl/native/macos-arm64/runtime-ide --output APPS
open "APPS/CrispBASIC SDLIDE.app"
open "APPS/CrispBASIC TouchIDE.app"
```

On Apple silicon, pass `--arch x64` to `build-ide.mjs` and supply a staged
`macos-x64` runtime to bundle an Intel preview. The in-process linker and
packager use the architecture from the compiler receipt. Test Intel builds
with the native Intel runner or Rosetta before handing them out.

Build and stage the runtime from the same checkout as the preview. The
packager checks the SDL host patch and launcher source recorded in the
runtime receipt. An older host can start the editor and still hang when
its debugger launches a child.

To request an earlier macOS deployment target, set
`MACOSX_DEPLOYMENT_TARGET` before building the SDL runtime, compiling the
editors and bundling the preview apps. Start with a fresh SDL CMake build
directory so the previous deployment setting is never reused. The app
packager writes Finder's minimum macOS version from the highest Mach-O
deployment minimum among its native components. A lower declared
deployment minimum still needs an execution check on that macOS version.

Verify the signed previews headlessly after moving them to temporary paths
with spaces. The check waits for each editor to render, checks its private
workspace fixture, and verifies a clean shutdown.

```sh
node validation/ide-e2e-20261204/verify-macos-preview.mjs \
  "APPS/CrispBASIC SDLIDE.app" "APPS/CrispBASIC TouchIDE.app"
```

Add `--zip-dir` to produce shareable snapshots of the ad-hoc signed
previews. The verifier expands each ZIP into a fresh path with spaces,
checks the app signature and launches it with only macOS system directories
on its executable search path. It publishes each ZIP after that app passes
and prints its SHA-256 digest. The first Apple silicon preview ZIPs
declared macOS 26.0. A fresh rebuild with `MACOSX_DEPLOYMENT_TARGET=15.0`
declared 15.0 in the launcher, SDL runtime, editor library and app metadata.
Both sets of archives ran on macOS 26.2. The manually dispatched
[macOS 15 preview workflow](../../.github/workflows/ide-macos-preview.yml)
rebuilds the previews on an Apple silicon macOS 15 runner, verifies the
ZIPs after relocation, then checks SDLIDE recovery, add-in exit, File menu
colours and the keyword tooltip, as well as TouchIDE tap-to-run. It retains the runner version, build receipts
and test results.

```sh
node validation/ide-e2e-20261204/verify-macos-preview.mjs --zip-dir DOWNLOADS \
  "APPS/CrispBASIC SDLIDE.app" "APPS/CrispBASIC TouchIDE.app"
```

Use the same headless interaction scenarios against a packaged app with
`--app`. The verifier checks the original signature, copies the app to a
temporary path and signs the copy after adding synthetic input to its BASIC
dispatcher. The copy uses a disposable workspace. The launcher, compiled
editor and runtime come from the supplied app.

```sh
CRISPBASIC_IDE_EDIT=1 node validation/ide-e2e-20261204/verify-in-process-ide.mjs \
  --app "APPS/CrispBASIC SDLIDE.app" SDLIDE_SAVE_RUN_RESULTS
CRISPBASIC_IDE_DEBUG=1 node validation/ide-e2e-20261204/verify-in-process-ide.mjs \
  --app "APPS/CrispBASIC SDLIDE.app" SDLIDE_DEBUG_RESULTS
CRISPBASIC_IDE_EDIT=1 node validation/ide-e2e-20261204/verify-in-process-ide.mjs \
  --app "APPS/CrispBASIC TouchIDE.app" TOUCHIDE_SAVE_RUN_RESULTS
```

For SDLIDE recovery, set `CRISPBASIC_IDE_RECOVERY=1` with `--app`. The
verifier temporarily removes execute permission from the disposable copy's
child interpreter. It captures the SDLIDE error dialog, dismisses it, saves
an edit, restores execute permission and retries Run through the menu. The
result records the diagnostic and the saved program and child bitmap hashes.
The preview checks that the interpreter is executable before starting the
asynchronous child.

```sh
CRISPBASIC_IDE_RECOVERY=1 node validation/ide-e2e-20261204/verify-in-process-ide.mjs \
  --app "APPS/CrispBASIC SDLIDE.app" SDLIDE_RECOVERY_RESULTS
```

For the SDLIDE Load File dialog, set `CRISPBASIC_IDE_CHOOSER=1` with
`--app`. The verifier types `chooser file.bbc`, opens it, saves an edit
and runs it. It compares every saved byte, verifies that the startup file
`hello.bbc` still has its original bytes, and saves an image of the chooser.

```sh
CRISPBASIC_IDE_CHOOSER=1 node validation/ide-e2e-20261204/verify-in-process-ide.mjs \
  --app "APPS/CrispBASIC SDLIDE.app" SDLIDE_CHOOSER_RESULTS
```

For the packaged SDLIDE Cross Reference add-in, set `CRISPBASIC_IDE_ADDIN=1`
with `--app`. The verifier selects Cross Reference from Utilities, waits
for the child to scan the program and draw its results, then quits SDLIDE
through File → Exit with the add-in still open. The result includes images
of both menus and the digest of the add-in shipped in the app.

```sh
CRISPBASIC_IDE_ADDIN=1 node validation/ide-e2e-20261204/verify-in-process-ide.mjs \
  --app "APPS/CrispBASIC SDLIDE.app" SDLIDE_ADDIN_RESULTS
```

For a TouchIDE file-list tap, set `CRISPBASIC_IDE_TAP=1` with `--app`.
The verifier supplies a press and release on `hello.bbc` through the
renderer's BASIC `MOUSE` operation. It checks the resulting program bitmap
and the original file bytes. This exercises TouchIDE's tap handling with
synthetic pointer samples. Physical touch input needs a separate device
check.

```sh
CRISPBASIC_IDE_TAP=1 node validation/ide-e2e-20261204/verify-in-process-ide.mjs \
  --app "APPS/CrispBASIC TouchIDE.app" TOUCHIDE_TAP_RESULTS
```

The edit scenario exports the checked tokenized program as `saved.bbc`.
Pass that file to `--reopen` in a second invocation to put the saved bytes
in a fresh preview workspace. SDLIDE displays the restored remark before
Run. TouchIDE launches the restored file through its file list. Both
checks compare the resulting bitmap and confirm that the saved file bytes
survive the run. On macOS, adding `--hidden-cocoa` to SDLIDE's reopen
probe exercises the Run menu with a hidden Cocoa editor. The child uses
SDL's dummy video driver to keep its window off the desktop.

```sh
CRISPBASIC_IDE_EDIT=1 node validation/ide-e2e-20261204/verify-in-process-ide.mjs \
  --app "APPS/CrispBASIC SDLIDE.app" SDLIDE_SAVE_RESULTS
node validation/ide-e2e-20261204/verify-in-process-ide.mjs \
  --app "APPS/CrispBASIC SDLIDE.app" SDLIDE_REOPEN_RESULTS \
  --reopen SDLIDE_SAVE_RESULTS/saved.bbc
```

The optional contrast preview uses the pipe renderer and embeds standalone
macOS Node.js. For comparing colours, this preview draws active and
disabled glyphs directly with distinct palette colours. It records the
adjustment in its build receipt and keeps a separate preview workspace.

```sh
node validation/ide-e2e-20261204/build-ide.mjs CONTRAST_OUT --only SDLIDE --readable-menus
node validation/ide-e2e-20261204/bundle-macos.mjs CONTRAST_OUT \
  .build/sdl/native/macos-arm64/runtime-ide NODE_DISTRIBUTION APPS SDLIDE
```

## Reproduce

On macOS, `npm run test:compiler:sdl-native` and
`npm run test:bundle:sdl-native` default to the SDL dummy display and run
in the background. Set `SDL_VIDEODRIVER` explicitly to select another driver.

```sh
npm ci                                   # PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1
npm run build:sdl:native
npm run stage:sdl-fonts -- --upstream .build/BBCSDL \
  --runtime-pack .build/sdl/native/macos-arm64/runtime \
  --output .build/sdl/native/macos-arm64/runtime-fonts
npm run stage:ide -- --upstream .build/BBCSDL \
  --runtime-pack .build/sdl/native/macos-arm64/runtime-fonts \
  --output .build/sdl/native/macos-arm64/runtime-ide
node validation/ide-e2e-20261204/build-ide.mjs OUT
node validation/ide-e2e-20261204/headless.mjs SDLIDE OUT/SDLIDE \
  .build/sdl/native/macos-arm64/runtime-ide NEW_SDLIDE_RUN_DIR
node validation/ide-e2e-20261204/headless.mjs touchide OUT/touchide \
  .build/sdl/native/macos-arm64/runtime-ide NEW_TOUCHIDE_RUN_DIR
node validation/ide-e2e-20261204/headless.mjs touchide OUT/touchide \
  .build/sdl/native/macos-arm64/runtime-ide NEW_FILE_RUN_DIR --new-file
```

For the windowed reproduction with the macOS input probe:

```sh
swiftc -O validation/ide-e2e-20261204/wininput.swift -o OUT/wininput
node validation/ide-e2e-20261204/drive.mjs --exe OUT/touchide --cwd DIR --out RUN \
  --pack .build/sdl/native/macos-arm64/runtime-ide &
DRIVE_OUT=RUN WININPUT=OUT/wininput \
  validation/ide-e2e-20261204/session.sh compiled touchide SHOTS PIDFILE
```

`PIDFILE` holds the pid of the renderer's `bbcsdl`, the child of
`RUN/renderer.pid`. For SDLIDE, add `--arg=-t --arg=<file>` and use the `sdlide`
steps. Keep the toolbar images and add-ins produced by `build-ide.mjs` beside
the SDLIDE executable. TouchIDE starts in the directory containing its own
executable.


## Linux x64 TouchIDE directory sort

The locked editor assigns `Sort%% = FN_sortinit(0,0)` at record 36. At
record 327, `FNdirscan` uses that address to sort the directory entries by
type and name, leaving index zero and the entries beyond `C%` untouched.
On Linux x64 the locked library returns an address in its assembled routine.
The native compiled TouchIDE build preserves the initializer and uses the
compiler's bounded ascending sort at that single call. The builder checks
the editor and library hashes, the initializer, the count and both operands.

The [Linux x64 sort receipt](receipts/linux-x64-touchide-directory-sort.json)
records the original SDL interpreter's output for the checked-in fixture,
including equal names, a high-byte name and both slice endpoints. Its command
requires a staged SDL runtime containing the locked `lib/sortlib.bbc`.
`node --test tests/compiler-ide-rest-core.test.mjs` replays those bytes on
the compiled route and checks that altered hashes or call sites are refused.

## Windows previews

Dispatch the compiled desktop IDE workflow with `windows-x64` or
`windows-arm64`. Each job first executes a small CrispBASIC-generated DLL
through the native Windows bridge. It then builds the pinned SDL runtime and
both editor DLLs with the toolchain for that runner. The editor and renderer
share the SDL process, with display operations still handled by BBCSDL.

The ZIP contains `CrispBASIC SDLIDE.exe`, `CrispBASIC TouchIDE.exe` and a shared
`Resources` directory. Extract the whole ZIP. Each launcher creates its
workspace and preferences under `%LOCALAPPDATA%/CrispBASIC IDE Preview` and runs
BBCSDL and launched BASIC programs in an owned Windows Job Object. The previews
ship the DejaVu fonts and their notices. The optional reference font layer is
available separately through the existing staging command.

The workflow archives a ZIP after the relocated applications pass the dummy SDL
replays. It also measures SDLIDE menus in a hidden window using the Windows SDL
driver. The separate results artifact contains the timings and build receipts.
