# Compiled SDL application development host

The Linux x64 development builder links an admitted BASIC program directly
with the pinned BBCSDL renderer and SDL2. The resulting ELF executable runs
the program as generated native code. It does not need Node, Python, a BASIC
interpreter, a graphics pipe or an interpreted request dispatcher to execute.
It does need the SDL2/SDL2_ttf system libraries and their dependencies.

The host supports drawing and readback (**CBAPP-01b.1**), keyboard input
and cancellable waits (**CBAPP-01b.2a**), mouse polling and cursor
controls (**CBAPP-01b.2b.1**), bounded line editing (**CBAPP-01b.2b.2**)
and owned SOUND/ENVELOPE queues (**CBAPP-01b.2b.3a**).
The SDL event loop keeps running during `INPUT`, `GET`, `INKEY`, `WAIT`
and a SOUND request waiting for queue space.
Its [input qualification](../validation/compiled-app-sdl-input-20261213/README.md)
uses a software display and synthetic SDL events. Physical keyboard layouts,
IME composition and actual input/audio device behavior remain unqualified.
Resource delivery, reusable
BASIC instances and distributable packages remain open in the
[compiled application roadmap](../COMPILED-APP-ROADMAP.md).
The public `app build` command continues to report `app-host-unavailable`:
this builder does not satisfy its complete package contract.

## Build and run

On Linux x64, install a C99 compiler, Git, binutils, pkg-config, SDL2 and
SDL2_ttf development packages. For a Debian/Ubuntu development machine:

```sh
sudo apt-get install build-essential git binutils pkg-config libsdl2-dev libsdl2-ttf-dev
node scripts/build-compiled-app-sdl.mjs examples/compiler/compiled-app.json \
  --output app-sdl
./app-sdl/app
```

The builder checks the descriptor, source and capability requirements before
invoking the toolchain. It fetches the pinned BBCSDL source when needed,
verifies every selected source digest, and emits the same `direct-c-v1`
program and host header as `app emit-c`. It compiles the generated program
and provider as separate C translation units. The output directory must be
new. A failed build removes its own incomplete output; the final `app` name
is published only after link and dependency inspection succeed.

The example finishes promptly after drawing and printing its observations.
Capture the completed drawing and the exact callback traffic with:

```sh
./app-sdl/app --snapshot frame.bmp \
  --capture-vdu output.vdu --capture-requests requests.jsonl
```

`frame.bmp` is an RGB capture of the BASIC drawing surface, without the
presentation cursor. `output.vdu` records exact consumed bytes, including
NUL and high bytes. Each JSONL request records its sequence, preceding VDU
byte count, operation, arguments, status and results. WIDTH arguments are
bytes; other arguments are signed 32-bit words. A pending request cancelled
by window close has status `-3` and no result values.
Byte-input callbacks use capture identity `-1`, with one committed input byte
in the successful result. This diagnostic identity is not a graphics opcode.
Line-editor echo is included in the VDU capture and its byte counts.

For automated execution without a desktop session:

```sh
SDL_VIDEODRIVER=dummy SDL_RENDER_DRIVER=software ./app-sdl/app \
  --snapshot frame.bmp --capture-requests requests.jsonl
```

The bootstrap selects SDL's software renderer. A dummy-driver or Xvfb run
establishes automated drawing and event-loop behavior; it does not qualify
an actual desktop window session, GPU driver, installer or store package.

To try keyboard input in a desktop window, build the
[interactive example](../examples/compiler/compiled-app-input.bas):

```sh
node scripts/build-compiled-app-sdl.mjs examples/compiler/compiled-app-input.json \
  --output app-sdl-input
./app-sdl-input/app
```

Focus the window, use the arrow keys to move the circle, and press Q to quit.
The source combines held-key queries, a byte-queue poll and `WAIT 2` between
updates. Its descriptor declares `bbc.vdu`, `bbc.keyboard` and `clock`.
Closing the window cancels the compiled program and joins its worker.

To draw with the [mouse example](../examples/compiler/compiled-app-mouse.bas),
build and run the same way.

```sh
node scripts/build-compiled-app-sdl.mjs examples/compiler/compiled-app-mouse.json \
  --output app-sdl-mouse
./app-sdl-mouse/app
```

Hold the left button to paint or the right button to erase. Press Q to quit.
The example asks SDL for a crosshair and moves the pointer to the middle of
the drawing area at startup.

## Implemented operations and refusals

| Interface | Development host behavior |
| --- | --- |
| VDU bytes | Ordered text, screen modes, palette, user characters and drawing through the pinned, locally patched renderer |
| POINT, TINT | Pixel readback after all earlier VDU bytes; POINT uses the active palette |
| POS, VPOS | Reference cursor normalization and text-window-relative coordinates |
| GET(x,y), GET$(x,y) | Screen character readback, including the reference's packed UTF-8 bytes |
| WIDTH | Counted strings up to 65,536 bytes, including NUL, high bytes and VDU command filtering |
| GET, GET$ | Wait for the next queued keyboard byte while the display continues to pump SDL events |
| INPUT, INPUT LINE | Edit a bounded 255-byte line, then return committed bytes for compiled BASIC's field parsing |
| INKEY, INKEY$ | Poll or wait for a queued byte; negative arguments select the pinned BBCSDL held-key/button or identity query |
| MOUSE x,y,b | One sample of BBC graphics coordinates and button bits |
| MOUSE TO x,y | Request a pointer warp in BBC graphics units |
| MOUSE ON, MOUSE ON n, MOUSE OFF | Show and select a system cursor or hide the pointer |
| SOUND channel,amplitude,pitch,duration | Queue a note using the pinned BBCSDL synthesis rules; wait for space while SDL continues pumping events |
| ENVELOPE | Define one of the 16 owned, byte-valued envelope slots |
| SOUND OFF | Clear queued/active notes, close the audio device and discard callback surplus |
| WAIT | Cancellable centisecond delay; negative values yield and zero waits at least one millisecond |
| TIME, RND initialization | Monotonic elapsed centiseconds supplied by the direct host |
| Escape report operation 21 | Error-handler notification; keyboard Escape is reported at the next typed request or byte read |
| END, QUIT, BASIC errors | The generated entry returns its status; the worker joins before renderer destruction |
| Window close, SIGINT, SIGTERM | Cooperative cancellation, callback wakeup and joined worker shutdown |

The builder rejects resource entries and other targets before it creates a
runnable result. Raw VDU bytes can encode services that
the compiler cannot infer statically. Bell, printer and paged-input controls
therefore fail explicitly at execution. Custom mode dimensions are bounded
by the renderer's owned screen texture; invalid dimensions also fail.
These failures do not select an interpreter or another provider.

The descriptor's `clock` capability permits TIME, RND initialization and WAIT;
`bbc.keyboard` permits INPUT, INPUT LINE and the admitted GET and INKEY forms.
`bbc.sound` permits SOUND, ENVELOPE and SOUND OFF. Dynamic BASIC, files,
SYS, guest assembly and native module loading retain the existing
[application-profile refusals](../COMPILED-APPS.md).

## SOUND and ENVELOPE

Build the [sound example](../examples/compiler/compiled-app-sound.bas) with
its descriptor, which declares `bbc.sound` alongside its drawing and clock
requirements:

```sh
node scripts/build-compiled-app-sdl.mjs examples/compiler/compiled-app-sound.json \
  --output app-sdl-sound
./app-sdl-sound/app
```

For automated execution without display or audio hardware, select SDL's
dummy drivers explicitly:

```sh
SDL_VIDEODRIVER=dummy SDL_RENDER_DRIVER=software SDL_AUDIODRIVER=dummy \
  ./app-sdl-sound/app --close-after-ms 1000 --capture-requests sound-requests.jsonl
```

The provider implements direct requests **7** (four SOUND arguments), **8**
(14 ENVELOPE arguments) and **9** (SOUND OFF, no arguments). Host, control
and optional input tables remain ABI 1. Each of four channels holds at most
four notes, including the active note. A fifth SOUND stays pending until
the callback advances the queue. The display thread keeps processing events,
so window close can cancel even a queue blocked behind duration 255, the
reference's indefinite-note value.

Arguments retain the pinned C widths: the channel word is narrowed to signed
16 bits, amplitude and envelope values to signed bytes, and pitch/duration to
unsigned bytes. The envelope number selects its low four bits. The channel
word retains the reference's flush, synchronization and hold behavior;
channels with any `&E000` bit set are ignored before opening a device.
The synthesizer uses the pinned integer frequency, noise, amplitude and
harmonic tables, with default tempo `&45`. Its note clock is 20 Hz and its
envelope clock is 100 Hz. In this pinned SDL table, tone pitch 100 is about
261.6 Hz and pitch 0 is silence; channel 0 retains its noise mapping. The
separate browser sound scheduler does not define this provider's pitch or
PCM behavior.

The bounded provider refuses a narrowed fixed amplitude below `-15` and
negative signed ENVELOPE amplitude targets (`ALA` or `ALD`) before changing
sound state or opening a device. The host reports the provider diagnostic,
cancels the worker and exits with status **70**; BASIC `ON ERROR` does not
recover these provider faults. These cases would
address the pinned synthesizer's level tables outside their valid range.
Tempo, voice and stereo controls outside these three requests remain outside
the compiled application profile. Raw VDU BEL also retains its explicit
unsupported-service error.

The first nonignored SOUND lazily opens SDL audio at **44,100 Hz**, **stereo**,
**signed 16-bit little-endian PCM**, requesting a 1,024-frame device buffer.
ENVELOPE and SOUND OFF alone do not open a device. Audio initialization,
opening or incompatible-format failures also terminate with a provider
diagnostic and status 70. Removal of the owned output device cancels the
application with the same failure status; unrelated device events are ignored.
Selecting `SDL_AUDIODRIVER=dummy`
is an explicit development choice and does not qualify speakers or a physical
audio device.

SOUND OFF closes the device and clears queued notes and callback surplus.
Clearing surplus is deliberate: a later SOUND must not replay samples buffered
before OFF. Envelope definitions and the pinned noise/level state survive
OFF within the same process. Acknowledged Escape also quiets audio before
reporting BASIC error 17, following the pinned trap behavior. An error handler
can therefore queue new notes without inheriting a full indefinite queue.

SOUND OFF, Escape or device removal may close a device while BASIC is still
running; closing waits for its SDL callback. During final shutdown the host
joins the BASIC worker, closes any still-open device and releases owned audio
state before destroying the renderer. **Program completion does not drain
queued sound.** A program that needs to hear a note finish must keep running
for its required duration, for example with WAIT, before ending.

The [source boundary](compiled-app-sdl-extraction.md#audio-source-boundary)
describes the adapted synthesis routines and independent PCM comparison.
The [audio execution record](../validation/compiled-app-sdl-audio-20261214/README.md)
records qualification separately from physical device acceptance. PCM
inspection uses qualification harnesses; the production launcher has no
PCM-capture option.

## Line input

Build the [editable form](../examples/compiler/compiled-app-line-input.bas)
to enter a name, a numeric circle count and a caption:

```sh
node scripts/build-compiled-app-sdl.mjs examples/compiler/compiled-app-line-input.json \
  --output app-sdl-form
./app-sdl-form/app
```

The display thread owns a 256-byte editor buffer containing at most 255 input
bytes and a terminating CR. It consumes the same bounded SDL keyboard queue
as GET/INKEY. Return commits the line; the provider then supplies its bytes
without exposing a partially edited answer. The compiler emits prompts,
parses comma-separated and quoted fields, and writes the final CR/LF.
Remaining queued keys remain available to subsequent INPUT or GET calls.

Backspace, Delete, Left/Right, Home/End, Insert/overtype and Ctrl-U use the
pinned BBCSDL editing and redraw rules. UTF-8 cursor steps follow the active
renderer mode. The limit counts bytes, so a multi-byte character uses several
positions. At capacity, additional characters are ignored; insertion within
the line keeps the reference's bounded suffix behavior. LF is ignored by
the interactive editor; Enter supplies CR, avoiding duplicate empty answers.

Screen-copy/history controls and clipboard commands are outside this first
editor slice. Tab, Shift-Tab, Up/Down and Ctrl-V fail explicitly with a
provider diagnostic and process status 70. This does not qualify OS paste,
physical keyboard layouts or IME composition. It does support ordinary SDL
text events, including UTF-8 bytes, under the established queue limit.

Escape discards the partial line and queued input, quiets audio, then reports BASIC error
17 through the separate [status-bearing input table](compiled-app-host.md#optional-status-bearing-byte-input).
An active handler may recover and request a new line. The original host and
control ABI 1 tables retain their layouts and behavior. Window close and
signals use cancellation, wake the pending read and join the worker before
destroying editor or renderer state. No partially committed result appears
in the cancellation trace.

## Mouse coordinates and cursor control

Declare `bbc.mouse` for `MOUSE x%,y%,buttons%`, `MOUSE TO x%,y%`,
`MOUSE ON [type]` and `MOUSE OFF`. The display thread samples one position
and one button mask for each read. Motion and button events from other
windows are ignored. A button press or release supplies its own coordinates
even if the pointer has not moved. Focus loss clears held buttons.

| Button | Mask in `buttons%` | Held query with `bbc.keyboard` |
| --- | --- | --- |
| Left | 4 | `INKEY(-10)` |
| Middle | 2 | `INKEY(-11)` |
| Right | 1 | `INKEY(-12)` |
| X1, X2 | 8, 16 | None |

The pointer position uses the same graphics origin as `POINT`. With an
unscaled MODE 8 display and the default origin, the top left is `(0,1022)`
and the bottom left is `(0,0)`. A pixel spans two graphics units on each
axis. For example, `MOUSE TO 201,301` lands at `(200,300)` when the driver
honours the request. A shifted origin can produce negative coordinates.
The host converts window points to drawable pixels and then maps through
the presented rectangle. Resizing keeps the aspect ratio, centres the image
and crops at the minimum scale of 1. Mouse coordinates can extend outside
the BASIC surface, including in the margins.

`MOUSE ON` selects the arrow. Types 0 through 11 select SDL2 system cursors.
BBC aliases 130 through 137 map to 5, 6, 7, 8, 9, 9, 10 and 11. An unsupported
type produces a provider error. The host frees only cursors it created and
restores the original cursor and visibility during shutdown. Drivers without
system cursors, including SDL dummy, support visibility alone and log this
limitation. A compositor can constrain or ignore a warp. The next read uses
the position reported by SDL.

The example uses polling. A fourth `MOUSE` destination and `ON MOUSE`
event handlers remain outside the compiled application profile.

## Keyboard bytes, held keys and waits

The provider owns a 256-cell ring with **255 usable byte entries**, matching
the pinned reference. It preserves arrival order and drops newly arriving
bytes when full. GET and nonnegative INKEY consume that queue; held-key
queries leave it untouched. INKEY checks for an available byte before testing
its timeout. An empty `INKEY(0)` returns `-1`, and `INKEY$(0)` returns an empty
string. GET continues waiting until a byte, Escape or cancellation arrives.

SDL text events supply their original UTF-8 bytes. The host does not convert
them to the source file's Latin-1 encoding or combine them into Unicode code
points: typing a character encoded as two UTF-8 bytes requires two GET calls
to read both bytes. Printable key-down events do not also enqueue a character.
Navigation, function and control keys use the pinned BBCSDL mappings; for
example, Return queues 13 and the four arrow keys queue 136–139. Modifier
combinations and mouse-wheel bytes use the same mapping. Physical layout and
IME behavior still need device qualification.

Negative INKEY uses the pinned 128-entry BBC-to-SDL scancode table. Examples
include `INKEY(-66)` for A and `INKEY(-26)` for the left arrow; `-1`, `-2` and
`-3` combine the left and right Shift, Ctrl and Alt states. The three mouse
button queries `-10`, `-11` and `-12` report left, middle and right respectively.
Held states return `-1` or `0`. Values from `-129` through `-255` return 115
(`"s"`), matching the pinned SDL identity behavior. Focus loss clears owned
held-key/button state. The source admission gate requires literal integer
INKEY arguments in `-255..2147483647`; computed arguments remain outside the
current application profile.

WAIT receives signed 32-bit centiseconds. Bare WAIT and any negative value
yield once; WAIT 0 waits at least one millisecond. Nonnegative durations use
32-bit millisecond multiplication by 10, including wraparound, to match the
observed Linux reference without reproducing its signed-overflow expression.
For example, `WAIT 429496730` has a four-millisecond duration. Nonnegative
INKEY timeouts use the same conversion, with zero retaining its immediate
poll behavior. The event loop continues to handle input, presentation and
window close while either operation waits. Scheduling can make a wait longer
than its requested duration.

Escape is acknowledged at the next typed graphics/input request or byte read.
It clears queued keyboard bytes, quiets sound and discards buffered PCM before
an active BASIC `ON ERROR` handler receives error 17
and may continue. Without a handler, the existing compiled entry reports an
unhandled error and exits with status **1**. Escape does not interrupt
a compute-only loop before its next input or typed request; window close, SIGINT and
SIGTERM use the separate cooperative cancellation path described below.

## Threading and lifetime

SDL initialization, input state, window events, rendering, presentation and
readback all run on the main thread. A joined SDL worker calls
`crispbasic_app_run_with_input`. Its byte and request callbacks use one
bounded synchronous mailbox, preserving BASIC output/request order.
The display consumes each byte before acknowledging it. A pending INPUT, GET, INKEY,
WAIT or full-queue SOUND retains the synchronous request while the main thread services events;
it does not sleep inside a blocking input callback. Request buffers remain
borrowed only for the blocked worker callback's lifetime.

The compiler's cancellation poll reads a synchronized flag. When the main
thread receives close, it sets that flag and wakes any waiting callback.
The mailbox mutex prevents cancellation from releasing a buffer while the
renderer still accesses it. The generated entry returns `-3`, outside BASIC
`ON ERROR`; the bootstrap joins the worker, closes any still-open audio device,
frees owned audio state, then destroys the renderer, condition variable and
mutex. Cooperative polling cannot interrupt an
arbitrarily long native runtime operation or blocked diagnostic-file write.
SDL's audio device lock protects the synthesizer; its callback never takes
the worker mailbox mutex. OFF, Escape and removal can close the device earlier,
but audio storage remains allocated until the BASIC worker has joined and
the callback has ended.

The process returns the BASIC status for ordinary completion, **130** for
controlled cancellation, **70** for bootstrap, provider or capture failure,
and **64** for invalid launcher options. Diagnostic stderr records the
returned BASIC status and worker join. A provider failure may cause the
entry itself to return `-3` during cleanup while the process reports **70**.
Provider faults such as invalid sound level-table arguments, device-open
failure and removal of the owned output device use this fatal cleanup path.
Keyboard Escape remains the separate catchable BASIC error 17.

For reproducible shutdown checks, the development launcher can enqueue a
real SDL_QUIT event after a deadline, or while a selected request is pending:

```sh
node scripts/build-compiled-app-sdl.mjs examples/compiler/compiled-app-cancel.json \
  --output app-sdl-cancel
./app-sdl-cancel/app --close-after-ms 100
./app-sdl/app --close-on-request 1 --capture-requests cancelled.jsonl
./app-sdl-input/app --close-on-request 6 --capture-requests cancelled-wait.jsonl
./app-sdl-mouse/app --close-on-request 5 --capture-requests cancelled-mouse.jsonl
./app-sdl-form/app --close-on-request -1 --capture-requests cancelled-input.jsonl
./app-sdl-sound/app --close-on-request 7 --capture-requests cancelled-sound.jsonl
```

These options exercise the same event handler as window close. The timed
example uses the existing deliberately endless BASIC fixture. Operations 3–6
select INKEY, GET, MOUSE and WAIT. Operations 10–12 select MOUSE ON, OFF and TO.
Capture identity `-1` selects a pending INPUT byte callback.
Operations 7–9 select SOUND, ENVELOPE and SOUND OFF.
Pending input/wait/sound cancellation records status `-3` with no result values,
wakes the callback and joins the worker.

BASIC globals and allocations still belong to one process invocation.
The upstream graphics module also retains
a process-global polygon scratch cache without an exported destructor.
CBAPP-02b.2 owns their reclamation and a future restartable instance contract.

## Source, fonts and linked dependencies

The selected source commit and hashes come from
[`sdl/upstream.lock.json`](../sdl/upstream.lock.json). The renderer objects are
`bbcvdu`, `bbcvtx`, `flood`, `SDL2_gfxPrimitives` and `SDL2_rotozoom`.
The build applies the existing Linux renderer patches, including software
bitwise rectangle handling and cursor guards. The new C adapter owns the
window, renderer, character map, palette, geometry, font/cache and drawing
state these modules need.

[`sdl/app/input.c`](../sdl/app/input.c) adapts the scancode table and event-to-byte
mappings from the same pinned `bbcmos.c` and `bbcsdl.c`. It owns the keyboard
queue, held-key/button state and pending Escape separately from interpreter
storage, and preserves the upstream Zlib notice alongside the BSD-3-Clause
ownership code. The complete upstream input modules remain reference-only;
they are not linked. See the [source inventory](compiled-app-sdl-extraction.md#keyboard-and-wait-source-boundary).

The [audio adapter](../sdl/app/audio.c) owns note queues, envelope and waveform storage, synthesis
state and callback surplus. It adapts the same pinned `bbcmos.c` tables and
sound routines plus the `bbcsdl.c` callback framing. The complete upstream
audio/interpreter modules are not linked. Adapted routines retain the Zlib
notice; the new ownership and device glue use BSD-3-Clause. See the
[audio inventory](compiled-app-sdl-extraction.md#audio-source-boundary).

The generated font C contains only the two necessary bitmap tables from
the pinned data source: 2,048 `bbcfont` bytes and 5,120 `ttxtfont` words.
Extraction verifies unique source markers, permitted NASM data directives,
element widths, counts and the canonical table digests. It retains the
original copyright and license text. The interpreter's combined assembly
data object and its function/system-variable tables are not linked.

The output includes:

- `program.c`, `crispbasic-app-host.h` and `app-plan.json` for the emitted
  program and its source/descriptor identities.
- `build-receipt.json` for compiler, SDL versions, raw and patched source
  hashes, provider inputs, font identities, commands and linked artifacts.
  Provider `sdl2-renderer-audio-v1` records the input queue, line editor,
  Escape, mouse, timer and sound contracts, supported operations and the
  adapted modules' licenses.
- `app.map`, program/final symbol inventories, ELF dynamic entries and the
  resolved shared-library inventory with hashes.
- Original upstream sources and selected SDL notices under `notices/`,
  alongside the CrispBASIC and BBCSDL licenses.

The builder requires the status-input compiled entry and refuses known
interpreter symbols in the final executable. Its receipt records whether
the `stb_image` and `dr_mp3` implementations embedded in the upstream
rotozoom source survived section garbage collection. Preserve their original
notices regardless; use the actual link inventory for any future package.

Shared libraries remain system dependencies and are not redistributed by
this builder. Their full resolved link closure is recorded; SDL may also
load platform driver modules at execution time. Packaging, platform
baselines, relocation, additional dependency notices and any replacement or
relinking obligations remain CBAPP-03/04 work. The receipt deliberately keeps
`readiness.nativePackage`, `desktopWindowQualified`, `resourceDelivery` and
`reusableInstances` false.

## Build API and qualification

`buildCompiledAppSDL(descriptorPath, outputDirectory, options)` is exported
by `scripts/compiled-app-sdl-build.mjs`. `--upstream` accepts an existing Git
checkout or a raw source tree; both must supply the pinned, hash-matching
files. `--cc` selects the C compiler. An API caller may supply `sdlCflags`,
`sdlLibs` and `sdlNotices` for a development SDK outside the system prefix.
The equivalent environment variables are `CRISPBASIC_APP_SDL_CFLAGS`,
`CRISPBASIC_APP_SDL_LIBS` and `CRISPBASIC_APP_SDL_NOTICES`, containing JSON
arrays or a component-to-notice-path object. Compiler/linker arguments are
passed as arrays without a shell.

Run the dedicated qualification with the real SDL dependencies installed:

```sh
CRISPBASIC_REQUIRE_APP_SDL=1 npm run test:compiled-app:sdl
```

For differential checks, first build the full pinned reference using
`npm run build:sdl:native`, then set
`CRISPBASIC_REQUIRE_APP_SDL_REFERENCE=1`. The Linux x64 SDL CI job requires
both providers and runs this suite under Xvfb/software rendering. The
suite compares independent readback anchors, exact output bytes and complete
RGB frames, checks text/UTF-8/control-byte behavior, inspects native symbols
and dependencies, and closes compute-only and pending-readback programs.
The input suite exercises SDL text and special-key events, owned held states,
queue boundaries, handled Escape, timer conversion and cancellation during
GET/INKEY/WAIT. It also executes the paint example, checks motion, cursor
visibility, resize and focus changes and compares pointer warps and POINT
against BBCSDL. A separate UBSan harness compares the mouse arithmetic with
the locked C handlers across window sizes, origins and zoom levels.
Reference comparisons execute the pinned interpreter; synthetic
held-key assertions establish the provider's event-state behavior and do not
qualify a physical keyboard. The
[input execution record](../validation/compiled-app-sdl-input-20261213/README.md)
separates those observations from device and package acceptance.
Missing reference prerequisites are reported as skipped unless the
require-reference flag makes them mandatory.
