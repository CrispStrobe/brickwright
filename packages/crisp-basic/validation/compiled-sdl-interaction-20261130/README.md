# Compiled SDL interaction and native desktop qualification

Candidate: [PR 29](https://github.com/CrispStrobe/crispbasic/pull/29), branch
`work/compiled-sdl-interaction-20261130`.

This increment adds a two-way graphics contract for actual compiled WASM
applications and native full-interpreter SDL packages for macOS ARM64/x64 and
Windows x64. Windows ARM64 independent C compilation has a separate native
execution gate. The [acceptance manifest](hosted-acceptance.json) requires
**41 successful current-head jobs** across six workflows. Hosted qualification
is pending at this record's initial capture; previously successful revisions
do not qualify the new source.

## Reconciliation before implementation

- PR 26 was integrated as `b642b59508d2ab9272f9d24f89830a59e6dae550`
  after all 37 required jobs, selected steps, review state and composed merge
  tree passed verification. Downloaded browser artifacts were checked against
  their SHA-256 identities and frozen source inputs.
- PR 27 supplies the existing live VDU stream, Windows SDK build path and
  platform continuation. This candidate starts from its exact
  `9e32d22ee2f118b744b0e7e77885d4be3579e6ba` source and preserves its history.
  It must integrate first; this PR must then target `main` and verify the
  composed tree again before merging.
- Redundant PR 21 was closed after its changes were confirmed already present
  on `main`; its branch was retained. Other active source branches were
  inventoried so their changes were not silently replaced or duplicated.
- Newly arrived PR 28 (`824a04adb6599c670b0bf6c00784b1bc933d5dcc`)
  was incorporated with its history intact. Its explicit Linux selections in
  SDL package tests preserve their intended behavior on macOS and Windows;
  its streaming deadline adjustment is retained. The final 41-job gate covers
  the combined source before integration into `main`.

Incremental source checkpoints are remote Git commits. The compiler branch
and desktop branch are retained as additional parents of integration commits,
so the intermediate implementation history remains reachable.

## Shared graphics behavior

`wasm32-wasi` and `wasm32-brickwright` can import the optional typed
`crispbasic_graphics.request` ABI. Ordinary output-only modules acquire no
graphics import. The initial operation set is `POINT`, `TINT`, `GET`/`GET$`,
`INKEY`/`INKEY$`, `MOUSE`, cursor controls, `WAIT`, `SOUND`, `SOUND OFF` and
`ENVELOPE`.

The compiled worker flushes its preceding output and waits synchronously for
the reply. Its JavaScript parent awaits the SDL request without blocking the
browser. The SDL mailbox is ordered against the VDU ring's published byte
position; readback and input therefore observe preceding drawing. The pinned
BBCSDL renderer, mouse/key queue, sound queue and synthesizer perform the work.

Both sides validate operation, argument/result counts, signed values, memory
boundaries and request order. Bytes and arguments are copied at ownership
boundaries. Separate queue and request budgets bound work. Worker deadlines
and cancellation abort a pending display request, retain the committed output
prefix and release SDL workers, timers, event listeners and owned audio.

Review identified two concrete issues before qualification: a shutdown wake
could be consumed before a later display semaphore wait, and physical Escape
was not checked by the compiled polling loops. Deterministic C interleavings
cover the queue/semaphore shutdown paths. Real browser Escape events compare
the compiled error with the independent source interpreter's error 17.

The exact import and conversion rules are in
[the ABI contract](../../docs/compiled-graphics-abi.md), and the public API is
documented in [GRAPHICS.md](../../GRAPHICS.md).

## Validation requirements and local evidence

After the desktop integration, Escape fix and PR 28 intake, the source suite
passed **361/361 tests with no skips**, and desktop packaging/workflow contracts
passed **29/29**. The C cancellation and SDL stream suite passed **19/19**;
its native probe forces 13 queue, semaphore, Escape, background and final-event
interleavings. These counts describe separate suites and must not be added
together as unique test coverage.

The initial source/host implementation passed 353 source tests, eight actual
compiled graphics tests, and 12 real interactive browser tests in each of
Chromium, Firefox and WebKit. Those browser runs compared both compiled WASM
targets with independently executed full SDL BASIC, including exact raw
bytes, whole-canvas pixels, real keyboard and mouse events, nonzero audio PCM,
and cancellation of blocked input, waits, queries and a full sound queue.
They are a recorded baseline, preceding the final Escape fix and desktop
source-loader integration.

Final local browser qualification passed **105/105 tests with no skips**:
**35 tests per engine**, comprising 15 offline
application tests, six live stream tests and 14 interactive tests, all against
the same freshly built runtime. The interactive suite builds **22 actual
applications**, eleven fixtures for each WASM target. It adds Escape during
`GET`, positive `INKEY` and `WAIT` to the baseline checks. Test receipts retain
source, runtime and compiled artifact hashes; absent runtimes or browsers
fail the suite instead of producing successful skips. Chromium 151.0.7922.34,
Firefox 153.0 and WebKit 26.5 all executed the same runtime. Independent
artifact verification matched all nine receipts, 62 source files against
producer commit `68296e2886ca6a4ed202f0168588caa651579c20`, 22 interactive
compiled applications and 19 runtime payload/notices files. The final
transport suite passed **20/20** tests; the 679-file vendor export passed
the same **361/361** source tests. A subsequent native fixture pointer-width
correction and current-documentation updates do not alter any of those
62 browser/runtime/compiler inputs; their original producer identity remains
explicit in the receipts.

Complete logs, the nine browser receipts, exact runtime/application artifacts,
screenshots and diagnosed earlier failures are saved separately on
[the evidence branch](https://github.com/CrispStrobe/crispbasic/tree/evidence/compiled-sdl-interaction-20261130/validation/compiled-sdl-interaction-20261130).
The archive includes all runtime notices. The browser suite tests cancellation
with a full sound queue; the C interleaving probe separately tests cancellation
during the first audio-open fence. Neither establishes physical speaker or
device behavior.

The [native desktop evidence](../native-desktop-sdl-20261130/README.md)
records a real Linux static-dependency build and 27 program executions
(nine fixtures, one direct and two relocated package runs each), plus a
Windows x64 cross-build with complete PE validation and system-only DLL
imports. Those observations do not substitute for the three hosted native
desktop execution jobs. Each native job must exercise the same nine semantic
fixtures, relocation, resource lookup, binary bytes, architecture identity,
retained notices and normal-exit cleanup. macOS additionally verifies the
packaged Mach-O signatures. Windows ARM64 compiler qualification must build
and execute actual ARM64 PE applications using the pinned native toolchain.

## Reproduction

```sh
npm test
npm run test:compiler:graphics
npm run test:sdl-stream
npm run build:sdl:web
npm run test:bundle:sdl-web
npm run test:sdl-stream:browser
npm run test:sdl-interaction:browser
```

Set `CRISPBASIC_BROWSER=firefox` or `webkit` for the other engines. Firefox
audio qualification uses a real software audio sink and a display server;
CI installs those dependencies and runs it under Xvfb. Build commands use
the pinned Emscripten 3.1.64 SDK. The desktop reproduction commands and
dependency locks are in [SDL-BUNDLING.md](../../SDL-BUNDLING.md).

## Boundaries

- Interactive compiled graphics currently supports the two WASM targets.
  Native SDL packages embed the full interpreter; they do not turn every
  independent C99 or compact target into an SDL application.
- Native Windows ARM64 SDL remains absent. Its new C compiler execution gate
  is a different capability from an ARM64 SDL runtime package.
- Ordinary compiled `INPUT` uses finite supplied input. Screen-character
  `GET(x,y)`, `WIDTH(string$)` and other unsupported compiler forms remain
  explicit diagnostics.
- Linux WebKit is browser-engine evidence, not actual macOS Safari or iOS
  qualification. Physical-board displays/peripherals and human desktop
  device behavior require separate testing.
- Native software-renderer/dummy-audio tests establish actual rendering,
  readback and queue behavior. Browser PCM checks establish real nonzero
  synthesizer output; neither proves a user's physical speakers.
- macOS packages use ad-hoc signed runtime images; Developer ID,
  notarization and store distribution are separate release work.

See [PLATFORM-SUPPORT.md](../../PLATFORM-SUPPORT.md) for the complete target
distinctions. Merge only after every required job and step actually succeeds
at the current head, reviews permit merging, and the composed merge tree is
verified. Do not force-push, bypass a gate or change repository settings.
