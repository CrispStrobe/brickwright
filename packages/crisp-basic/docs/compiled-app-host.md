# Direct C application host

`app emit-c --host direct-c-v1` produces a BASIC program with a documented C
entry and synchronous host callbacks. The program can link directly into a
native C executable. It uses no scripting runner, graphics pipes, interpreter
dispatcher or command-line renaming of `main` and `exit`.

This is the host boundary, entry and cooperative cancellation slice of
**CBAPP-01/02**. The [SDL development host](compiled-app-sdl.md) implements
ordered drawing/readback, input and owned SOUND/ENVELOPE queues using this
interface, with worker join and audio callback shutdown before final destruction.
Physical device qualification, reusable instances and distributable graphical
packages remain open in the [application roadmap](../COMPILED-APP-ROADMAP.md).
The descriptor's first application profile remains Linux x64 and binary64.
Other native hosts are development compiler checks, not qualified app targets.

## Compile and run the console example

From the repository root on Linux x64, with Node.js and a C99 compiler:

```sh
node bin/crispbasic.mjs app emit-c examples/compiler/compiled-app-console.json \
  --host direct-c-v1 --output app-console-c
cc -std=c99 -O2 -I app-console-c app-console-c/program.c \
  examples/compiler/app-console-host.c -lm -o app-console-c/console-probe
./app-console-c/console-probe
```

The resulting executable runs generated machine code. Node is used during
source emission only. The example provider writes exact BBC output bytes to
standard output and explicitly fails typed graphics requests; it does not
render VDU commands or qualify a graphical package. Its descriptor reuses
the existing numeric/string console fixture.

For a graphical provider, emit the readback example instead:

```sh
node bin/crispbasic.mjs app emit-c examples/compiler/compiled-app.json \
  --host direct-c-v1 --output app-graphics-c
```

Both commands create `program.c`, `crispbasic-app-host.h` and `app-plan.json`
in a new directory. The receipt hashes both C artifacts and records the
source/resource identities, entry symbol, ABI and one-run lifetime. It keeps
`readiness.nativePackage: false`. `app build` continues to report
`app-host-unavailable`, including when `--host direct-c-v1` is selected.

## Provider ABI 1

Include the emitted header in the provider and initialize every field:

```c
struct crispbasic_app_host {
    uint32_t abi_version;
    size_t struct_size;
    void *context;
    int32_t (*write_byte)(void *context, uint8_t byte);
    int32_t (*read_byte)(void *context);
    uint32_t (*time_cs)(void *context);
    int32_t (*request)(void *context, int32_t operation,
        const int32_t *args, int32_t count,
        int32_t *results, int32_t result_count);
};

int crispbasic_app_run(const struct crispbasic_app_host *host);
```

Set `abi_version` to `CRISPBASIC_APP_HOST_ABI_VERSION` and `struct_size` to
`sizeof(struct crispbasic_app_host)`. All four callbacks are required, even
when this particular program uses only output. The entry validates the table
and copies it before calling the program. The provider owns `context` and
keeps it alive for the complete invocation.

| Callback | Contract |
| --- | --- |
| `write_byte` | Receives every `PRINT` and VDU byte, including NUL and bytes above 127. Consume it before returning `0`; any other status is a provider failure. |
| `read_byte` | Supplies `INPUT` with one byte in `0..255`; `-1` is EOF and `-2` is an input failure. Other values fail too. This stream is distinct from typed keyboard GET/INKEY requests. |
| `time_cs` | Returns host elapsed centiseconds modulo 2³² for `TIME` and initial `RND` seeding. The provider owns the clock's origin; generated code preserves BASIC `TIME=` offsets. |
| `request` | Completes one typed graphics operation synchronously. Return `0` for success, `17` for Escape, or another status for a provider failure. Write the declared number of result words before returning success. |

Requests use [graphics ABI 1](compiled-graphics-abi.md), operations 1–16 and
the Escape reporting operation 21. The application plan lists the actual
static operation set and required graphics revision. Arguments and results
are counted `int32_t` words, except **WIDTH, operation 16**, whose argument
pointer carries raw bytes and whose count is a byte length. It may contain
embedded NULs and high bytes. Pointers are borrowed only for the callback;
the provider must not retain them or interpret WIDTH as a C string.

Calls preserve BASIC's output/request order. Before answering a pixel read
or another synchronous query, the provider must make all preceding VDU work
visible to that operation. A provider with a separate display thread owns
the queue, synchronization and cancellation. The compiler does not start or
detach a worker, pump SDL, or make the callbacks asynchronous.

Provider write/read/request failures raise the existing BASIC runtime error
255. An explicit `ON ERROR` handler may recover and choose its own final
status. Escape is error 17 and follows the existing graphics error-trapping
contract. An unhandled failure returns a nonzero BASIC status and reports its
source line on standard error; it never switches to another host.

A global BASIC error handler remains active inside its own body. If recovery
uses the same failing provider, disable that handler first, for example
`ON ERROR ON ERROR OFF:PRINT ERR:END`. Otherwise repeated failures can reenter
the handler, as in the existing BASIC runtime. Provider-controlled cancellation
uses the separate control entry below, bypassing BASIC recovery. The original
`crispbasic_app_run` entry does not impose a deadline or cancel a loop itself.

## Optional status-bearing byte input

Re-emitted applications also export `crispbasic_app_run_with_input`. This
entry accepts an independent input table so a provider can report Escape
without changing the original host table's layout or its byte-returning
callback. Existing `crispbasic_app_run` and `crispbasic_app_run_controlled`
providers keep their original behavior, including a generic input failure
for a byte callback result below `-1`.

```c
#define CRISPBASIC_APP_INPUT_ABI_VERSION 1u
struct crispbasic_app_input {
    uint32_t abi_version;
    size_t struct_size;
    void *context;
    int32_t (*read_byte)(void *context, int32_t *byte);
};

int crispbasic_app_run_with_input(const struct crispbasic_app_host *host,
    const struct crispbasic_app_control *control,
    const struct crispbasic_app_input *input);
```

Initialize the ABI version, structure size, context and callback. A null
input table selects the original `host.read_byte`. A supplied table overrides
that callback for this run, but every field in the original host table must
still be valid. The entry validates and copies all supplied tables before
execution; invalid input tables do not consume the first valid run.

| Input callback status | Meaning |
| --- | --- |
| `0` | Write one byte in `0..255` through the borrowed result pointer. Missing or out-of-range bytes fail explicitly. |
| `-1` | End of input; the result pointer is ignored. |
| `17` | BBC Escape. An active `ON ERROR` handler observes `ERR=17` and `REPORT$="Escape"`. Without a handler, the entry returns status 1. |
| Any other value | Provider failure, following the existing runtime error 255 contract. |

The provider may own an interactive line editor and echo its changes before
returning committed bytes. Generated BASIC continues to emit prompts, parse
numeric/quoted fields and emit the line's final CR/LF. No buffer pointer may
outlive its callback. The SDL provider uses this entry for its bounded
[line editor](compiled-app-sdl.md#line-input). Cancellation is checked after
the callback before its status or byte is interpreted, so a window close
still returns `-3` even if that callback also reports Escape, EOF or failure.

## Entry and lifetime

The entry returns to the native caller after ordinary completion, `END`,
`QUIT` or an unhandled BASIC error. Its own live `setjmp` frame is separate
from BASIC error-handler frames. Termination is emitted deliberately by the
compiler; no preprocessor replacement of C library functions is required.

| Return | Meaning |
| --- | --- |
| `-1` | Null host, wrong ABI, undersized structure or missing callback. The program has not executed; a corrected first call is allowed. |
| `-2` | The compiled translation unit already accepted a run, including reentry from one of its callbacks. |
| `0..255` | BASIC completion status. `QUIT` retains byte-sized exit semantics. |

**One valid invocation consumes the compiled unit for the process lifetime.**
Serialize calls; concurrent invocations are unsupported. BASIC globals,
arrays and some allocations remain owned by that process. This API does not
provide reset, restart, leak-free instance destruction, or multiple isolated
app instances. Do not unload the generated code or destroy provider state
while a callback is active. Callbacks must return normally rather than
escaping with `longjmp` or a language exception. A future instance API must
qualify allocation cleanup and renderer/worker shutdown before allowing reuse.

The callbacks run on the thread that calls `crispbasic_app_run`. This does
not itself establish the main-thread/event-loop requirements of SDL, macOS,
mobile platforms or browsers.

## Cooperative cancellation

The same emitted program also exports `crispbasic_app_run_controlled`. It
accepts a separate control table; the original host table's ABI, field layout
and entry remain compatible with providers built against the earlier header.
Re-emit the application to obtain the controlled entry and its compiler polls.
The control ABI version is independent of the host and graphics ABI versions.

```c
#define CRISPBASIC_APP_CONTROL_ABI_VERSION 1u
#define CRISPBASIC_APP_CANCELLED (-3)

struct crispbasic_app_control {
    uint32_t abi_version;
    size_t struct_size;
    void *context;
    int32_t (*cancel_requested)(void *context);
};

int crispbasic_app_run_controlled(const struct crispbasic_app_host *host,
    const struct crispbasic_app_control *control);
```

Initialize the control ABI, structure size, context and callback. Return zero
from `cancel_requested` to continue or any nonzero value to stop. Passing
`NULL` for the whole control table is equivalent to the original entry.
A non-null control with the wrong version, insufficient size or a null
callback returns `-1` without consuming the first valid run. The two entries
share the one-run guard: a second call or callback reentry returns `-2`.

The entry copies both tables before executing BASIC. The provider owns both
contexts, which can be different objects, and keeps them alive until the
entry returns. The cancellation callback runs synchronously on the BASIC
thread. Keep it short; use an atomic or mutex-protected flag when another
thread requests cancellation. A signal handler can set a `sig_atomic_t` flag;
it must not call the generated entry or jump out of the running program.

The generated program polls before execution, at every executed statement
boundary, at loop backedges (including empty loops), and around each output,
input, clock and graphics callback. Inline IF statements and recursive
functions/procedures also reach cancellation checks. Once a poll observes
cancellation, the entry returns `CRISPBASIC_APP_CANCELLED` directly. BASIC
`ON ERROR` cannot catch it, the negative result is not narrowed to a QUIT
byte, and no further provider callback runs for that invocation. Both table
copies are cleared before return.

A provider remains responsible for waking its own blocked operations. For
example, when the display thread sees a window-close request, it can set
the cancellation flag, wake a worker blocked on input/readback, and let that
callback return normally. The compiler polls immediately after the callback
returns, before using its result or reporting an error. Cancellation therefore
takes precedence over a simultaneous input failure, graphics failure or
Escape response. Join the worker before destroying its renderer or context.
The compiler neither interrupts a blocked OS call nor creates a worker.

This is cooperative cancellation, with no fixed latency guarantee inside a
long runtime operation, allocation, OS call or provider callback. Completed
output and other effects are not rolled back. Cancellation uses the same
one-run/process-lifetime allocation boundary as END and fatal errors: it does
not reclaim abandoned BASIC scopes or make the generated unit reusable.
The SDL provider closes its audio callback and frees owned audio state during
shutdown. Reusable renderer instances, BASIC allocation ownership and restart
remain CBAPP-02 work.

### Build a cancellable console example

The Linux example uses a monotonic deadline and Ctrl-C, and checks its input
wait every 20 ms. Emit and link it as a native executable:

```sh
node bin/crispbasic.mjs app emit-c examples/compiler/compiled-app-cancel.json \
  --host direct-c-v1 --output app-cancel-c
cc -std=c99 -O2 -I app-cancel-c app-cancel-c/program.c \
  examples/compiler/app-cancel-host.c -lm -o app-cancel-c/cancel-probe
./app-cancel-c/cancel-probe 250
```

The authored program prints one line, then loops without reading input or the
clock. The host stops it after approximately 250 ms, reports the cancellation
reason on stderr and maps `-3` to process exit status **130**. To try Ctrl-C
instead, pass a longer deadline, such as `60000`. The same provider handles
`INPUT` without waiting indefinitely after its deadline. Its output stream
can still block, and a long BASIC runtime operation can delay the next poll.
It supplies no SDL graphics or package qualification.

## JavaScript and compiler APIs

```js
import {prepareCompiledApp} from '@crispstrobe/crispbasic/compiler/app';

const plan = prepareCompiledApp({descriptor, source, host: 'direct-c-v1'});
// plan.c contains the generated entry; plan.hostHeader is the provider header.
// plan.requirements.host identifies direct-c, ABI 1 and crispbasic_app_run.
// plan.requirements.cancellation identifies control ABI 1, the controlled
// entry, cooperative polling and cancelledStatus: -3.
```

`prepareCompiledAppProject(path, {host: 'direct-c-v1'})` and
`emitCompiledAppProject(path, output, {host: 'direct-c-v1'})` provide the same
mode with checked filesystem inputs. Omitting `host` retains `native-pipe`
emission and its existing `main` contract. The descriptor, source language,
positioned refusals and capability requirements stay the same.

Compiler developers may select `nativeApp: true` with `target: 'native'`,
`numericProfile: 'binary64'` and `allowNativeGraphics: true`. That low-level
option rejects dynamic host services, files, guest assembly, debugger mode,
linked libraries and external CrispLib bindings. Use the application API
for descriptor validation and complete source requirement inference.

## Executed evidence

`npm run test:compiled-app` exercises descriptor/API/CLI admission and both
artifact receipts without needing a C toolchain. `npm run
test:compiled-app:native` compiles and executes the original pipe probe and
the new direct C probe. The latter links the generated object and provider
as separate C translation units and checks exact bytes, ordered requests,
input, clock, termination, invalid hosts and one-run/reentry behavior.
POSIX object-symbol inspection confirms the program exports the documented
entry without `main`, process-exit, interpreter or renderer-pipe imports.

Those tests establish the C interface and native execution. Pixel, window,
sound-device, relocation and distribution acceptance still require the
actual platform provider and package.

The cancellation suite separately links and executes controlled programs,
including empty/compute loops, recursion, error recovery, invalid controls,
table mutation and reentry. A POSIX condition-variable provider verifies
blocked input/GET/WAIT cancellation and worker join. The Linux example's exact
source/provider is exercised for deadline and SIGINT cancellation; the generic
corpus retains its C-emission coverage and records that this deliberately
endless fixture requires its dedicated control host for execution.
