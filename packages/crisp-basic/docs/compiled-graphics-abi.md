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

## ABI version 1, operation revisions 1–3

The import has this exact WebAssembly signature:

```c
int32_t request(int32_t operation, const int32_t *args, int32_t arg_count,
                int32_t *results, int32_t result_count);
```

All five parameters and the returned status are `i32`. The signature is
unchanged in operation revisions 2 and 3. Arguments for operations 1–15, 17–19 and all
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
| 17 | `*ESC ON`, `*ESC OFF` | 1 disables Escape, 0 enables it | none |
| 18 | `*SYS n` | the low byte of the C `%i` value | none |
| 19 | `@flags%` | none | the host's little-endian `@flags%` word |
| 20 | `*KEY n text` | raw bytes: key number 1–24, then the parsed definition | none |
| 21 | (runtime) Escape report mode | 1 while an error handler is active, else 0 | none |
| 22 | `SYS`, `SYS(name$)`, renderer handles (native SDL renderer only) | 1–65,536 raw bytes: an encoded SYS request | low and high 32 bits of a 64-bit value |
| 23 | `ON CLOSE/TIME/MOVE/MOUSE/SYS [LOCAL]` (runtime trap sync) | trap kind 1–5 (TIME, CLOSE, MOVE, SYS, MOUSE), handler id or 0 | none |
| 24 | (runtime) event poll | none | handler id (0: queue empty), `@msg%`, `@wparam%`, `@lparam%` |
| 40 | `*command`, `OSCLI` (host family) | raw command bytes (≤ 65,536), CR excluded | BASIC error code, 0 for success |
| 41 | `@lib$`, `@dir$`, `@usr$`, `@tmp$`, `@cmd$`, `@platform%`, last error | selector 0–7, chunk offset | byte length, then up to 8 bytes packed little-endian |
| 42 | (native runtime) directory sync | raw directory bytes (≤ 4,096) | 0 on success, else nonzero |
| 80 | `CHAIN name$`, `RUN name$` (native SDL renderer only) | raw bytes (≤ 65,536): the state that survives CHAIN, then the name | 0: the renderer is now running the chained program; else the BASIC error code |

Request arities are exact except for WIDTH's bounded byte payload. A host
validates the operation, both ranges and both counts before reading or writing
application memory or calling a provider. Fixed arrays remain bounded by
fourteen arguments and four result values (three before revision 5). The 65,536-byte text limit is an
explicit graphics-host resource bound: longer strings fail, never truncate.

Operations 1–12 are revision 1; revision 2 appends 13–16, revision 3
appends 17–20, revision 4 appends 21 and revision 5 appends 22 (SYS), 23–24
(event handlers), 40–42 (OS commands and host values), 50–53 (renderer
memory, native pipe only) and 80 (CHAIN, native pipe only); 25–39, 43–49,
54–79 and 81 and up are unassigned. `graphicsOperationRevision(op)` returns 5 for each of them. The
current SDL pack source advertises `compiledGraphics: {version: 1, revision: 5,
operations: 24, hostOSOperations: [40, 41, 42], maxArguments: 14,
maxTextBytes: 65536, maxResults: 4, ordered: true}` in its verified build
receipt. `_crisp_sdl_request_revision()` returns 5. The browser pack has no SYS
provider: it rejects operation 22 at submission, and
`createSDLStream().supportsOperation(22)` is false before the mailbox is
touched. A revision-4 pack refuses 22–24 and 40–42, a revision-3 pack refuses
21 and later, and a revision-2 pack refuses 17 and later,
before the mailbox is touched. An older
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

`runCompiledNativeGraphics` uses two binary pipes. It uses fd 3 for requests and fd 4 for
replies, identified by `CRISPBASIC_GFX_REQ_FD` and `CRISPBASIC_GFX_RES_FD`.
The request header is exactly 28 bytes. Every field is little-endian:

| Offset | Type | Meaning |
| --- | --- | --- |
| 0 | uint32 | `0x32474243`, ASCII `CBG2` |
| 4 | int32 | Operation 1–24 (22 only with the native SDL renderer) or 40–42 |
| 8 | int32 | Argument count; WIDTH counts bytes |
| 12 | int32 | Exact result count (at most 4: operation 24 returns 4) |
| 16 | int32 | Payload bytes: argument count × 4, or the byte count of WIDTH (16), KEY (20), SYS (22), OS command (40) or directory (42) |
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

The native host runs on Linux, macOS and Windows. Windows uses the two
binary CRT descriptors inherited from Node. The SDL launcher's Windows Job
Object owns the renderer and any children it starts.

With a renderer notification byte, a clear byte skips the event request.
A compiled timer handler coalesces ticks received while it runs and yields
to the interrupted program before serving another tick. Other event kinds
can still nest. This keeps a slow timer from monopolizing the statement loop.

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

## Host OS state (revision 3)

A star command at a statement-start position (line start, after `:`,
`THEN`, `ELSE`, `REPEAT`, `ERROR`, `CLOSE`, `MOUSE`, `MOVE` or `SYS`) is the
literal remainder of the physical line, exactly as the pinned tokenizer
leaves it: a following `:`, `ELSE` or `PRINT` is command text, not a new
statement. The compiler resolves that text with an independent model of the
pinned `bbccli.c` table search, `.` abbreviation and RUN fallback. Only ESC
compiles. Its argument follows the reference `onoff` rule: one leading byte
whose bits match `O` is skipped, then a C `%x` value is read; zero or no
digits means ON. More than eight significant hexadecimal digits are refused
because the stored value depends on the host C library. A blank command and
a `*|` comment are no-ops on every target and need no graphics host. Every
other command is refused as `unsupported-os-command` with its resolved
name. `*SYS` and `*KEY` compile as described below.

`*SYS n` reads `n` as C `%i` (decimal, `0x` hexadecimal or leading-zero
octal; no digits is 0) into the host's char-sized flag byte; magnitudes of
2^31 or more are refused. `*KEY n text` reads `n` with base-10 `strtol`
and must name keys 1–24 (the reference's error 251 otherwise). The text
follows the reference `parse()`: leading spaces are skipped; every leading
quote is skipped and the string ends at the next quote (so `""` is error
253); `|!` sets bit 7 of the next byte and `|c` maps `?`–`_` with `c^64`.
A missing closing quote, and a `|` that would read past the line, are
refused. The host replaces the key's definition with the parsed bytes plus
NUL, exactly as the reference stores it, so `GET`/`INKEY` expand it through
the original key reader. `@flags%` reads the host word (`*TEMPO` byte,
`*SYS` byte, `*REFRESH` byte, interpreter flag byte). Other named system
variables are refused as `unsupported-system-variable`; assignment to any of
them is refused too.

Operation 17 sets or clears the host interpreter's ESCDIS bit. With Escape
disabled, the pinned key handler queues byte 27 for `GET`/`INKEY` instead
of raising the Escape condition.

## Escape as BASIC error 17 (revision 4)

With Escape enabled, the reference raises error 17 at the next statement,
and `ON ERROR` can trap it. A compiled program with error trapping keeps the
host's Escape *report mode* (operation 21) equal to "a handler is active".
It syncs the mode immediately before a request, so a program without
`ON ERROR` never sends operation 21 and keeps the revision-3 behavior: the
host ends it with exit 17 (`escape` in the SDL stream).

In report mode the SDL host still runs the pinned `trap()`, so Escape is
detected and acknowledged exactly as in the reference: the flag is cleared,
the keyboard queue flushed, sound quietened and the `*EXEC` channel closed.
The host catches the resulting error-17 jump instead of ending:

- If a request was running (`GET`, `INKEY`, `WAIT`, a blocked `SOUND`),
  that request completes at once with status 17 and no results.
- Otherwise the Escape is pending, and the next request completes with
  status 17 before it takes effect.
- Turning report mode off with an Escape still pending raises the
  original untrapped error 17.

Status 17 travels as word 19 of the SDL mailbox (word 20 from revision 5,
whose fourth result word is 19), as `{status: 17}` from an
`onGraphics` provider (`graphicsReply()`), as state 2 in the worker reply
channel, as import return value 17, and as response status 17 on the native
pipe. The program then raises BASIC error 17 with `REPORT$` "Escape" through
its normal error machinery.

The native SDL dispatcher (a BASIC program in the pinned interpreter)
reports the same way. Its global handler catches the interpreter's own,
already acknowledged error 17 while report mode is on. It answers a
request that is executing with response code -17 (the JS side's
`{status: 17}`). An Escape during reading re-reads the request; one while an
output chunk is drawn finishes the chunk; one while a reply is written
repeats that reply. Each of those then leaves the Escape pending.

One difference remains, inherent in a compiled program running apart from
its host: Escape is observed at the program's next graphics request, not
at the next statement. Output written between the key press and that
request is still displayed. While an event trap is set (revision 5) the
event polls are such requests, so Escape is then observed within about a
centisecond of statement execution.

## Event handlers (revision 5)

`ON CLOSE`, `ON TIME`, `ON MOVE`, `ON MOUSE` and `ON SYS` compile for
targets with a graphics host. The reference (bbexec.c, bbcmos.c, bbcsdl.c)
stores the handler's text address in `clotrp`, `timtrp`, `siztrp`, `systrp`
or `moutrp`; its SDL thread queues `(handler, @msg%, @wparam%, @lparam%)` in
a 32-slot ring with `putevt()` only while the trap is set, and the statement
loop's `xtrap()` dequeues one event at the top of each statement and enters
the handler as an implicit `GOSUB`. A compiled program reproduces that
contract:

- Each handler (the rest of the logical line) compiles to a C function with
  a numeric id. Every path must end in `RETURN`, `QUIT`, `END` or `ERROR`;
  a path that leaves the line (an `IF` without `ELSE`, for example) would
  continue with the program after the registration in the reference and is
  refused. `GOTO`, `GOSUB`, loops, `LOCAL`, `ON ERROR` and nested handler
  registration inside a handler are refused, and so is a handler registered
  inside a single-line `IF`. Straight-line statements of the other
  revision-5 and memory work (`SYS`, `@hwo% =`, star commands, `OSCLI` and
  indirection stores) are admitted. A string slice whose right-hand side
  calls a user routine is checked against every handler body as well, since
  the routine's statement boundaries can run them.
- Traps are integer variables holding the id, so `ON ... LOCAL` saves and
  restores them with the routine's LOCALs (and an error discards them the
  way the reference discards its `savloc` record). `LOCAL` with a loop
  record above the routine frame raises error 12, as `isloc()` does.
  Whenever a trap differs from what the host was told, the program sends
  operation 23. The host stores the id where the reference stores the text
  address, so its own unchanged event code decides what to queue.
  Operation 23 never reports Escape.
- At each *event point* the program polls with operation 24 and runs the
  returned handler. Event points are the compiled statement boundaries where
  the reference's loop calls `xtrap()`: before every statement except the
  first of an `IF` clause or a handler and a statement after a true `IF`
  guard (both are reached through `xeq1`), and before `UNTIL`, `NEXT`,
  `ENDWHILE`'s re-test and `ENDPROC`. Each poll delivers one event; the
  handler's `RETURN` is itself a boundary, so the program polls again, and
  queued events nest exactly as in the reference.
- Polling is throttled: the program polls when it has just delivered an
  event, after a trap change, after `INKEY`, `GET` or `WAIT` returns (the
  reference delivers events queued during those waits at the next
  statement, never inside them), and otherwise at most once per change of
  the centisecond clock while a trap is set. A program with no trap set
  never polls.
- `@msg%`, `@wparam%` and `@lparam%` read the values of the last delivered
  event (0 before the first), as `getevt()` sets them.

Hosts:

- The SDL web pack stores the id in the upstream trap slot (`stavar+388..404`)
  and dequeues from the upstream ring (`eventq`, `evtqw`, `evtqr`) with
  `getevt()`'s own steps. Timer, mouse, window and gesture events therefore
  go through unchanged `bbcsdl.c`. The pack exports
  `crisp_sdl_test_push_event(kind, a, b, c)` to post an `SDL_QUIT`,
  `SDL_WINDOWEVENT` or `SDL_MULTIGESTURE` that a browser cannot produce;
  both the reference interpreter and compiled programs receive it through
  the same loop. Emscripten turns closing a page into `SDL_APP_TERMINATING`,
  which the reference ignores: in a browser neither the reference nor a
  compiled program ever runs `ON CLOSE` for a real page close.
- The native SDL dispatcher registers its own BASIC handlers
  (`PROCevq(kind)`) for the kinds the program sets, and copies each event,
  stamped with the program's current id for that kind, into a 32-slot ring
  that operation 24 reads. Before a trap changes it executes 40 statement
  boundaries so events already queued under the old id are stamped with it.
  Closing the window or `SIGTERM` produces `SDL_QUIT` in that interpreter.

Observable differences from the reference:

- An event that arrives while no event is known to be pending is delivered
  at the first event point after the next centisecond tick, not at the next
  statement. Events queued during `INKEY`, `GET` and `WAIT` (and the
  reference delivers nothing during those) run at the following statement
  boundary, as in the reference.
- The native dispatcher's ring adds to the interpreter's own 31-slot ring,
  so a burst can hold more undelivered events before any are dropped.
- A `CASE` branch whose first statement is on the `WHEN` line has an event
  point that the reference reaches through `xeq1` without one; other
  multi-line forms have not been audited statement by statement. Event timing is asynchronous, so only the position of
  an event relative to these statements can differ.


## SYS through the native SDL renderer (revision 5)

Operation 22 carries `SYS` to the renderer process that owns the SDL window.
Only the native target with `native-bbcsdl` numbers and the native graphics
pipe admits it; every other route refuses `SYS`, `SYS()` and the renderer
handles with `unsupported-sys-call` (or `unsupported-system-variable`) and
its reason. The browser SDL host has no SYS provider: `supportsOperation(22)`
is false there. The web pack reports revision 5 for the event and OS
operations (23–24, 40–42) and rejects operation 22 at submission.

**Where a call executes.** In the native SDL dispatcher, a BASIC program in
the pinned BBCSDL interpreter. It resolves a name with the interpreter's own
`SYS(name$)` (`sysadr`, i.e. `dlsym`) and calls with the interpreter's own
`SYS` statement, so name lookup, the `@memhdc%` GUI-thread rule
(`guicall`), the calling convention and the return register are BBCSDL's.
Only values cross between the processes.

**Payload.** Byte 0 selects a sub-operation; integers are little-endian.

| Sub | Request | Reply (two words) |
| --- | --- | --- |
| 1 | name bytes (1–255, no NUL) | the address from `SYS(name$)`, 0 if missing |
| 2 | int64 address, u8 count, then per argument a tag: 1 = int64; 2 = binary64 bits; 3 = u32 length + bytes | the 64-bit result of `SYS ... TO r%%` |
| 3 | u8 handle: 1 `@hwnd%`, 2 `@memhdc%`, 3 `@hpal%`, 4 `@hwo%` | its value |

The dispatcher passes every call as `SYS f%%, i%%(0) … i%%(15) TO r%%`.
Strings become NUL-terminated copies in the renderer, passed by address
(`PTR`). On 64-bit SysV and AArch64 hosts integer and real arguments use
separate register sequences, so a fixed list of sixteen integer slots gives
the callee the same registers as the original statement; unused slots are 0
where the reference leaves them undefined, which no admitted function reads.

**Order and errors, as bbexec.c.** A named call first resolves the name:
a missing function raises error 51 "No such system call" before any argument
is evaluated (the reference never interprets the argument text, so the
compiler does not compile it either). An address below &10000 is error 8.
Arguments are then evaluated left to right; the 17th integer or string
argument, or the 9th real, is error 31 as soon as it is evaluated. The TO
variable is located, the call runs, and the result is stored: `TO v%` keeps
the low 32 bits (`(int)`), `TO v%%` all 64. Other destinations change how
BBCSDL calls the function (a real destination uses the floating-point return
register on ARM) and are refused at compile time. These errors are ordinary
BASIC errors and can be trapped. An Escape during a call is status 17.

**Provider table.** [`src/compiler/sys-call.mjs`](../src/compiler/sys-call.mjs)
is closed and lists every name in the two locked IDE bodies:

- *call*: 16 SDL functions with their parameter kinds: `int` (a value,
  handle or renderer pointer), `cstr` (a string read to its first NUL, or a
  renderer pointer) and `bytes` (a string read by length, or a renderer
  pointer). Fewer arguments than parameters are refused (the function would
  read registers the reference leaves undefined). Extra arguments, such as
  the IDEs' trailing `@memhdc%`, are passed as the reference passes them.
- *absent*: Windows, Android and Emscripten names. They resolve exactly as in
  the reference, normally to error 51. If the host does export the name
  (macOS has a Carbon `ShowWindow`), the IDE cannot have meant it; the
  program is refused before the arguments, instead of calling it.
- *shell*: `system` (P20-C5) runs `system()` in the renderer process, after
  the renderer has entered the program's directory (the operation-42
  hand-over, as for every host command) and before it returns to its
  mailbox. It returns the C status word (`exit 3` gives 768). The shell
  inherits the renderer's environment, and its output goes to the renderer's
  streams, which Node keeps as diagnostics (capped at 64 KB), not to the
  compiled program's stdout.

The compiler checks literal names and argument shapes. The provider checks
every request again: a resolution must name a table entry, and a call must
use an address the renderer returned for a *call* entry (so `SYS FNmalloc,
…` works when FNmalloc returns `SYS("SDL_malloc")`), with argument kinds the
entry admits. Real arguments, strings where an integer is expected and
`bytes` strings ending in NUL (the reference then passes the string in place
and the function reads past it) are refused. Refusals end the program; ON
ERROR cannot trap them.

**Pointers.** Integers that the renderer returned (from `SDL_malloc`,
`SDL_GetClipboardText`, the handles) are meaningful in later calls. Addresses
in the compiled program's memory are not: `^var`, `PTR()` and structure
arguments are refused by name, and `PAGE`/`HIMEM` values (hosted memory
profile 1) belong to the compiled process. Callbacks, out-parameters and
reading renderer memory (`$$t%%`) are not provided.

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

## OS commands and host values (revision 5, operations 40–42)

Revision 5 is shared: operation 22 is `SYS` and operations 23 and up are
event handlers, both specified elsewhere. Operations 40–42 carry star
commands, `OSCLI` and the host's string values; they are revision 5 too
(`graphicsOperationRevision(op) === 5` for every op ≥ 40), and the SDL web
receipt lists them as `hostOSOperations: [40, 41, 42]`.

**Lookup.** A literal command (a star command or an `OSCLI` whose whole
string is a literal) is resolved at compile time with the BBCSDL 51-name
table model. An `OSCLI` string with a literal prefix is checked when the
prefix already decides the lookup: no table name strictly extends the
lowercase prefix, after leading spaces. Any other string goes to the
run-time dispatcher. That dispatcher ports the same binary search, `.`
abbreviation, RUN fallback and leading-`.` DIR rule, and cuts the text at
the first CR. A program without the graphics host is a console program. It
searches the console interpreter's 42-name table (`bbccos.c`), which lacks
`display`, `ega`, `font`, `gsave`, `mdisplay`, `noega`, `osk`, `screensave`
and `sys`. Like `bbccos.c`, it raises error 19, String too long, when a
non-blank, non-`|` command has 260 or more bytes after its leading spaces.
Wherever BBCSDL selects a name both tables share, the two tables agree.

**Families.**

| Family | Commands | Compiled behaviour |
| --- | --- | --- |
| settings | HEX, FLOAT, LOWERCASE, TV | HEX 32, FLOAT 40, LOWERCASE OFF and TV are no-ops. HEX 64, FLOAT 32/64/80 and LOWERCASE ON are refused: they change literal, shift, `~`, `INPUT#`, `\|` and `VAL` semantics at run time. Other values raise 254, Bad command. |
| host | DISPLAY, EGA, ESC, FONT, FX, GSAVE, KEY, NOEGA, OSK, REFRESH, SCREENSAVE, SPOOL, SPOOLON, STEREO, SYS, TEMPO, TIMER, VOICE | Op 40 runs the reference `oscli()` in the SDL host. Its BASIC errors return as code plus message (op 41, selector 0) and are raised as trappable errors. Escape (17) propagates as an Escape. ESC, SYS and KEY with literal text keep ops 17, 18 and 20. |
| files | CD/CHDIR, DEL/DELETE/ERA/ERASE, LOCK, MD/MKDIR, RD/RMDIR, REN/RENAME, UNLOCK | Native target, which needs file I/O enabled: a local port of `bbccli.c`. It keeps `setup()` quoting, `,` termination, the 256-byte limit (204, Bad name), 253 Bad string, the `.bbc` default for DEL/LOCK/UNLOCK/RENAME, trailing-dot suppression, the errors 206/254/196, and chmod 0400/0600. On a graphics program, op 42 then moves the host to the new directory before its next host command. WASM: op 40 in the SDL host's file system; `*CD` without a name prints the host's getcwd (op 41, selector 7). |
| process | BYE, QUIT | refused |
| run | RUN (and the RUN fallback for unmatched names) | Native target with file I/O (P20-C5). Console: a port of `bbccos.c`: the text up to NUL or CR, a final `;` becomes `&`, stdout is flushed, `system()` runs in the program's directory, and a nonzero status raises 254, Bad command. Graphics program: op 40 runs the reference `oscli()` in the renderer, in the program's directory (op 42 first). Refused on WASM and Windows. |
| catalogue | DIR (and `*.`) | Native target with file I/O only, console or graphics. A port of the reference `DIRCMD`: the same `setup()` defaults (`*.bbc`), `wild()` matching, `Directory of` header and 20-column layout, written by the program itself because the layout reads the program's own COUNT and WIDTH; never forwarded to the renderer. Escape is not polled between entries. Refused on WASM and without file I/O. |
| other | COPY, DUMP, EXEC, HELP, INPUT, LIST, LOAD, MDISPLAY, OUTPUT, SAVE, TYPE | refused |

A refusal at run time prints `BASIC line N: OS command *NAME ...` on stderr
and exits 1. `ON ERROR` cannot trap it, because it marks a compiler
boundary, not a BASIC error.

**Host values** (op 41 selectors 1–6) are value-only. Assignment is refused.

| Value | Native console | Native SDL | WASM SDL |
| --- | --- | --- | --- |
| `@lib$` | `bbccon` bundled start-up: the executable path (`/proc/self/exe`, `_NSGetExecutablePath`, else `realpath(argv[0])`) cut at the last separator, plus `lib/` | the executing BBCSDL's `lib/` | host `szLibrary` |
| `@dir$` | realpath of the executable's directory, plus `/` | same as console (BBCSDL's `SetDir` of the bundled program) | host `szLoadDir` |
| `@usr$` | `$HOME`, `$APPDATA` or `$HOMEPATH`, plus `/bbcbasic/`; created at start-up | host `szUserDir` | host `szUserDir` |
| `@tmp$` | `$TMPDIR`, `$TMP`, `$TEMP` or `/tmp`, plus `/` (a trailing `/` in the variable gives `//`) | host `szTempDir` | host `szTempDir` |
| `@cmd$` | `argv[1..]` joined by spaces, minus the first argument that contains `-quit`; `-load` and `-help` are refused | `argv[1..]` joined; refused when `argv[1]` does not start with `-`, because BBCSDL would load it as the program | host `szCmdLine` |
| `@platform%` | OS (1 Linux, 2 macOS) \| 0x40 on 64-bit | host value (SDL version << 8 \| OS \| 0x40) | host value |

A value longer than the reference's 255-byte slot, a Windows native host,
or any other host is refused. `@fn%()` is refused because it holds the
interpreter's internal routine addresses.

**File input.** `GET$#ch` stops at CR, LF or NUL. `GET$#ch BY n` reads `n`
bytes; a negative `n` means no limit, and `0` reads nothing without touching
the channel. `GET$#ch TO t` stops at `t AND 255`, and also at CR if
`t AND &8100` and at LF if `t AND &100`; a negative `t` never stops. Both
operands are items, as in the reference's `itemi()`.

## Wide host text (revision 6, operation 54)

The native renderer can return up to 60 bytes of host text per request.
Operation 54 takes the same selector and byte offset as operation 41
for selectors 0 through 7. The result has 16 words. The first is the
total byte length, and the remaining 15 pack the selected bytes in
little-endian order with zero padding.

The native launcher advertises support to a compiled child only when
its provider supports wide replies. The compiled child uses the
three-word operation 41 with older providers and in WASM. The keyboard
state selectors 8 and 9 continue to use operation 41.

## Renderer memory (revision 5, operations 50–53)

On the native SDL route the VDU variables, the palette and every block that
SDL allocates live in the renderer process (the pinned BBCSDL interpreter
that owns the window). The compiled program names them with renderer
addresses. Operations 50–53 carry those accesses; they are revision 5 and
are sent only by programs that use raw memory together with `SYS`
(`CB_HAS_REMOTE_MEMORY`). Integers are little-endian; a 64-bit value travels
as two signed 32-bit words, low word first.

| Op | Arguments | Results | Meaning |
|---|---|---|---|
| 50 open | base lo/hi, limit lo/hi, statics lo/hi | `@vdu%` lo/hi, `@hpal%` lo/hi | Once, at the first raw access. The program reports its own ranges: the profile-1 reservation `[base, limit)` and the 1,024-byte static block. The renderer replies with its vduvar and palette addresses. |
| 51 read | address lo/hi, length 1–64 | 16 words (64 bytes) | Bytes at the address; longer reads are split. |
| 52 write | byte payload: 8-byte address, then 1–4,096 bytes | none | Writes the bytes. |
| 53 string | address lo/hi, terminator (0 or 13) | length or −1 | Length of a NUL- or CR-terminated string, scanning at most to the end of its region. |

**Regions.** The provider admits an access only inside a region the renderer
reported or allocated: the VDU variables `[@vdu% − 8, @vdu% + 256)`
(`_hrect` through `prnty`), the 1,024-byte palette at `@hpal%`, each block
`SDL_malloc` returned (with the size it was asked for) until `SDL_free`
releases it, and the text `SDL_GetClipboardText` returned (`strlen + 1`
bytes, read-only; the provider measures it with an internal operation 53).
A region that overlaps the program's own ranges, or the addresses below
`&10000` that BASIC maps into the static block, is refused: there the
program's addresses would name its own bytes. Everything else is refused at
run time with the address.

**Timing.** Every access is an ordered request after the output before it.
The dispatcher synchronises the renderer's GUI thread (`SYS "getcsr"`)
before operations 50–53, so a read sees the settled VDU state. The
reference's own reads of VDU variables are not synchronised: right after
output it can read values the GUI thread has not stored yet. Programs (and
probes) that need the reference's value read it after `POS` or `VPOS`.

**Mirroring.** Nothing is mirrored except the two constant addresses from
operation 50. Each member read is a request; each write is a request issued
when the reference's store would happen, so the renderer observes it before
the next drawing request.

**Structures.** `@vdu{}` is the 88 bytes from `_hrect` to `_sndqw`;
`@size{}` and `@char{}` are 8 bytes at vduvar+208 and +216. Members follow
`vdufmt` and `ptfmt`; `hf%` names `hf%%` as `scanll()` does. A whole
structure passed to `SYS` is copied into a block from the renderer's
`SDL_malloc`, its address is passed, and the bytes are copied back after the
call; `SDL_free` then releases the block. A structure whose data is in
renderer memory (a struct view, below) is staged the same way.

**Struct views.** A structure used as a value, `PTR(s{})` and
`PTR(s{}) = address` give the structure a data address; from then on the
bytes at that address are the structure (in BASIC's heap or in renderer
memory). Member reads load their bytes; changed members are written back
before the next member access, raw-memory access, `SYS` call or statement.
String members must be in the program's own memory.

## CHAIN through the native SDL renderer (revision 5, operation 80)

A compiled program has no interpreter to load a BASIC program into. On the
native SDL route the renderer is BBCSDL itself, so `CHAIN name$` and
`RUN name$` hand the run to it: after operation 80 succeeds, the renderer
runs the chained program and the compiled program exits 0. The run's exit
status is the chained program's (`QUIT n`), reported by the provider as
`chained: {exitCode, signal}`. Bare `RUN` (restart with variables cleared) is
refused at compile time, and CHAIN on any other route is refused as
`unsupported-chain`.

**Payload** (little-endian): flags (bit 0: HIMEM was changed), HIMEM−PAGE,
27 words for `@%` and `A%`–`Z%`, `ERR`, the `REPORT$` length and bytes
(≤ 255), a slot mask, and for each slot in the mask (bit 0 `@lib$` … bit 4
`@cmd$`) its length word and its 256 slot bytes, then the name. With the
host-string model active (any `PTR()`/`^` of a host string) all five slots
are sent; otherwise only `@dir$` and `@cmd$`.

**Renderer.** The dispatcher enters the program's directory and checks the
file the way `osload` would (`OPENIN`; a missing or empty file is passed to
`CHAIN` so the reference raises 214, 204, 253 or 189 itself). Errors before
the hand-over are returned as the operation's error code and are trappable
in the compiled program. It then applies HIMEM and the slots, answers 0,
writes the statics, restores `ERR`/`REPORT$` with `ERROR` under a handler
that chains, and executes `CHAIN`. A load error after the answer (the file
changed between the check and the load) ends the renderer with `QUIT 70`.

**Kept, as in `bbexec.c`:** `@%`, `A%`–`Z%`, HIMEM, `ERR`, `REPORT$`, the
host strings, VDU state (the window, text cursor, colours and graphics state
live in the renderer). **Not kept:** `ON` traps, as in the reference.
**Refused at run time** (stderr `BASIC line N: CHAIN ...`, exit 1): an open
file, libraries still `INSTALL`ed (HIMEM not raised above them, so the
reference would keep them for the chained program), `REPORT$` longer than 255 bytes, a host string
descriptor pointed outside its slot, a host `@dir$` or `@cmd$` longer than
its 255-byte slot, and a name that does not fit in the 65,536-byte request.

**Host strings in memory.** In hosted memory profile 1, `PTR(@dir$)`,
`^@dir$` (and the other four) address the reference layout: 256-byte slots
at PAGE−&500 (`@dir$`), −&400 (`@lib$`), −&300 (`@usr$`), −&200 (`@tmp$`) and
−&100 (`@cmd$`), with each descriptor an {offset, length} pair. The slots are
filled from the host values on first use; afterwards reads of the host
strings come from the slots, so `$PTR(@dir$) = d$ : !(^@dir$+4) = LEN(d$)`
changes `@dir$` exactly as in TouchIDE.
