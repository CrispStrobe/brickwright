# CrispBASIC Source-Level Debug Protocol (v1)

This opt-in, clean-room (`BSD-3-Clause`) protocol supports compiled native C99
programs on POSIX hosts. Compile with `compileSource(source, {target: 'native',
debug: true})`, build the emitted C, then launch it using
`createCompiledDebugSession(executable)`. The package exports the controller
from `@crispstrobe/crispbasic/compiled-native/debug` and the validators/encoder
from `@crispstrobe/crispbasic/debug/protocol`.

Non-debug compilations (`debug: false`, the default) retain byte-identical C
without debug hooks. WASM, compact C89 and cross targets remain refused.
Windows execution is explicitly unsupported: the controller refuses Windows
and debug-generated C rejects a Windows build, because Node's inherited handles
are not qualified as CRT descriptors. Native graphics and debug mode cannot be
combined until a controller supports both transports. Opted-in native file I/O
can be combined with debugging.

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
| `vars`, `print NAME` | Inspect all defined scalar variables or one named scalar. |
| `watch NAME`, `unwatch [NAME]` | Display a scalar at each later stop; remove one or all watches. |
| `where`, `list` | Show the current source location or nearby physical source lines. |
| `quit`, `help` | Terminate the owned program or display command help. |

`--commands` supplies semicolon-separated debugger commands. Invalid scripted
commands fail the invocation. At the interactive prompt, a 65th distinct
breakpoint or watch displays a diagnostic and leaves the program paused with
the previous set intact. Use `clear LINE` or `unwatch NAME` to make room.
Repeating an existing entry uses the same slot. When a script runs out of
commands, execution continues.
Without `--commands`, stdin carries debugger commands; `--input FILE` supplies
the BASIC program's input separately. End-of-input cancels the paused program.

`--json` returns one transcript containing stops, scalar snapshots, watch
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

Await `session.waitForStop()` for the initial `entry` event before issuing
paused commands. `setBreakpoints(lines, options)`, `inspect()`, `step()`, `next()`,
`stepOut()` and `continue()` require a stopped session. A pending inspection
must finish before another control command; duplicate inspections and duplicate
stop waiters are rejected. `step`, `next` and `stepOut` return the next stop.
`continue` resumes immediately; await `waitForStop` for a breakpoint or
`waitForExit` for completion. An event wait rejects when the process exits.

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

## Transport

The host supplies separate pipes via `CRISPBASIC_DBG_EVT_FD` (events, fd 3)
and `CRISPBASIC_DBG_CMD_FD` (commands, fd 4). When both environment variables
are absent or empty, a debug binary executes normally without pausing.
Incomplete or invalid descriptor configuration is an error. Stdout remains
program output; debug events never share it.

Commands use the canonical JSON shape produced by `encodeDebugCommand`, with
`cmd` first and `lines` second when present. Optional spaces/tabs around tokens
are accepted, but unknown fields, reordered keys and escaped command names are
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
number. Arrays, structures and caller-frame browsing are outside the v1 scalar
inspection surface.

`setBasicBreakpoints` and `pause` are additive v1 commands. Use a controller
and debug executable that both support the command being sent. Earlier
executables reject commands they do not recognize.

## Events and exact values

Stopped events have exactly these fields:

```json
{"event":"stopped","reason":"entry","line":1,"basicLine":10,"depth":0}
```

Later stop reasons are `step`, `breakpoint` and `pause`. Every stop flushes C stdout
first. Process completion comes from `waitForExit`; v1 does not emit a separate
JSON `exited` event.

Snapshots encode **all numeric values as decimal strings**. JavaScript JSON
numbers cannot preserve the compiler's complete int64 or extended-real range.
Use `BigInt(variable.value)` for exact integers; convert real strings only when
the consumer accepts the resulting precision. Reals use the active profile's
round-trip decimal precision, including a signed zero.

```json
{"event":"variables","variables":[{"name":"n%%","kind":"integer","value":"9007199254740993"},{"name":"label$","kind":"string","value":"run"}]}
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
qualification. Windows is an explicit unsupported transport boundary.
