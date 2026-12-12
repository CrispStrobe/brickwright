# CrispBASIC Source-Level Debug Protocol (v1)

This opt-in, clean-room (`BSD-3-Clause`) protocol supports compiled native C99
programs on POSIX hosts and compiled WASI and Brickwright WebAssembly applications. For a native session, compile with `compileSource(source, {target: 'native',
debug: true})`, build the emitted C, then launch it using
`createCompiledDebugSession(executable)`. The package exports the controller
from `@crispstrobe/crispbasic/compiled-native/debug` and the validators/encoder
from `@crispstrobe/crispbasic/debug/protocol`.

Non-debug compilations (`debug: false`, the default) retain byte-identical C
without debug hooks. The WASI callback API is described below. Compact C89 and
other cross targets refuse this option. For native executables, the controller refuses Windows
and debug-generated C rejects a Windows build, because Node's inherited handles
are not qualified as CRT descriptors. Native graphics and debug mode cannot be
combined until a controller supports both transports. Opted-in native file I/O
can be combined with debugging.

## Compiled WASI debugger

Both `wasm32-wasi` and `wasm32-brickwright` support this callback.
A module importing Brickwright simulation functions still requires
an explicit simulation host or a worker simulation descriptor.
Build a console program with the WASI SDK or Emscripten. The CLI and
`compileSource(source, {target: 'wasm32-wasi', debug: true})` use the same
statement hooks as the native compiler.

```sh
node bin/crispbasic.mjs compile program.bas --target wasm32-wasi --debug -o program.wasm
```

Pass the module bytes and an `onDebug` callback to the compiled WASM worker.
This example records scalars before each statement. An editor can await a
button press inside the callback before returning a command.

```js
import {createCompiledWasmSession} from '@crispstrobe/crispbasic/compiled-wasm/session';

const response = await fetch('./program.wasm');
if (!response.ok) throw new Error('Could not load program.wasm');
const wasmBytes = await response.arrayBuffer();
const session = createCompiledWasmSession({timeoutMs: 60000});
try {
    const result = await session.run(wasmBytes, {
        onDebug(event) {
            if (event.event === 'stopped') {
                console.log(event.reason, event.line, event.basicLine, event.depth);
                return 'inspect';
            }
            console.table(event.variables);
            return 'step';
        }
    });
    console.log(result.text);
} finally {
    await session.dispose();
}
```

| Callback reply | What happens in the same WASM instance |
| --- | --- |
| `inspect` | Read the current scalar bindings. The next event is `variables`. Integers and reals are decimal strings. |
| `step` | Stop before the next executable statement, entering a BASIC call. |
| `next` | Stop at the next statement at the current depth or in a caller. |
| `stepOut` | Stop in a caller after the current procedure or function returns. |
| `continue` | Run until a breakpoint or completion. Execution can also finish before a requested step finds another statement. |
| `{command, breakpoints, lineKind}` | Replace the breakpoint set, then perform the named command above. `lineKind` defaults to `physical`. Set it to `basic` for BASIC line numbers. |

A program that reaches no statement hook can exit without a callback.
The first executable statement reports `entry`. Subsequent stops report
`step` or `breakpoint` with the physical line, BASIC line number and call
depth. To stop at BASIC line 200, return
`{command: 'continue', breakpoints: [200], lineKind: 'basic'}` from the entry
callback. Each update replaces the full set of at most 64 lines. An empty
array clears it, and a string reply keeps the current set. Each new run
starts with no breakpoints. Paused time counts toward the session deadline.
`session.cancel()` ends a running or paused worker. The callback receives
`{signal}` as its second argument so an editor can dismiss an outstanding prompt.
Await the run settling before starting a fresh invocation on the same session.

Browser workers require cross-origin isolation and `SharedArrayBuffer`.
Node workers use the same API. Direct `runCompiledWasm(bytes, {onDebug})`
accepts synchronous callbacks. The console debugger supports scalar inspection
and breakpoint updates. Live pause, aggregate inspection and combined
interactive graphics are available through other debug hosts.

The console transport uses two function imports in `crispbasic_debug`.
`write(ptr, len)` delivers ASCII JSON fragments, with LF terminating an event
of at most 1 MiB. `read_command(ptr, capacity)` fills the guest buffer with
one NUL-terminated command and returns its length excluding the terminator.
Both pointers and lengths are wasm32 integers. The import signatures are
`(i32, i32) -> void` and `(i32, i32) -> i32`, respectively.
Program stdout and stderr retain their ordinary byte streams.

### Mixed Electron statements and 6502 calls

Compiling with both `debug: true` and `assembler: 'nmos6502'` adds
`crispbasic_debug.probe(line: i32) -> i32`. The hook polls the physical
source line inside the worker. This lets a user change breakpoints or
request a BASIC step from a paused CPU instruction. A nonzero reply
requests the existing pause event. With the ordinary `onDebug` callback
the probe returns zero and normal command handling continues.

Use [the session adapter](../examples/assembler/ELECTRON-COMPILED.md#step-from-basic-into-usr)
for an editor. Internally the runner uses `mixedDebug: true` with
`onElectronStop` and handles the debug events inside the worker. This mode
owns the debugger command stream and excludes a second `onDebug` callback.
A BASIC stop collects scalars, array names, bounds and bounded previews
before publishing one frame with the screen and RAM. Indexed reads keep
the same WebAssembly stack suspended. The worker needs cross-origin
isolation in a browser.

## Command-line debugger

With Node 22+ and a native C99 compiler on Linux or macOS:

```sh
node bin/crispbasic.mjs debug program.bas --break 5
node bin/crispbasic.mjs debug numbered.bas --line-kind basic --break 200
node bin/crispbasic.mjs debug program.bas --commands 'step; vars; continue' --json
node bin/crispbasic.mjs debug program.bas --input answers.txt --allow-file-io
```

The command compiles to a temporary directory, starts at the entry pause and
removes its build files after the owned process is reaped. `--cc PATH` selects
the C compiler without a shell. `--timeout MS` defaults to 30,000 milliseconds
for compilation and for the debug session; paused time counts toward the
session deadline. A completed or timed-out child closes an outstanding command
prompt immediately.

Breakpoints use physical editor lines by default. `--line-kind basic` selects
BASIC source numbers for every `--break`, `break` and `clear` in that session;
`--line-kind physical` explicitly selects the default. BASIC numbers must be
in `1..65279`, matching source preparation. Unnumbered programs use their
implicit BASIC numbers, including blank physical lines. A selected number with
no emitted statement hook does not produce a stop or move to a nearby line.
Listings continue to show physical source positions and mark the selected
BASIC numbers through the compiler's source map.

| Command | Result |
| --- | --- |
| `break LINE`, `clear [LINE]` | Add a breakpoint in the selected line namespace; remove one or all. |
| `continue`, `step`, `next`, `out` | Resume; enter a call; step over a call; leave the current call. |
| `vars` | List all defined scalars in the current scope. |
| `arrays` | List the names of dimensioned ordinary arrays visible at this stop. |
| `dims NAME` | Show the inclusive upper bound of each axis in the currently bound ordinary array. |
| `page NAME [COUNT]`, `page NAME(i,j) [COUNT]` | Read consecutive cells starting at zero or the supplied indices. The prompt shows how to continue. |
| `print NAME`, `print grid%(1,2)`, `print rec.count%` | Read a scalar, an ordinary array element or a direct scalar structure field at this stop. |
| `watch grid%(1,2)`, `watch rec.count%`, `unwatch [NAME]` | Display a scalar, element or field at subsequent stops. Remove one watch by its selector or clear them all. |
| `where`, `list` | Show the current source location or nearby physical source lines. |
| `quit`, `help` | Terminate the owned program or display command help. |

`--commands` supplies semicolon-separated debugger commands. Invalid scripted
commands fail the invocation. At the interactive prompt, a 65th distinct
breakpoint or watch displays a diagnostic and leaves the program paused with
the previous set intact. Use `clear LINE` or `unwatch NAME` to make room.
Repeating an existing entry uses the same slot. When a script runs out of
commands, execution continues.
Array selectors take literal, nonnegative decimal indices. Names are case-sensitive.
`watch grid%(01, 2)` and `unwatch grid%(1,2)` address the same watch. A scalar
`grid%` has its own watch.

The repository example below stops after the array initializers. At line 6,
`arrays` lists `spans` and `words$`. Then `dims spans` reports `[2]`, so indices
0 through 2 are valid. The watch reports integer `2`, the print command reads
`"string"`, and the program resumes.

```sh
node bin/crispbasic.mjs debug examples/compiler/arrays.bas --break 6 \
  --commands 'watch spans(1); continue; arrays; dims spans; print words$(0); continue' --json
```

At the same stop, `page spans 2` reads `spans(0)` and `spans(1)` and prints
`page spans(2) 2` as the continuation. That command reads the final cell.

Without `--commands`, stdin carries debugger commands; `--input FILE` supplies
the BASIC program's input separately. End-of-input cancels the paused program.

`--json` returns one transcript containing stops, inspection results, watch
observations, exit information and captured program output. Numeric snapshot
values remain decimal strings, and stdout uses a Latin-1 view that preserves
all bytes. `breakpointLineKind` records the selected `physical` or `basic`
namespace; each stop retains both `line` and `basicLine`. Accumulated serialized
stop, snapshot and watch payloads are capped
at 8 MiB in addition to the session's separate output and event limits. At most
64 watches may be registered, and each command must be shorter than 2,048
UTF-8 bytes. This CLI does not evaluate arbitrary
BASIC expressions in `print` or `watch`.

Successful execution reports `status: "completed"` and shell exit zero. A
nonzero program exit reports `status: "error"`, retains its diagnostic output
and propagates that exit code to the shell. Explicit `quit` reports
`status: "terminated"` and exits zero. Ctrl-C and SIGTERM trigger bounded
cancellation and exit 130 and 143 respectively. Invalid commands, compilation
failures, session limits and timeouts exit one. Cancellation, output-pipe
failure and exceptions all dispose the debug session and temporary files.

## Session API and state

For the native controller, await `session.waitForStop()` for the initial `entry` event before issuing
paused commands. `setBreakpoints(lines, options)`, `inspect()`, `listArrays()`, `inspectArray(name)`,
`inspectElement(name, indices)`, `inspectArrayPage(name, startIndices, limit)`,
`inspectField(name, field)`, `step()`, `next()`,
`stepOut()` and `continue()` require a stopped session. A pending inspection
must finish before another control command; duplicate inspections and duplicate
stop waiters are rejected. `step`, `next` and `stepOut` return the next stop.
`continue` resumes immediately; await `waitForStop` for a breakpoint or
`waitForExit` for completion. An event wait rejects when the process exits.

`await session.listArrays()` returns a fresh list of ordinary array names in
case-sensitive ASCII order, including their type suffixes. Before the first
`DIM`, the list is empty. An undimensioned `LOCAL` hides an outer array of the
same name until the local array is dimensioned or the caller's binding is
restored. A procedure's array parameter appears under its formal name.
Discovery reads the current descriptors and does not inspect any cells.

`await session.inspectArray('grid%%')` returns one inclusive upper bound per
axis in declaration order. For `DIM grid%%(0,3)`, the result is `[0,3]`.
The first subscript can only be 0 and the second ranges from 0 through 3.
The array's rank is the length of the returned list. An unknown name, a
scalar-only name or an undimensioned array returns `null`. The name is
case-sensitive and includes any type suffix. The query reads shape metadata
from the current dynamic binding, even while an individual cell's raw bytes
are incomplete. It requires no scan of the elements.

`await session.inspectElement('grid%%', [1, 2])` returns a single
`{kind, value}` object or `null`. Supply the ordinary array name with its
type suffix and an index for each dimension. Accepted indices range from 0
to 2147483647, with 1 to 32 dimensions. Invalid arguments throw before a
command is sent. A valid request returns `null` for an unknown or undimensioned
array, a rank mismatch, an index outside the declared bounds, or a cell whose
raw memory currently has no valid BASIC representation. Inspection leaves
the cell, the program's error handler and its paused position intact.

For a BASIC declaration such as `DIM rec{count%%,0$}`, use
`await session.inspectField('rec', 'count%%')` or `print rec.0$`. Supply
the case-sensitive structure name and the exact spelling of its immediate
scalar member. The result is a `{kind, value}` object. For example, the
integer 9007199254740993 arrives as `{kind: 'integer', value: '9007199254740993'}`.
A procedure parameter exposes its current structure under the formal name.
After `LOCAL rec{}`, a watch on `rec.count%%` reads as undefined until the
procedure dimensions a local structure with that member. Returning restores
the caller's binding.

The API returns `null` for an absent binding or scalar field, a member
available only as an array or nested structure, and structures backed by raw
memory. Taking a member's address can create such a memory view. Reading the
cached field could then report a value that predates a raw write. The CLI
shows unavailable fields as `(undefined)` and records `null` in JSON.

An editor can call `session.pause()` while the program is running. It sends
one cooperative request and returns immediately. A running program that
reaches another statement hook can then be inspected and resumed. A host
can keep its original stop waiter across a pause request.

```js
session.continue();                          // After the entry stop
const nextStop = session.waitForStop();
session.pause();                             // When the user asks to pause
const {line, basicLine, depth} = await nextStop;
```

Enable Pause only while running. If a step or an existing `waitForStop()`
already awaits the result, call just `session.pause()` and let that waiter
handle the stop. Repeated requests while awaiting the same stop share one
wire command. A breakpoint or step that wins the race keeps its own reason.
Completion before another hook rejects the stop waiter and preserves the
program's actual exit status in `waitForExit()`.

A blocking operation or an empty loop can run without another statement
hook. A pause then remains pending until a stop, program exit, termination
or the session deadline. The CLI reads commands at a stopped prompt. Live
pause is available through the session API.

`setBreakpoints([3, 5])` keeps the original physical-line behavior and wire
format. `setBreakpoints([200, 300], {lineKind: 'basic'})` selects BASIC source
numbers instead. Either call replaces the entire set of at most 64 breakpoints
and its namespace; the two namespaces are not combined. An omitted
`lineKind` or `{lineKind: 'physical'}` switches back to physical lines.
An empty list clears the set. Unknown options, invalid namespaces and invalid
line numbers fail before a command is written. Physical numbers retain the
range `1..2147483647`; BASIC numbers use `1..65279`.

`terminate()` works both while stopped and while running. The debug runtime
processes cooperative termination at a pause or the next statement hook,
flushing the managed file cache before exit. A 100 ms fallback kills the owned
POSIX process group if the program is blocked or looping without hooks.
`dispose()` immediately kills that group. Forced cancellation cannot promise
that incomplete operations or buffered file writes finish. Both methods reap
the child; ordinary pipe closure is handled without an uncaught Node error.

`waitForExit()` returns `{exitCode, signal, stdout, stderr, terminated}` with
byte buffers. Protocol errors, spawn errors, exceeded limits and timeouts reject
completion after cleanup, with captured bounded `stdout` and `stderr` on the
error. The controller does not silently resume after losing its command pipe.

Options include `args`, `cwd`, `env`, Latin-1 `input`, `timeoutMs` (default
15,000 ms, including paused time), `maxOutputBytes` (combined stdout/stderr,
default 1 MiB) and `maxEventBytes` (one JSON event, default 1 MiB). Each byte
limit is bounded by 64 MiB; input is bounded by 16 MiB. Pending command writes
are bounded independently. Malformed, duplicate, unsolicited, oversized or
truncated event packets fail the session and trigger cleanup.

### Array pages

`session.inspectArrayPage(name, startIndices = null, limit = 16)` reads a page
of ordinary array cells from the current binding. A null start begins at zero
on every axis. Supply a previous page's `nextIndices` to resume at its first
unreturned cell. The rightmost subscript advances fastest. A null `nextIndices`
means the page reached the end. For example, after `DIM grid%(1,2)`:

```js
const first = await session.inspectArrayPage('grid%', [0, 2], 2);
// first.upperBounds is [1, 2]. The cell indices are [0, 2] and [1, 0].
const last = await session.inspectArrayPage('grid%', first.nextIndices, 2);
// The remaining cells are [1, 1] and [1, 2]. last.nextIndices is null.
```

Each entry in `cells` has `indices` and a `value` in the single-element format.
A cell with an incomplete raw representation appears with `value: null` and
occupies its place in the page. The whole result is `null` for an unavailable
array, a cursor of the wrong rank or a cursor outside the current bounds.
Malformed indices or a cell limit outside the integer range 1–64 raise an error.
A cursor is a set of subscripts. Using it after the program resumes addresses
the binding at the new stop.

The session holds its inspection lock across the shape and cell requests.
Termination and disposal can interrupt the read. Each page is also bounded by
`maxEventBytes` (1 MiB by default), measured as the sum of the UTF-8 byte lengths
of the JSON-encoded cell values. Coordinates and page metadata are bounded by
the 32-axis and 64-cell limits. If the next value would exceed the aggregate
budget, the session returns a shorter page with that cell as the continuation.
An individual wire event still has to fit the configured event limit.

## Transport

The native host supplies separate pipes via `CRISPBASIC_DBG_EVT_FD` (events, fd 3)
and `CRISPBASIC_DBG_CMD_FD` (commands, fd 4). When both environment variables
are absent or empty, a debug binary executes normally without pausing.
Incomplete or invalid descriptor configuration is an error. Stdout remains
program output; debug events never share it.

Commands use the canonical JSON shape produced by `encodeDebugCommand`, with
`cmd` first, followed by `lines` for breakpoints, `name` for array dimensions,
`name` and `indices` for an array element, or `name` and `field` for a scalar
structure field. Optional spaces/tabs around tokens are accepted, but unknown fields, reordered keys and escaped command names are
outside v1. A command ends with LF and is shorter than 2,048 bytes. A partial
command at EOF is rejected. Events are ASCII JSON lines, with BASIC byte
strings escaped as needed. The controller validates every event before delivery.

## Commands

| Command | Fields | Behavior |
| --- | --- | --- |
| `setBreakpoints` | `lines: number[]` | Replaces the set with physical source-line breakpoints; at most 64 numbers in `1..2147483647`. |
| `setBasicBreakpoints` | `lines: number[]` | Replaces the same set with BASIC source-number breakpoints; at most 64 numbers in `1..65279`. |
| `continue` | — | Resumes until a breakpoint or exit. |
| `step` | — | Stops at the next emitted statement hook, entering `PROC`/`FN`. |
| `next` | — | Stops at the next hook at the current or shallower `PROC`/`FN` depth. |
| `stepOut` | — | Stops at a shallower `PROC`/`FN` depth or a breakpoint. |
| `pause` | — | Requests a stop at a running statement hook. A request reaching the runtime at an existing stop is consumed there. |
| `inspect` | — | Reads currently defined scalar bindings without changing program state. |
| `listArrays` | — | Returns the names of dimensioned ordinary array bindings at the stop. |
| `inspectArray` | `name: string` | Reads the upper bounds of the currently bound ordinary array. |
| `inspectElement` | `name: string`, `indices: number[]` | Reads one currently bound ordinary array cell. |
| `inspectField` | `name: string`, `field: string` | Reads a direct scalar member of the currently bound structure. |
| `terminate` | — | Requests cooperative termination; the controller supplies a bounded force-kill fallback. |

`pause` and `terminate` are valid while running. Breakpoints apply to emitted statement
starts; blank/comment-only lines and closing structural delimiters are not
separate stop locations. Loop-entry hooks execute on entry, while body hooks
execute on each iteration. Multiple statements on one physical line may stop
on that same line more than once. Call depth tracks `PROC`/`FN`, including
recursion and caught-error unwinding; `GOSUB` stays within its current frame.
Both selectors compare the coordinates reported by these existing statement
hooks; they do not add hooks, change stepping granularity or alter program
control flow. A continued expression alone has no separate hook; a statement
starting after a colon on a continuation record uses that record's BASIC
number. Inspection uses the bindings at the current stop.

`setBasicBreakpoints`, `pause`, `inspectElement`, `inspectArray`, `listArrays` and `inspectField` are additive v1 commands. Use a controller
and debug executable that both support the command being sent. Earlier
executables reject commands they do not recognize. Paging uses the existing
`inspectArray` and `inspectElement` commands.

## Events and exact values

Stopped events have exactly these fields:

```json
{"event":"stopped","reason":"entry","line":1,"basicLine":10,"depth":0}
```

Later stop reasons are `step`, `breakpoint` and `pause`. Every stop flushes C stdout
first. Process completion comes from `waitForExit`; v1 does not emit a separate
JSON `exited` event.

Snapshots encode **finite numeric values as decimal strings**. JavaScript JSON
numbers cannot preserve the compiler's complete int64 or extended-real range.
Use `BigInt(variable.value)` for exact integers; convert real strings only when
the consumer accepts the resulting precision. Reals use the active profile's
round-trip decimal precision, including a signed zero. A stored infinity is
encoded as `"inf"` or `"-inf"`.

```json
{"event":"variables","variables":[{"name":"n%%","kind":"integer","value":"9007199254740993"},{"name":"label$","kind":"string","value":"run"}]}
```

An array-list request returns one `arrays` event. Each name appears once.
Scalar bindings, structure arrays and array-valued structure fields have
separate namespaces and are excluded. The complete event must fit
`maxEventBytes`. A legal source name can appear in this event even when
it is too long to fit in a subsequent dimension or element command. CLI
JSON records `{line, depth, arrays}` in the transcript's `snapshots` list.

```json
{"event":"arrays","names":["Grid%%","alias%","words$"]}
```

A single-element request returns an `arrayElement` event.

```json
{"event":"arrayElement","value":{"kind":"integer","value":"9007199254740993"}}
```

An unavailable element yields `{"event":"arrayElement","value":null}`.

Field inspection returns a `structField` event with the same value encoding.
For an unavailable field the event contains `"value":null`.

```json
{"event":"structField","value":{"kind":"string","value":"\u0000\u00ff"}}
```

An array-dimensions request returns an `array` event with 1 to 32 JSON integer
upper bounds in `0..2147483646`. An unavailable array has `"upperBounds":null`.
In CLI JSON output, a `dims` snapshot records the physical line, call depth,
requested name and the same `upperBounds`.

```json
{"event":"array","upperBounds":[1,2]}
```

The `kind` is `integer`, `real` or `string`, and `value` is always a string.
String code points 0–255 preserve BASIC bytes, including NUL and non-ASCII
bytes. Bindings reflect current dynamic scope after `LOCAL`/`PRIVATE` and
parameter changes. Inspection neither evaluates BASIC expressions nor mutates
bindings.

## Qualification

`npm run test:compiler` includes the debugger host, generated-session and
combined record tests, so the existing Linux and macOS compiler jobs execute
the transport and generated-code regressions.
The tests cover malformed transport, bounded output/events, process-group
cleanup, stepping, exact snapshots, global/local error unwinding, cancellation
and managed file-cache flushing. The dedicated ASan/UBSan test remains a
required compiler test on POSIX hosts; ordinary probes do not replace sanitizer
qualification. The native pipe controller requires POSIX. Run `npm run test:compiled-wasm:debug`
with Emscripten or a WASI SDK and Playwright’s Chromium, Firefox and WebKit
to exercise both compiled workers from real BASIC listings.
