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
node bin/crispbasic.mjs debug program.bas --commands 'step; vars; continue' --json
node bin/crispbasic.mjs debug program.bas --input answers.txt --allow-file-io
```

The command compiles to a temporary directory, starts at the entry pause and
removes its build files after the owned process is reaped. `--cc PATH` selects
the C compiler without a shell. `--timeout MS` defaults to 30,000 milliseconds
for compilation and for the debug session; paused time counts toward the
session deadline. A completed or timed-out child closes an outstanding command
prompt immediately.

| Command | Result |
| --- | --- |
| `break LINE`, `clear [LINE]` | Add a physical-line breakpoint; remove one or all. |
| `continue`, `step`, `next`, `out` | Resume; enter a call; step over a call; leave the current call. |
| `vars`, `print NAME` | Inspect all defined scalar variables or one named scalar. |
| `watch NAME`, `unwatch [NAME]` | Display a scalar at each later stop; remove one or all watches. |
| `where`, `list` | Show the current source location or nearby physical source lines. |
| `quit`, `help` | Terminate the owned program or display command help. |

`--commands` supplies semicolon-separated debugger commands. Invalid scripted
commands fail the invocation; interactive mistakes show a diagnostic and allow
another command. When a script runs out of commands, execution continues.
Without `--commands`, stdin carries debugger commands; `--input FILE` supplies
the BASIC program's input separately. End-of-input cancels the paused program.

`--json` returns one transcript containing stops, scalar snapshots, watch
observations, exit information and captured program output. Numeric snapshot
values remain decimal strings, and stdout uses a Latin-1 view that preserves
all bytes. Accumulated serialized stop, snapshot and watch payloads are capped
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
paused commands. `setBreakpoints(lines)`, `inspect()`, `step()`, `next()`,
`stepOut()` and `continue()` require a stopped session. A pending inspection
must finish before another control command; duplicate inspections and duplicate
stop waiters are rejected. `step`, `next` and `stepOut` return the next stop.
`continue` resumes immediately; await `waitForStop` for a breakpoint or
`waitForExit` for completion. An event wait rejects when the process exits.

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
| `setBreakpoints` | `lines: number[]` | Replaces physical source-line breakpoints; at most 64 positive signed-32 line numbers. |
| `continue` | — | Resumes until a breakpoint or exit. |
| `step` | — | Stops at the next emitted statement hook, entering `PROC`/`FN`. |
| `next` | — | Stops at the next hook at the current or shallower `PROC`/`FN` depth. |
| `stepOut` | — | Stops at a shallower `PROC`/`FN` depth or a breakpoint. |
| `inspect` | — | Reads currently defined scalar bindings without changing program state. |
| `terminate` | — | Requests cooperative termination; the controller supplies a bounded force-kill fallback. |

Only `terminate` is valid while running. Breakpoints apply to emitted statement
starts; blank/comment-only lines and closing structural delimiters are not
separate stop locations. Loop-entry hooks execute on entry, while body hooks
execute on each iteration. Multiple statements on one physical line may stop
on that same line more than once. Call depth tracks `PROC`/`FN`, including
recursion and caught-error unwinding; `GOSUB` stays within its current frame.
The event includes BASIC line numbers for display, but v1 breakpoint selection
uses physical lines only. Arrays, structures and caller-frame browsing are
outside the v1 scalar inspection surface.

## Events and exact values

Stopped events have exactly these fields:

```json
{"event":"stopped","reason":"entry","line":1,"basicLine":10,"depth":0}
```

Later stop reasons are `step` or `breakpoint`. Every stop flushes C stdout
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
