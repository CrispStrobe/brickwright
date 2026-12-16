# Prepare a compiled application

CrispBASIC can now check an application descriptor, admit its BASIC source to
an explicit profile, verify its declared resources and emit C with an input
receipt. This is the first supplier slice of **CBAPP-00** in the
[compiled application roadmap](COMPILED-APP-ROADMAP.md).

The current profile is `bbc-aot-v1`, with `linux-x64`, `binary64` numbers and
Latin-1 BASIC strings. **Distributable graphical app packages remain
unavailable.** C emission can use the existing development graphics
interface or the [direct C callback interface](docs/compiled-app-host.md).
A [Linux SDL development builder](docs/compiled-app-sdl.md) now links a
native executable for drawing, readback, editable INPUT/INPUT LINE, keyboard
and mouse input, cursor control, cancellable waits and SOUND/ENVELOPE audio.
It uses system SDL libraries. Physical audio devices,
physical desktop qualification, complete app lifetime and distributable packages remain
CBAPP-01 through CBAPP-03.

## Try the checked example

From the repository root, with Node.js 22 or later:

```sh
node bin/crispbasic.mjs app check examples/compiler/compiled-app.json --json
node bin/crispbasic.mjs app emit-c examples/compiler/compiled-app.json --output app-c
```

The descriptor selects the existing `interactive-readback.bas` fixture. It
draws coloured rectangles and queries their pixels through the typed graphics
interface. The second command creates a new directory containing `program.c`
and `app-plan.json`. It refuses an existing output directory. Neither command
invokes a C compiler, executes BASIC, starts a renderer or copies resources.

`app check` succeeds when descriptor, source and resource checks pass. Its
JSON has `status: "source-admitted"`, `readiness.resourcesVerified: true` and
`readiness.nativePackage: false`. `app emit-c` reports `status: "c-emitted"`;
its stored plan retains the admission status. The plan records the required
graphics operations and the missing host as a build blocker.

```sh
node bin/crispbasic.mjs app build examples/compiler/compiled-app.json --json
```

This command validates the same inputs, then exits with
`app-host-unavailable`. It cannot silently choose an interpreter bundle or
the IDE's interpreted graphics dispatcher. Continue using
[`crispbasic compile`](COMPILER.md) for existing native console, development
graphics, Wasm and board routes, or [`crispbasic bundle`](SDL-BUNDLING.md) for
the separately named interpreter-backed application route.

## Emit a callable C program

Select `--host direct-c-v1` with `app check` or `app emit-c` to prepare a
program for direct linkage to a C provider:

```sh
node bin/crispbasic.mjs app emit-c examples/compiler/compiled-app.json \
  --host direct-c-v1 --output app-direct-c
```

This mode emits `crispbasic-app-host.h` beside `program.c` and hashes both in
the receipt. `crispbasic_app_run` calls the provider for every display byte,
input byte, clock read and typed graphics request, then returns the BASIC
status to its caller. The compiled unit accepts one valid invocation per
process. It supplies no SDL renderer or runnable package. The default
`native-pipe` mode keeps its existing `main` and development transport.

The optional `crispbasic_app_run_controlled` entry accepts a separate control
table and polls it at statements, loop boundaries and around host calls.
Provider cancellation returns `-3` directly, including from compute-only
loops, and bypasses BASIC error handlers. The receipt exposes that entry and
control ABI under `requirements.cancellation`. Blocked callbacks must be
woken by the provider; allocation cleanup and restart remain open.

See the [C host guide](docs/compiled-app-host.md) for a runnable console
example, callback ownership, error handling and remaining lifecycle limits.
The JavaScript APIs accept the same `host: 'direct-c-v1'` option; browser
preparation additionally returns `plan.hostHeader` for the provider.

## Descriptor version 1

```json
{
  "schemaVersion": 1,
  "id": "org.brickwright.demo",
  "name": "My graphical program",
  "entry": "src/main.bas",
  "profile": "bbc-aot-v1",
  "target": "linux-x64",
  "numericProfile": "binary64",
  "encoding": "latin1",
  "capabilities": ["bbc.vdu", "bbc.keyboard", "clock"],
  "resources": [],
  "build": {"optimization": "2"}
}
```

The descriptor directory is the project root. `entry` names UTF-8 source
text relative to that directory. Its decoded source must fit the existing
Latin-1 BASIC contract; an unsupported character is a positioned source
error. Resource bytes are opaque and are never decoded as text.

| Field | Contract |
| --- | --- |
| `schemaVersion` | Integer `1`; unknown schema versions are refused |
| `id` | Lowercase reverse-domain identifier, such as `org.brickwright.demo` |
| `name` | Nonempty display name; Unicode is allowed in this metadata |
| `entry` | Portable relative source path, with no traversal or aliases |
| `profile` | `bbc-aot-v1`; interpreter and hybrid names are recognized but not implemented by this API |
| `target` | `linux-x64` for this first admission profile; other named roadmap targets return `unsupported-app-target` |
| `numericProfile` | Explicit `binary64`; there is no automatic conversion from another numeric profile |
| `encoding` | `latin1` for BASIC strings; the text file itself is UTF-8 |
| `capabilities` | Optional declared host capability list, default `[]`; missing source requirements cause positioned refusals |
| `resources` | Optional explicit resource list, default `[]` |
| `build.optimization` | String `0`, `1`, `2`, `3`, `s` or `z`, default `2`; recorded for a future build provider, not applied during C emission |

All other fields are rejected. The browser API also rejects accessors,
non-data objects, sparse arrays and coercion attempts. Validation returns a
fresh, deeply frozen descriptor with sorted capabilities and resource paths.

### Host capabilities and source boundary

| Capability | Source requirement |
| --- | --- |
| `bbc.vdu` | Required by this profile for the BBC byte output/display interface, including ordinary `PRINT` |
| `bbc.keyboard` | Keyboard input, including `INPUT`, `GET` and `INKEY` |
| `bbc.mouse` | Mouse queries and controls |
| `bbc.sound` | `SOUND` and `ENVELOPE` operations |
| `clock` | Program time, waits and `RND`'s initial seed |

Admission uses the compiler's parsed source, including procedure bodies and
nested expressions. A keyword inside a string, comment or longer identifier
does not create a capability or refusal. Strict compilation remains the final
language gate; diagnostic recovery output is never used.

The first profile refuses `SYS`, `OSCLI` and star commands, `EVAL`,
`CHAIN`/`RUN`, `INSTALL`, files, raw memory and host-address operations,
guest assembly, native host values, `TIME$`, and event handlers that need an
app event-loop contract. It preserves supported arithmetic, exact integer
semantics within the selected numeric profile, strings, arrays, procedures,
control flow and ordinary error handling. A refused feature does not fall
back to the interpreter. BASIC compilation still has its own supported
language boundaries in [COMPILER.md](COMPILER.md).

For this first profile, `INKEY` and `INKEY$` accept integer literal arguments
from -255 through 2147483647, including parentheses and unary signs. This
covers literal key-state checks and timeouts. Computed or variable arguments
and the interpreter identity query -256 are refused. The existing compiler
handles the identity query differently depending on its spelling and the
other graphics in a program; extending this app boundary requires a uniform
host contract. `RND` requires `clock` even with a negative seed because the
existing runtime initializes its random state from the clock first.

The result includes the graphics ABI, minimum revision and a sorted upper
bound of typed request operations, together with required capabilities and
input/lifetime information. This describes what a host must supply. It does
not certify that any provider implements those requirements. The existing
ABI's counted signed 32-bit arguments/results and ordered VDU bytes remain
defined in [the graphics contract](docs/compiled-graphics-abi.md).

### Resources and input identity

A resource entry has exactly three fields:

```json
{
  "source": "assets/logo.png",
  "path": "images/logo.png",
  "sha256": "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef"
}
```

Replace the example digest with the file's actual SHA-256. `source` is its
project location; `path` is its future packaged location. Names use portable
ASCII POSIX paths and cannot contain traversal, backslashes, Windows device
names or reserved characters. Case aliases and file/directory collisions are
rejected separately in the input and destination namespaces, including the
entry source. Path limits are 240 characters overall and 120 per segment.

The project loader rejects symlinks in declared inputs, requires regular
files and verifies every resource's exact bytes. Limits are 256 resources,
256 KiB for the descriptor, 4 MiB for source, 16 MiB per resource and 64 MiB
for resources in total. These are preparation limits, not permissions for
executing arbitrary native code.

`app-plan.json` includes hashes and byte counts of the original descriptor,
source and resources, plus a hash of the emitted C and the existing BASIC
source map. Moving the same project does not introduce absolute input paths
or timestamps into that receipt. The source and descriptor digests describe
the bytes checked on that run; resources additionally have declared expected
digests. A later change requires another check.

This receipt does not yet include a compiler checkout identity, SDK, link map,
runtime dependency closure, license inventory or executable hash. Those belong
to the actual build/package receipt in CBAPP-03. Resource verification does
not enable BASIC file access or copy resources into a distributable app.

## Embed the supplier API

Browser consumers use the dependency-free admission export:

```js
import {prepareCompiledApp} from '@crispstrobe/crispbasic/compiler/app';

const plan = prepareCompiledApp({descriptor, source});
// plan.c, plan.sourceMap, plan.compiler, plan.requirements
// plan.readiness.resourcesVerified === false
// plan.readiness.nativePackage === false
```

This function checks descriptor and source only. Consumers must verify their
own resource bytes. The Node project API performs both checks:

```js
import {
  prepareCompiledAppProject,
  emitCompiledAppProject
} from '@crispstrobe/crispbasic/compiler/app/project';

const plan = await prepareCompiledAppProject('project/app.json');
const result = await emitCompiledAppProject('project/app.json', 'new-output');
```

The API also exposes `validateCompiledAppDescriptor`, named schema/profile/
target/capability constants, and `CompiledAppError`. Source failures retain
the compiler's `filename`, physical source `line`, existing compiler `column`,
BASIC line and diagnostic code. For numbered BASIC, the compiler column is
within the unchanged statement body after the line number; for unnumbered
source it is the editor column. The CLI's JSON identifies the failure stage:

| Example code | Meaning |
| --- | --- |
| `invalid-app-descriptor` | Malformed schema, field, path, digest or collision |
| `unsupported-app-profile`, `unsupported-app-target` | A recognized profile or target is not admitted |
| `unsupported-app-host` | The requested C emission interface is not implemented |
| `unsupported-app-feature` | Authored BASIC requires a feature outside this app profile |
| `missing-app-capability` | A source requirement is absent from the descriptor |
| Existing source/compile code | Invalid source encoding, syntax or compiler language boundary |
| `app-input-unavailable`, `app-resource-integrity`, `app-input-limit` | Missing input, changed resource or preparation budget exceeded |
| `app-host-unavailable` | Source can be admitted, but no qualified native app host/SDK is available |
| `app-output-unavailable` | The output directory already exists or could not be written |

## Brickwright handoff and remaining acceptance

Brickwright can consume the versioned descriptor and browser-safe admission
API from an immutable CrispBASIC revision. It must still supply its authored
source mappings, prove the lowered pseudocode's numeric/string/control-flow
semantics, and run the shared positive and negative fixtures at that pin.
No Blocks, sprite, broadcast, costume or concurrent-script behavior is
inferred from BBC VDU support.

CBAPP-00 remains open until both repositories consume the contract. The
direct C boundary and callable entry close the first supplier substeps of
CBAPP-01/02. Cooperative cancellation adds a host stop path while retaining
the one-run allocation boundary. Next, connect a reusable C-only SDL provider for the bounded
graphical fixture and qualify its event loop, cleanup and resource package.
Global BASIC state and allocations still require deliberate ownership before
the runtime can provide repeated in-process start/stop.

Run the portable contract tests with `npm run test:compiled-app`. The
`npm run test:compiled-app:native` additionally links and executes the pipe
and direct C probes, including a separate C provider translation unit,
cooperative cancellation and the one-run entry/error contract. These native
tests are also part of `npm run test:compiler`.
This is source/emission/protocol evidence; SDL pixels, app relocation and
standalone package qualification remain separate.
