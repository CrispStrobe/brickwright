# Shared live SDL and platform continuation

## Reconciled starting point

Work starts at PR #26, `ce539981c69a147c348d8301bbdaee75f105b8b9`,
which contains PR #25 and the prior scalar RETURN, shared SDL replay,
Windows/WASM, target qualification, and GPIO pin changes. All 55 observed
remote branch tips were compared before implementation. The eight remaining
divergent branches retain historical qualification evidence, not newer
implementation. Main was `73ba4b79b676aa1285d38446b62cadff8c2d8be7`.

No PLAN.md or ROADMAP.md exists at that revision. The outstanding work is
listed in PLATFORM-SUPPORT.md. This continuation preserves the separate
qualification of the existing PRs by using a new branch above PR #26.

## Delivered increment

[PR #27](https://github.com/CrispStrobe/crispbasic/pull/27) adds live graphics
without introducing a second VDU renderer. Both compiled WASM targets can
send their binary standard output into the existing BBCSDL `oswrch` decoder
while the program is still running. Direct execution exposes synchronous
stdout/stderr callbacks; worker sessions accept asynchronous callbacks and
wait for each accepted chunk before producing the next.

The worker acknowledgement channel and SDL ring each hold at most 64 KiB.
The JavaScript queue defaults to 1 MiB and has an explicit configurable
limit. Byte snapshots preserve NUL, high bytes, fragments, ordering and
partial output on failure. Cancellation and deadlines can interrupt a
producer waiting for the consumer. Capturing the renderer's byte stream is
optional; it is separate from the compiled application's output limit.

`close()` drains the decoder and retains the display and rendering loop.
`dispose()` releases SDL-owned threads/resources before terminating the
remaining JavaScript worker pool. Startup cancellation also releases workers
allocated after the public startup promise rejects. Each runtime maps SDL's
legacy `#canvas` selector to the supplied canvas without renaming DOM nodes
or changing another runtime's target.

The offline page also has orderly cancellation/failure/departure cleanup,
first-click audio activation, safe handling of failed capture exports, and
protection against a late runtime starting after Stop. Final-frame completion
waits for ordinary SDL presentation rather than reporting completion as soon
as the quit event is read.

The full SDL builder resolves `emcc`, `embuilder` and `em-config` through the
shared shell-free resolver, including Windows Python entry points and paths
containing spaces/metacharacters. The existing Windows job now requires a
fresh complete SDL web build and verifies tool/input/artifact provenance and
retained notices. The SDL browser job requires Chromium, Firefox and Linux
WebKit, including actual PCM audio and exact canvas pixels.

Windows executable validation now checks complete PE headers, section bounds,
non-overlap and alignment, image bounds, and a nonzero entry point backed by
executable file bytes. Header-only files, truncated images and entry points
in BSS/padding are rejected. This structural validation does not establish a
new native Windows ARM64 compiler route.

API contracts and remaining boundaries are in [GRAPHICS.md](../../GRAPHICS.md),
[COMPILED-WASM.md](../../COMPILED-WASM.md), [SDL-WEB.md](../../SDL-WEB.md), and
[PLATFORM-SUPPORT.md](../../PLATFORM-SUPPORT.md).

## Local verification

All six SDL browser suites used the same freshly built pinned Emscripten
3.1.64 runtime. Receipts bind the tested source files, application artifacts,
runtime and complete canvas pixels by SHA-256. Counts below overlap; they
are not a unique-test total.

| Check | Observed result |
| --- | --- |
| Source suite | 330 passed, zero skipped |
| Compiler suite | 268 passed; 31 explicit optional local toolchain skips |
| Compiled WASM host/worker/adversarial contracts | 50 passed, zero skipped |
| SDL stream, page and C ring contracts | 25 passed, zero skipped |
| Workflow policy | 22 passed |
| Exact consumer/vendor export | 638 files verified; 330 source tests passed |
| Chromium 151.0.7922.34 | 15 offline + 6 live tests passed |
| Firefox 153.0 | 15 offline + 6 live tests passed |
| Linux WebKit 26.5 | 15 offline + 6 live tests passed |

Both application targets render before an infinite producer finishes, and
both completed applications match direct full-SDL source execution in raw
bytes and complete 640 by 512 canvas pixels. The separate offline replay
comparison uses seven geometry anchors and exact full-canvas RGBA equality.
All engines produced actual nonzero SDL PCM samples. Firefox uses Xvfb for
WebGL and a real PulseAudio null sink; the checks do not replace audio
callbacks or bypass browser autoplay rules.

The live browser corpus additionally checks all 256 byte values, split VDU
commands, 161,536 exact bytes across repeated ring wraps, owned snapshots,
empty EOF, normal retained-display lifetime, active abort, a blocked 1 MiB
write, and immediate startup cancellation. It verifies worker termination,
empty pthread pools, removal of SDL event listeners, and display destruction.
A custom-ID canvas renders the real compiled graphics fixture while an
unrelated `#canvas` retains its original size and pixel value. A separate
native pthread stress test transfers 2,000,003 exact bytes through the C ring,
including forced 32-bit counter wrap, EOF and cancellation.

The PE checks include malformed-image regressions and independent real linked
images. A real pinned-Emscripten C application also verifies mixed binary
stdout/stderr callbacks, asynchronous worker delivery, and exit status 17.
Local PE structure checks do not claim Windows execution; the hosted native
Windows job provides that separate evidence.

## Reproducible evidence

The complete checksummed evidence package is retained on the
[SDL evidence branch](https://github.com/CrispStrobe/crispbasic/tree/evidence/sdl-live-platforms-20261130/validation/sdl-live-platforms-20261130).
It includes original BASIC/C/WASM applications and build commands, the actual
SDL runtime and all notices, source identities, screenshots, browser receipts,
logs, PE probes, and the prior PR integration observations. The package's
`verify-evidence.py` checks every archive member without extracting or
executing it. Browser receipts must pass and match current source/runtime
hashes before the final staging command accepts them.

The evidence branch preserves generated qualification data separately from
the implementation PR. Its manifest records the exact source snapshot and
which older standalone logs lack per-run source manifests; it does not
invent a single tested revision for those logs.

## Integration requirements and support limits

PR #25 integrated at `319489e7342999bb2afad7742005f55435de5694` after all 37
required current-head jobs passed. The integrated tree is identical to its
qualified head's tree, `01da6e6f5b5ba67957ae2e2a437d3f7d3b8f9789`.
PR #26 was then retargeted to main and retains its own qualification gate.

PR #27 requires all **37 current-head jobs across six workflows**, including
the new three-engine SDL and Windows SDL build steps. The complete contract
is [hosted-acceptance.json](hosted-acceptance.json). Integrate #26 first,
retarget #27 to main, verify the merge tree, and merge only after the entire
gate and review requirements pass. Queued, skipped, cancelled, older-head or
aggregate-only success does not qualify a required job. Local results and
the prior PRs' green checks do not replace this gate.

The 34 compiler targets, 14 flash/ROM firmware routes, and 18 logical board
profiles remain different contracts. Live SDL output does not add compiled
keyboard/mouse input, `SOUND`/`ENVELOPE`, synchronous `POINT`/`TINT` readback,
or native macOS/Windows SDL packages. Linux WebKit is not actual Safari/iOS
qualification. Board console/digital-I/O contracts do not imply general
display/peripheral drivers, and emulator/build evidence does not establish
physical-device behavior. Compact targets retain their smaller language
profile. These limits remain explicit in the platform matrix.
