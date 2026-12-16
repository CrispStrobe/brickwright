# Compiled SDL line-input qualification on 14 December 2026

The Linux x64 development provider runs compiled BASIC `INPUT` and `INPUT LINE`
with a bounded display-thread editor. This record covers **CBAPP-01b.2b.2**
using SDL dummy video, software rendering and synthetic SDL events. It records
editing, prompts, field parsing, line termination, Escape recovery,
cancellation and the supplied graphical form. Physical keyboards, layouts,
IME composition, desktop devices and distribution need separate qualification.

The [application suite](../../tests/compiled-app-sdl-line-input.test.mjs)
passed **19 tests without failures or skips**: 11 application cases and eight
nested comparisons with the actual pinned interpreter. The separate
[editor harness](../../tests/compiled-app-sdl-line-map.test.mjs) compared
**12,348 key sequences** under AddressSanitizer and UndefinedBehaviorSanitizer.
The [test log](native-tests.log) and [compact execution receipt](qualification-summary.json)
retain these results and the exact tested source and artifact identities.

## Reproduce

Install the [SDL development dependencies](../../docs/compiled-app-sdl.md#build-and-run)
and the reference builder's NASM, SDL2_net and zlib dependencies, then run both
focused groups from the repository root:

```sh
npm run build:sdl:native
CRISPBASIC_REQUIRE_APP_SDL=1 CRISPBASIC_REQUIRE_APP_SDL_REFERENCE=1 \
  SDL_VIDEODRIVER=dummy SDL_RENDER_DRIVER=software SDL_AUDIODRIVER=dummy \
  node --test --test-concurrency=1 \
  tests/compiled-app-sdl-line-map.test.mjs \
  tests/compiled-app-sdl-line-input.test.mjs
```

Full receipts are regenerated under
`.build/native-sdl-qualification/compiled-app-sdl-line-input/` and
`.build/native-sdl-qualification/compiled-app-sdl-line-map/`. Each application
build retains compiler/linker commands, source and license digests, its link
map, dependency inventory, generated C, normal executable and any separate
test executable. Each run retains VDU bytes, request JSONL and stderr. The
compact receipt records hashes and counts of those complete files without
embedding the full build records or long request lists.

The local run used GCC `cc (Debian 14.2.0-19) 14.2.0`, SDL **2.32.4**,
SDL_ttf **2.24.0** and Node **v24.24.0**, with local SDK path overrides.
The interpreter and extracted reference functions come from BBCSDL
`6c302988ee2a08c5f9a65fa3eb8e76bcacc6079f`, verified against
[`sdl/upstream.lock.json`](../../sdl/upstream.lock.json). The executable
reference includes the repository's existing renderer patches.

## Application and interpreter results

The provider is `sdl2-renderer-input-v3`. Its compiled entry is
`crispbasic_app_run_with_input`, using host ABI 1, control ABI 1 and the
separate optional input ABI 1. The display thread owns the 255-byte line,
editing state and echo. The compiler receives committed bytes ending in CR,
performs field parsing and emits the final CR/LF. Incomplete lines remain
inside the provider.

The [qualification launcher](../../tests/fixtures/compiled-app-sdl-line-input-driver.c)
relinks the host and launcher with a test-only hook and pushes real SDL events.
The production build has no event-injection hook. All eight comparisons below
matched the interpreter's **complete VDU/output byte stream**, including
prompts, edit echo and cursor-control bytes.

| Fixture | Observed result |
| --- | --- |
| Shared numeric and quoted fields | `12` and `blue, sky` are parsed from one line; `INPUT LINE` preserves `red, green`; subsequent `GET` receives queued Z (90). |
| Cursor movement and editing | Home, End, Left, Right, Backspace, Delete and Ctrl-U produce `a!bXY`, `!efix-tai` and an empty third line. |
| Line termination | LF is ignored; each Enter commits one line, including an empty line; later `GET` receives T (84). |
| Insert/overtype | Switching to overtype and back to insertion produces `abXY!ef`. |
| UTF-8 editing | Character movement and deletion produce `Aé!`, retained as bytes `65,195,169,33`. |
| Full line | After 257 A bytes, insertion at the start produces B followed by 254 A bytes; later `GET` receives Q (81). |
| Escape recovery | The partial line is abandoned; the handler sees error 17 and an empty queue, accepts `fresh`, then reads G (71). |
| Supplied form | Edited name `Chris`, count `3` and caption `Native form` complete the graphical application and its final `GET`. |

For ordinary input, the reference receives the same initialized SDL events
through BASIC `SYS "SDL_PushEvent"` calls in a reference-only prefix. The
full-line comparison uses a binary `*EXEC` script so the editor's limit can be
checked independently of the keyboard queue's separate 255-byte capacity.
The compiled run supplies its text in paced SDL chunks.

For Escape, a qualification-only shared helper is loaded into the pinned
interpreter. It supplies partial text and schedules Escape with an SDL timer
after 200 ms; the BASIC error handler supplies fresh input. Exact VDU equality
includes the echoed partial line and subsequent recovery. The interpreter
retains its own line editor, event pump and error trap. The helper and numbered
reference source identities are recorded with the case.

## Independent editor comparison

The source harness extracts `osline`, `copkey_`, VDU byte framing, key constants
and flags from hash-checked upstream files. It compares committed bytes, every
echo byte, final flags and pending VDU state with the owned editor. The
**12,348 sequences** cover empty input, ASCII edits, both insertion modes,
253–260-byte boundaries and bounded UTF-8 character sequences. They compared
**23,764,168 echo bytes** successfully.

Three malformed UTF-8 cases separately check the owned editor's bounds and
termination. Five unsupported-command cases check explicit refusal without
committing a partial line. These eight controls are separate from reference
parity. Another **24 failure controls** exercise output failures, invalid
renderer flags and failed Insert handling. All passed under ASan and UBSan.
This harness qualifies the editing algorithm and VDU framing; the application
cases above supply actual SDL software-renderer execution.

## Form application and relocation

The unchanged [form descriptor](../../examples/compiler/compiled-app-line-input.json)
builds the [authored BASIC example](../../examples/compiler/compiled-app-line-input.bas)
with optimization level 2. Injected editing changes `Chrix` to `Chris` and
`30` to `3`, then supplies `Native form`. The application prints
`Hello, Chris!`, its caption and the final key prompt, reads X (88), and exits
with status **0** after worker join. Its 637 VDU bytes match the pinned
interpreter with SHA-256
`ca170ae81ea46ccd85f99bba4ada7c2e4b781fb5e330aafc0836f3c408ffbbc7`.

Before the final `GET`, the probe reads each circle centre:

| Point | Observed colour |
| --- | --- |
| `POINT(130,400)` | 2 |
| `POINT(260,400)` | 2 |
| `POINT(390,400)` | 2 |
| `POINT(520,400)` | 0 |

The normal build produces a **159,072-byte ELF**. That production executable
was copied alone into a new directory and run with `PATH` pointing to an empty
directory. A close at byte-input capture identity `-1` returned process status
**130**, entry status **-3** and an empty callback result list; stderr confirms
worker join before renderer destruction. Its relocated bytes retain SHA-256
`ae9c7a5bec03d8dec48bb1683ed030d45250e6d65a56d2b190912f99428f7f89`.
The separate completed-form probe has SHA-256
`11af284b98c99d20f6ce670b0cbbe55896c4a506297c0852f97943d65914524c`.
The receipt identifies both binaries and their individual runs. Required SDL
shared libraries remain available to both executions.

## Errors, cancellation and remaining limits

The compiled Escape case queues stale input around the Escape event and
verifies that it is flushed before the handler receives a fresh line. Without
a handler, Escape returns BASIC failure and process status **1**. A window
close during a partially edited line bypasses `ON ERROR`, exposes no committed
prefix, records callback status **-3** without results and joins the worker.
The full-line, caught-Escape and active-close cases also ran under ASan.
Leak detection remains disabled for the existing process lifetime of BASIC
storage and renderer scratch allocations.

History, screen-copy and clipboard commands remain unavailable. A Tab event
in active input produces the explicit provider diagnostic, callback status
**255** and process status **70**, without BASIC error recovery or a committed
line. Physical keyboards, layouts, IME composition and extended editing
controls still need qualification. Audio, resource delivery, reusable instances
and distributable packages remain open. The recorded `nativePackage`,
`desktopWindowQualified`, `resourceDelivery` and `reusableInstances` flags are
false. Other operating systems and CPUs require their own provider and
execution evidence.

## Receipt identities

The [compact receipt](qualification-summary.json) includes the tested source
hashes, each build and request-trace identity, all eight reference results,
the editor result and both form executable identities. The full local
application receipt is 826,377 bytes; the editor receipt is 2,392 bytes.

| Recorded artifact | SHA-256 |
| --- | --- |
| Full application execution receipt | `eef7c04a670da39eb5e1c4c091262b29ecb77f05006bceed86310ae113081cc2` |
| Full editor comparison receipt | `95b08cb1b5272ca9e22f7531c7418995d17374641a9c92e16664d318d67294f8` |
| Saved application test log | `60b586dcec2f61961ba214b1a353ddc60b169dd26196711fed76a7aee17365f4` |
| Pinned interpreter executable | `88de13185617a0da9422059dad797a28a88aa426896a9c6e896add75af6dedf8` |
| Pinned interpreter runtime receipt | `f1763d8fefd54d8f742f08d800e27e2881a1dd079db67632f8da3aa665d43af5` |
