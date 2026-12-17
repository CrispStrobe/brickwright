# Compiled SDL renderer source boundary

**CBAPP-01b.1** now has a [Linux x64 SDL2 development bootstrap](compiled-app-sdl.md)
using the source boundary below, ordered VDU output and synchronous graphics
readback. Its main-thread display and compiled worker use
[cooperative cancellation](compiled-app-host.md#cooperative-cancellation)
and join before renderer destruction. **CBAPP-01b.2a** now adds provider-owned
keyboard state and cancellable GET/INKEY/WAIT, with
[headless input evidence](../validation/compiled-app-sdl-input-20261213/README.md).
**CBAPP-01b.2b.3a** adds owned SOUND/ENVELOPE synthesis and SDL audio output.
This document retains the original renderer extraction rationale and records
the added input and audio source boundaries. Physical keyboard/layout/IME
behavior, mouse and audio devices, reusable instances and graphical package
delivery remain separate work.

## Checked source boundary

The source pin is BBCSDL `6c302988ee2a08c5f9a65fa3eb8e76bcacc6079f`, with
per-file identities in [the SDL lock](../sdl/upstream.lock.json). On 13 December
2026 the following hash-checked sources were compiled and combined into a
relocatable object with `cc -r`:

| Source in the pinned tree | Responsibility |
| --- | --- |
| `src/bbcvdu.c` | VDU/text/graphics, cursor and readback |
| `src/bbcvtx.c` | Teletext and flash state |
| `src/flood.c` | Flood fill |
| `src/SDL2_gfxPrimitives.c` | Shapes, bitmap characters and transforms |
| `src/SDL2_rotozoom.c` | `rotateSurface90Degrees` and `zoomSurface`, required by gfx |

The combined object had no undefined references to `basic`, `expr`, `lexan`,
`xeq`, `error` or `trap`. Its unresolved dependencies were SDL/TTF, libc/libm,
renderer state, font arrays and optional graphics callback slots. This is
object-level evidence: final linking, dependency inspection and SDL execution
remain required.

Reuse `xeqvdu_`, `vduchr_`, `vtint_`, `getcsr_`, `getchar_` and `getwid_`.
Apply the existing [Linux renderer patches](../sdl/patch-upstream.mjs),
including the cursor guard and software bitwise rectangle behavior, before
comparing with the qualified reference. Raw upstream output alone does not
establish parity with the repository's patched renderer.

Provide owned state using the declarations in pinned `include/bbcsdl.h`:

- Window/renderer, clipping, presentation and platform state.
- Font cache, character map, user characters and the two built-in font tables.
- Text/graphics geometry, palette, VDU flags, cursor and drawing state.
- Pan/zoom state and optional GL/render-flush function slots.

Do not link the complete `bbdata_x86_64.nas` data object. Its common data
section contains the system-variable table and function table, with pointers
to interpreter operations such as `loadn`, `loads`, `expr`, `lexan`, `token`
and `xeq`. Section garbage collection does not separate those tables from the
renderer globals within that section.

Extract only the necessary built-in font data into generated C, preserving
upstream notices and checking source markers, counts and canonical digests:

| Table | Canonical data | SHA-256 |
| --- | --- | --- |
| `bbcfont` | 2,048 bytes | `6395ccd7052e97f115b6fea9d1a16befcb33b609404c94f1c0321d9db90d1e52` |
| `ttxtfont` | 5,120 16-bit words, encoded little-endian for hashing | `52035cd2e3bd22d67bc613466b6d603f7962a3c147c3ce68f5af39e876518a84` |

`SDL2_rotozoom.c` embeds `stb_image` and `dr_mp3` implementations. Preserve
their source notices and inspect the final link map before deciding whether
those components are retained. The final package inventory must follow the
actual linked objects and libraries.

## Bootstrap and execution acceptance

Use pinned `bbcsdl.c` as a reference for renderer creation, target textures,
presentation and initialization. Its complete `main` allocates interpreter
memory, loads BASIC and starts an interpreter thread, so it is not the AOT
bootstrap. Its KILL-flag shutdown also relies on interpreter polling.

The new bootstrap should keep SDL rendering on the main thread and execute
the generated entry on a joined worker. Its ordered queue must acknowledge
readback only after preceding VDU bytes are applied. On close, set a
synchronized cancellation flag and wake outstanding callbacks; join the
worker before releasing renderer/context state.

The CBAPP-01b.1 qualification requires:

1. Link the generated program and provider separately. Inspect the final link
   map and symbols for the compiled entry and absence of an interpreter or
   interpreted request dispatcher.
2. Execute mode changes, text, primitives, palette and POINT/TINT, cursor,
   character and WIDTH readback. Compare exact VDU bytes, request ordering
   and pixels with the pinned reference, including software bitwise drawing.
3. Close during a compute-only loop and pending readback; verify cancellation,
   worker join and no access after context destruction.
4. Reject capabilities outside the implemented provider and missing
   dependencies before producing a runnable result. The original renderer
   slice refused keyboard and WAIT; CBAPP-01b.2a admits those operations as
   described below. Record dummy/software or Xvfb evidence separately from
   an actual desktop window session.

## Keyboard and wait source boundary

The provider [`input.c`](../sdl/app/input.c) adapts the pinned scancode table
and SDL event-to-byte mappings into separately owned state. It retains the
upstream copyright/Zlib notice and marks the adapted code; the new queue and
ownership code is BSD-3-Clause. The builder hashes and snapshots this source
and its header, compiles a separate input object, and records the input license
and behavior under provider `sdl2-renderer-audio-v1` alongside the audio
adaptation below.

The source inventory for this adaptation and its independent comparison is:

| Pinned source | Role | SHA-256 |
| --- | --- | --- |
| `src/bbcmos.c` | Keyboard ring, `rdkey`, negative INKEY table, GET/INKEY and WAIT reference semantics | `e5cf8f4009f0b62ffcf6370cc63947be9ebf10fa4ee5741ef7587d23ba68b406` |
| `src/bbcsdl.c` | SDL text, special-key, Escape and mouse-wheel event mappings | `70a852f1a4816eab8b120e9def7cfe40f89355ca62faa554f05cd92cf480ed13` |
| `src/bbexec.c` | Interpreter WAIT statement, including the omitted argument becoming `-1`; independent reference source | `b15e0841d5bb8211016455427340c4fbbecc962136668e251481efa669d722d2` |
| `include/bbcsdl.h` | Shared renderer declarations used by the extracted provider | `e8074ea35917a89f3b3c7241209d46312cd977e108b8337e32e2f83f097faa6b` |

The first two files are hash-checked reference inputs in each development
build. Their full modules and the interpreter's `bbexec.c` are not linked into
the application. `bbexec.c` is also pinned in the lock and was checked for the
independent WAIT investigation. The separately generated BASIC translation
unit calls the direct host and remains the only authored-program execution
path.

The input adapter uses a 256-cell/255-entry byte ring with drop-newest overflow.
It preserves SDL UTF-8 text bytes and the reference's control/function/navigation
key mappings. Provider-owned held-key state uses the complete negative INKEY
table, including paired modifiers and the three mouse-button queries; focus
loss clears that state. Negative INKEY identity values `-129..-255`
return 115. GET/INKEY queue reads remain separate from the committed byte
stream supplied by the line editor below.

The main-thread mailbox services timed or blocked requests incrementally while
continuing to pump SDL events. It retains borrowed request buffers until a
reply or controlled cancellation. Bare/negative WAIT yields, zero WAIT lasts
at least one millisecond, and nonnegative WAIT/INKEY durations use defined
unsigned 32-bit millisecond multiplication. Actual pinned-interpreter probes
confirm the reference's duration wraparound, including four milliseconds for
`WAIT 429496730`; this provider does not inherit the upstream C expression's
signed overflow. The
[input record](../validation/compiled-app-sdl-input-20261213/README.md) contains
the reference execution identities and observed durations.

Escape clears queued bytes and quiets audio when acknowledged, then is
reported as BASIC error 17 at a typed request. An active error handler can recover; without one, the
existing compiled entry exits with status 1. Window close and signals use
controlled cancellation instead: they wake pending GET/INKEY/WAIT callbacks
and join the worker before renderer destruction. The original compute-only
and readback cancellation paths remain in place.

The [development guide](compiled-app-sdl.md#build-and-run) includes an arrow-key
example and runnable build commands. Its qualification covers synthetic SDL
event delivery, reference byte mappings, queue/timer boundaries and shutdown.
Synthetic held-key checks do not establish physical keyboard or IME behavior;
that acceptance remains open alongside input-device and desktop-window tests.

## Mouse source boundary

[The mouse adapter](../sdl/app/mouse.h) preserves the Zlib notice for the
adapted `EVT_MOUSE` and `EVT_MOUSETO` cases in `bbcsdl.c` and cursor aliases
from `mouseon` in `bbcmos.c`. The same source identities in the table above
cover those routines. The implementation widens intermediate products for
reads, validates dimensions before division and preserves the Linux x64
unsigned pointer arithmetic for warps. The renderer computes a shared
destination rectangle for display and mouse conversion. It measures the
window drawable independently of the current texture target.

The display thread owns input events, cursor replacement and shutdown.
It borrows the original cursor, frees its own replacements and restores the
original visibility. The direct callback ABI already defines all four
operations. Only request 5 accepts three results. The development launcher
can inject a close during any of these pending requests.

## Line editor source boundary

[`line-input.c`](../sdl/app/line-input.c) adapts the pinned `bbcmos.c` `osline`
algorithm into a bounded, allocation-free state machine. It retains the
upstream Zlib notice, and independently owned state/callbacks use BSD-3-Clause.
The provider owns editing and echo; generated BASIC owns field parsing,
prompts and final CR/LF output. `copkey_` from the linked renderer toggles
Insert/overtype state and its cursor. Screen-copy/history and clipboard
commands explicitly fail outside the admitted subset.

The [differential harness](../tests/compiled-app-sdl-line-map.test.mjs)
extracts `osline`, cursor handling and VDU framing from independently
hash-verified pinned source. It compares all echoed and committed bytes
and mode flags, including insertion, deletion, UTF-8 byte stepping and the
255-byte limit, under AddressSanitizer and UndefinedBehaviorSanitizer.
The [SDL integration suite](../tests/compiled-app-sdl-line-input.test.mjs)
compares real compiled applications with the pinned interpreter and verifies
pending-read shutdown through the real SDL event queue.

The original host/control tables remain ABI 1. The separate optional input
table and `crispbasic_app_run_with_input` entry distinguish byte success,
EOF, Escape and provider failure. Main-thread editor state survives a blocked
worker callback until it returns or is cancelled; the worker joins before
that state is destroyed. Capture identity `-1` records byte reads separately
from graphics operations. These changes do not link the full interpreter's
input module, allocate a second BASIC runtime, or qualify reusable instances.

## Audio source boundary

The owned [audio adapter](../sdl/app/audio.c), with declarations in
[`audio.h`](../sdl/app/audio.h), uses the same hash-checked `bbcmos.c` and `bbcsdl.c`
identities recorded above. It adapts the noise, integer frequency, amplitude
and harmonic tables; the `envel`, `sound`, `quiet`, `note`, `tone` and `stick`
routines; startup waveform generation, stereo mix and default tempo; and
the callback's block/surplus framing. The original routines retain their
Zlib notice. New state ownership and SDL device glue use BSD-3-Clause.
The complete `bbcmos.c` and `bbcsdl.c` modules remain reference inputs and
are not linked into the application.

The adapter owns four bounded note queues, 16 envelope definitions, waveform
storage, synthesis accumulators and callback surplus. It preserves the
pinned signed channel/byte and unsigned pitch/duration widths, the low-four-bit
envelope alias, flush/synchronization/hold rules, integer sample arithmetic
and default tempo `&45`. Pitch is governed by the pinned table rather than
the separately implemented browser sound scheduler. A narrowed amplitude
below `-15` or negative signed envelope `ALA`/`ALD` target fails with error
255 at the provider boundary before state mutation, avoiding an out-of-range
access in the pinned level-table algorithm. The host treats that result as
a provider failure, cancels the worker and exits with process status 70;
it is not a recoverable BASIC `ON ERROR` path. Ignored channel bits retain
their earlier no-op.

The reference's queue-full `sound` loop calls `trap()`. The adapter instead
leaves request 7 pending in the main-thread mailbox while events continue
to run. Its SDL callback consumes sound state independently and never locks
that mailbox. Close cancels the borrowed request and wakes the BASIC worker;
final audio-state destruction follows worker join and callback termination.
Device initialization,
opening and format failures follow the same fatal provider path. Removal of
the owned SDL output device also marks failure and cancels pending work.
No interpreter polling or silently successful missing-device path is used.

SOUND OFF clears queued/active notes and closes the device. It additionally
discards callback surplus to prevent stale samples after reopen, while
retaining the pinned envelope/noise/level state within the process.
Acknowledged Escape performs the same quiet operation before error 17,
matching pinned `trap`/`xtrap` and allowing a handler to recover from a full
indefinite sound queue. OFF, Escape and removal can close the device before
the BASIC worker exits; device close joins the callback, and storage remains
owned until final shutdown has joined the worker. END, QUIT and other program
completion close without automatically draining notes. The full host still
admits only one BASIC invocation per process.

The headless qualification compares complete PCM bytes with a separately
extracted, hash-checked pinned implementation and observes the production
executable's SDL callback through a test-only interposer. The ordinary
application has no PCM-capture launcher option. See the
[audio execution record](../validation/compiled-app-sdl-audio-20261214/README.md)
for exact inputs, results and limits; matching pitch alone is insufficient.
Physical window, input and audio acceptance remains CBAPP-01b.2b.3b.

Window/input/audio cleanup and owned BASIC allocations still need the wider
[CBAPP-02 lifetime acceptance](../COMPILED-APP-ROADMAP.md#cbapp-02--compiled-entry-event-loop-and-lifetime).
