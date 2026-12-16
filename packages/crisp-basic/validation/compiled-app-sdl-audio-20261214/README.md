# Compiled SDL audio qualification — 14 December 2026

This closes **CBAPP-01b.2b.3a**, the owned Linux x64 audio implementation and
headless qualification. The development provider is `sdl2-renderer-audio-v1`.
Physical window/input/audio acceptance remains **CBAPP-01b.2b.3b**. Reusable
BASIC instances, resources, distributable packages, other OS/CPU cells and
Brickwright adoption retain their separate roadmap gates.

The implementation is based on CrispBASIC
`9993a3b2223b484ec83cc37557baea65267e8533` and locked BBCSDL
`6c302988ee2a08c5f9a65fa3eb8e76bcacc6079f`. The companion
[qualification summary](qualification-summary.json) records source identities,
observed results, artifact/capture digests, reference inputs and limitations.

## Behavior and ownership

Generated BASIC calls the existing direct host ABI; the provider implements
SOUND, ENVELOPE and SOUND OFF without linking an interpreter or interpreted
dispatcher. Host, control and optional input ABI 1 are retained. The builder
checks symbols and records the native object, ELF, link map, shared libraries,
source hashes and original notices.

The engine owns four bounded channel queues, envelopes, oscillators, waveform
tables and callback surplus. It lazily opens a 44,100 Hz stereo signed-16
little-endian SDL device, requesting 1,024-frame buffers. A full SOUND queue
leaves its producer pending while the display processes events. The callback
never acquires the host mailbox lock. Window close wakes the producer; final
audio storage destruction follows worker join and callback termination.
SOUND OFF, acknowledged Escape and device removal may close the callback
earlier. END does not drain queued notes.

Synthesis preserves pinned Linux x64 sample arithmetic, pitch/noise tables,
default tempo `&45`, synchronization, hold, flush and signed-byte narrowing.
Values that would index beyond the pinned amplitude table fail explicitly.
Invalid/unavailable devices and removal of the owned output cause provider
failure (process status 70), with no silent fallback. Escape remains BASIC
error 17 and quiets audio before an error handler can recover.

## Independent PCM and actual SDL execution

The deterministic comparison extracts the original mixer and callback from
hash-locked upstream files; it never reads the new implementation. It retains
upstream notices, promotes static state for reset, returns pending before the
original blocking SOUND, and discards callback surplus on OFF according to
the documented owned-host contract. These adaptations are recorded separately.

It passed **4,954 pulls and 43,370,700 exact PCM bytes** across **3,604 requests**,
including every pitch/channel, all 256 synchronization combinations,
finite/infinite notes, hold/flush, live envelope changes and split sample and
callback boundaries. It checks **32 pending full queues**, **382 malformed or
unsafe refusals**, and three live SDL device cycles. The provider has ASan/UBSan
instrumentation. Only the original oracle object disables signed-shift UBSan:
its unchanged mixer shifts negative sample sums, while the provider defines
that arithmetic explicitly.

The unchanged production ELF is relocated and executed with an empty PATH.
Real SDL disk callbacks produce captured PCM that is compared byte for byte
with the independent mixer. A separate pinned BBCSDL interpreter run checks
its executable and patch identities, then compares VDU bytes and captured
PCM independently. Callback counts can differ between processes: every
observed post-startup byte is compared, without claiming equal total playback
duration or onset latency.

SDL's disk driver can write all-zero buffers while a newly opened device is
paused. Tests verify and record only bounded whole 1,024-frame startup buffers,
plus bounded whole 2,205-frame pre-enqueue blocks for the interpreter. They
cannot discard nonzero samples or interior silence and still require varying
PCM. Initial captures that exposed this distinction remain in local artifacts;
concise byte mismatch reports replace an excessively large Buffer diff.

Integration checks also cover finite queue backpressure, OFF/reopen, close
during a saturated infinite queue, active audio with a compute loop, and
sound during WAIT. Synthetic Escape during a full queue and INPUT LINE enters
the real SDL event queue; recovery submits another nonflushing SOUND, proving
previous indefinite notes were cleared. Missing-device/unsafe-amplitude cases
require failure and no later BASIC output. ENVELOPE and ignored channels do
not acquire an unavailable device.

The removal test separately links a qualification launcher that wraps real
SDL open/close calls to obtain the actual device ID. Unrelated output/capture
removal must leave a fifth SOUND pending. Owned removal must close exactly
one callback, cancel the borrowed request, return status 70, prevent error
handler continuation and join the worker under ASan. The production ELF has
no wrappers or event-injection hook. Physical hot-plug is not qualified.

The shipped [soundboard](../../examples/compiler/compiled-app-sound.bas) and
[descriptor](../../examples/compiler/compiled-app-sound.json) run after
relocation with an empty PATH, draw a startup pixel with POINT result 2,
produce SDL disk PCM, poll keyboard/mouse input and join the worker on close.

## Regression results and limits

| Qualification | Observed result |
| --- | --- |
| New PCM, audio integration and removal checks | 14 passed, zero failures/skips |
| Existing renderer/keyboard/mouse/line-input SDL suites | 54 passed, zero failures/skips |
| Portable source suite | 883 passed, four external/platform skips |
| Workflow contracts | 122 passed, zero failures/skips |
| Native interpreter parity, including TIME$ | 1,931 passed, zero failures/skips |
| WebAssembly interpreter parity | 1,745 passed, zero failures, 34 unavailable-WASI-compiler skips |
| Full live corpus | 168 programs, 344 C emissions, 328 reviewed refusals, 164 interpreter executions, 170 compiled executions, 154 exact comparisons, zero failures |

The final combined 14-check run follows receipt-metadata improvements and
trailing-whitespace cleanup. The summary verifies all current implementation
and test-source hashes. Earlier passing runs remain distinct diagnostic
records; they are not added to the unique test count.

Execution uses Linux x64 dummy video/software rendering and real dummy/disk
audio callbacks. Physical desktop devices and distributable packages remain
separate gates.

The initial broad compiler run had **3,450 passes, five failures and 78
unavailable-toolchain/platform skips**. Two failures were stale WASM array
assertions, reproduced on clean base `9993a3b`: existing browser array-handle
support already admitted those operations. Replacement negatives retain real
unsupported cases; complete affected files passed **37/37** and **16/16**.
All compiler implementation modules remain byte-identical to the base.

The other three failures were the local LeakSanitizer fatal/ptrace error,
also reproduced by an empty C program. Focused replay of precisely those
checks with `ASAN_OPTIONS=detect_leaks=0` passed **3/3**, retaining ASan and
UBSan. No source/CI sanitizer setting or existing limit was relaxed. This is
not a single clean full-suite result and makes no leak-freedom claim.

The summary distinguishes the broad run and focused corrections. Native/WASM
interpreter parity and hosted qualification are separate results; requested
CI labels are not execution evidence. A successful PR test merge does not
automatically qualify a later moving main branch.

## Reproduction

Use the Linux x64 prerequisites in [the provider guide](../../docs/compiled-app-sdl.md).
With SDL2/SDL2_ttf development files and pinned SDL/native/WASM interpreters staged:

```sh
export CRISPBASIC_REQUIRE_APP_SDL=1
export CRISPBASIC_REQUIRE_APP_SDL_REFERENCE=1
export SDL_VIDEODRIVER=dummy
export SDL_RENDER_DRIVER=software
export SDL_AUDIODRIVER=dummy
npm run test:compiled-app:sdl
npm test
node --test .github/tests/*.test.mjs
npm run test:compiler
npm run test:compiler:parity
npm run test:compiler:wasm-parity
npm run audit:corpus
```

Tests select SDL's disk driver explicitly for captures and retain their
source/argument/environment/artifact receipts under
`.build/native-sdl-qualification/`. System SDL libraries remain required.
