# Compiled graphics request ABI

The independent C99 compiler supports interactive graphics on `wasm32-wasi`,
`wasm32-brickwright` and explicitly opted-in native C99 applications. The
application remains generated machine code; its
host handles graphics, keyboard/mouse state, waits and sound. The shared SDL
host uses the existing pinned BBCSDL implementation for those services.

Programs that use an interactive feature declare metadata `graphicsHostABI: 1`
and may import `crispbasic_graphics.request`. Ordinary console and VDU-only
programs do not acquire a graphics import. Native graphics adds
`graphicsTransport: 'native-pipe'` and uses the pipe protocol below instead of
a WASM import. Other compiler targets report a
mapped `unsupported-graphics-target` diagnostic for this syntax. Their console,
VDU, replay and device contracts remain as described in the target catalog.

## ABI version 1, operation revisions 1 and 2

The import has this exact WebAssembly signature:

```c
int32_t request(int32_t operation, const int32_t *args, int32_t arg_count,
                int32_t *results, int32_t result_count);
```

All five parameters and the returned status are `i32`. The signature is
unchanged in operation revision 2. Arguments for operations 1–15 and all
results contain signed little-endian 32-bit integers in the application's
exported memory. Operation 16 instead reads `arg_count` raw bytes from the
argument pointer; the pointer's WebAssembly type is still `i32`. It does not
read an array of 32-bit character values or a NUL-terminated C string.
A zero status indicates success. A nonzero status produces
a compiled runtime error at the current source location; a host exception
remains a host execution error. An absent provider is an explicit host error.

Every request flushes preceding C stdout before entering the host. A display
provider must preserve that order through its decoder and service a query only
after the earlier VDU commands. `POINT` and `TINT` therefore observe the same
ordered state as the preceding drawing statements. A custom provider supplies
its own documented device behavior.

| Operation | BASIC form | Arguments | Results |
| --- | --- | --- | --- |
| 1 | `POINT(x,y)` | x, y | nearest palette index; host's out-of-range value |
| 2 | `TINT(x,y)` | x, y | pinned BBCSDL packed RGB value; host's out-of-range value |
| 3 | `INKEY n`, `INKEY$(n)` | signed timeout in centiseconds, or negative key query | key/state result; -1 is no character/true key state |
| 4 | `GET`, `GET$` | none | keyboard byte |
| 5 | `MOUSE x,y,b` | none | x, y, buttons |
| 6 | `WAIT n`, `WAIT` | centiseconds; omitted argument becomes -1 | none |
| 7 | `SOUND c,a,p,d` | channel, amplitude, pitch, duration | none |
| 8 | `ENVELOPE` | fourteen values in BASIC source order | none |
| 9 | `SOUND OFF` | none | none |
| 10 | `MOUSE ON n`, `MOUSE ON` | cursor type; default 0 | none |
| 11 | `MOUSE OFF` | none | none |
| 12 | `MOUSE TO x,y` | x, y | none |
| 13 | `POS` | none | text cursor column |
| 14 | `VPOS` | none | text cursor row |
| 15 | `GET(x,y)`, `GET$(x,y)` | text column x, text row y | pinned BBCSDL packed character bytes; -1 when unavailable |
| 16 | `WIDTH(string$)` | 0–65,536 raw string bytes; argument count is byte length | width in BBC graphics units |

Request arities are exact except for WIDTH's bounded byte payload. A host
validates the operation, both ranges and both counts before reading or writing
application memory or calling a provider. Fixed arrays remain bounded by
fourteen arguments and three result values. The 65,536-byte text limit is an
explicit graphics-host resource bound: longer strings fail, never truncate.

Operations 1–12 are revision 1; revision 2 appends 13–16. The current SDL pack
advertises `compiledGraphics: {version: 1, revision: 2, operations: 16,
maxArguments: 14, maxTextBytes: 65536, maxResults: 3, ordered: true}` in its
verified build receipt. `_crisp_sdl_request_revision()` returns 2. An older
pack with request exports but no revision export is revision 1; it can still
serve operations 1–12. `createSDLStream().supportsOperation(op)` identifies
supported operations and refuses unknown revisions or unavailable operations
before accessing mailbox memory. A byte-only stream remains usable after such
an admission refusal. `graphicsRevision` reports the runtime's revision.

For WIDTH, `onGraphics(16, bytes, context)` receives an owned `Uint8Array`.
Every other operation retains its signed-number-array callback arguments;
all callbacks still return signed-number arrays. The worker snapshots and
validates bytes before awaiting a provider. SDL stages WIDTH in a dedicated
65,536-byte mailbox, orders it against the same published VDU boundary, and
charges pending text bytes to `maxQueuedBytes`. No guest pointer reaches a
custom provider, and byte payloads are never UTF-8 encoded or decoded by the
transport.

## Native pipe transport version 2

`runCompiledNativeGraphics` uses two POSIX pipes: fd 3 for requests and fd 4 for
replies, identified by `CRISPBASIC_GFX_REQ_FD` and `CRISPBASIC_GFX_RES_FD`.
The request header is exactly 28 bytes. Every field is little-endian:

| Offset | Type | Meaning |
| --- | --- | --- |
| 0 | uint32 | `0x32474243`, ASCII `CBG2` |
| 4 | int32 | Operation 1–16 |
| 8 | int32 | Argument count; WIDTH counts bytes |
| 12 | int32 | Exact result count |
| 16 | int32 | Payload bytes: argument count × 4, or WIDTH's byte count |
| 20 | uint64 | Cumulative bytes written to stdout before this request |
| 28 | byte array | Complete argument payload |

Replies contain `0x32524243` (`CBR2`) at offset 0, signed status at 4 and
result count at 8, followed by signed i32 results at 12. A nonzero status
returns no results and causes a source-mapped compiled runtime diagnostic.
The signature version and operation revision remain 1 and 2 respectively;
this transport version prevents an older unwatermarked pipe executable from
being mistaken for an ordered one.

Requests are synchronous, one at a time. The host checks both counts against
the shared operation catalog before consuming payload bytes. It rejects
unknown operations, invalid lengths, overlapping traffic, regressing or
unreachable stdout watermarks, and truncated packets. The watermark must
identify exactly the output preceding a query. `fflush(stdout)` alone cannot
establish delivery order across two separate pipes.

Every preceding asynchronous `provider.onOutput` must finish before
`provider.request`. Provider results must be an exact signed-i32 array or
`Int32Array`, or an explicit `{status, results}` object. Undefined results,
out-of-range values and non-integers are errors; nothing is coerced or filled
with zero. WIDTH remains an owned `Uint8Array`; provider mutation cannot
change captured evidence. Provider exceptions, stream errors and external
cancellation abort pending callbacks, terminate the compiled child and wait
for it to be reaped. Timeout/output/request budgets remain finite even if a
provider ignores its cancellation signal.

Native request traces additionally have a cumulative `maxGraphicsBytes`
budget, defaulting to 16 MiB and configurable from 1 byte through 64 MiB.
Every accepted request charges its 28-byte header and complete argument
payload before invoking the provider. The independent request-count limit
still applies. Repeated maximum-size WIDTH calls therefore cannot retain
unbounded payload history, and zero-argument operations also charge their
headers. Exceeding either limit is a host failure with the already completed
operation trace and output attached; the rejected operation has no provider
effects.

The host runs on Linux/macOS. Windows CRT inheritance for additional Node
pipes is not qualified and is refused before spawning. The generated Windows
graphics entry also fails explicitly. This transport changes no WASM ABI,
and does not make desktop graphics available on compact/device targets.

## Language details

Arguments evaluate and convert once, left to right, before any request is
made. A bad early value prevents later argument expressions and the host
operation. `SOUND` narrows channel to signed 16 bits, amplitude to signed
8 bits, and pitch/duration to unsigned 8 bits. Each `ENVELOPE` argument narrows
to signed 8 bits. The host receives those canonical values as signed `i32`.

`GET$` returns a one-byte string, including NUL and bytes above 127.
`INKEY$` returns an empty string exactly when the integer result is -1;
otherwise it returns the low byte. The statement `MOUSE x,y,b` samples once
before resolving its first destination, then assigns numeric variables or
array elements in order. An earlier assignment can therefore affect the
index of a later destination.

Screen `GET` differs from keyboard `GET`: its result preserves the pinned
renderer’s packed character bytes, including multi-byte UTF-8 when that mode
is enabled. Screen `GET$` converts a negative result to an empty string and
otherwise reads the little-endian packed bytes through the first NUL. A zero
screen result is therefore empty, whereas keyboard `GET$` with byte zero is
a one-byte NUL string. Text-window origins, cursor direction, screen bounds
and pending cursor wrapping remain BBCSDL behavior.

WIDTH calls the original SDL string-width service. It filters VDU control
sequences as that service does, uses the current bitmap or selected font,
and returns **graphics units**, not pixels or JavaScript string length. Empty
strings, NUL, high bytes and partial VDU sequences are passed with their exact
byte length. Every new operation observes all earlier display commands;
WIDTH also performs an explicit display fence before the font-width request.

`TIME` and `TIME=` retain the existing compiled host monotonic-clock behavior.
`WAIT` uses the graphics host so the browser main thread can continue processing
events and presenting frames. User source should not infer precise scheduling
latency from centisecond arguments.

Revision 2 is available to custom producers and to compiled BBC source on both
WASM graphics targets. The compiler emits `POS`, `VPOS`, `GET(x,y)`,
`GET$(x,y)` and `WIDTH(string$)` through the same ordered host requests.
Targets without the graphics ABI continue to refuse these forms. File `GET$#`
and a fourth `MOUSE` destination remain
outside this protocol. Ordinary `INPUT` keeps its existing finite-input
contract; keyboard requests use the graphics provider's input path.

## Qualification

`tests/compiler-graphics-core.test.mjs` verifies target boundaries, parser
forms, metadata and expression type discovery. `tests/compiler-graphics.test.mjs`
builds real modules for both WASM targets and checks exact request sequences,
NUL/high-byte output, empty key strings, argument failures, source errors,
MOUSE assignment order and the absence of unnecessary imports. It compares
the public direct and asynchronous worker hosts with Node's independent WASI
implementation, reading real stdout at request time to check C stdio flushes.
Actual SDL display, input and audio execution is qualified separately.

Revision-2 transport tests use independent hand-encoded guest modules to
exercise exact raw text bytes, empty and maximum-size strings, invalid guest
pointers/counts, worker payload validation, queue limits and cancellation.
`scripts/test-graphics-protocol-browser.mjs` executes those ABI contracts in
actual page and worker hosts, including repeated WIDTH calls after a provider
mutates its byte snapshot, late replies after cancellation, deadline errors,
worker disposal and the cross-origin-isolation boundary. Every run writes a
source-hashed `graphics-protocol-browser-<engine>.json` receipt. A cleanup
failure fails both the test and its receipt. This custom-provider gate is
independent of the SDL renderer and the BBC source emitter.

The SDL interaction browser suite includes 44 text queries in five groups
inside each target's readback case: mode/TAB/cursor order, text windows,
Latin-1 and packed UTF-8 characters, control-byte filtering, empty strings,
the 65,536-byte width boundary, and changed font-cell metrics. It compares
the actual host services with separately executed full SDL BASIC and fixed
byte/value anchors. The same source is also compiled for each WASM target,
executed through the production worker and SDL host, and compared byte for
byte with the interpreter. Receipts retain separate `hostTextQueries` and
`compiledTextQueries` records, source/C/WASM identities, operation traces,
and display cleanup results. See the
[qualification checkpoint](../validation/graphics-text-queries-20261201/README.md)
for the exact source revisions and executed versus pending gates.
