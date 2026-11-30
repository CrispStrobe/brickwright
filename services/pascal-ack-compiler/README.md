# pascal-ack-compiler — explicit ACK language and target profiles

This existing service runs the host [Amsterdam Compiler Kit](https://github.com/CrispStrobe/ack)
to compile **ANSI C, Pascal, Modula-2 or ACK BASIC** into a **DOS86 `.COM`, CP/M `.COM`, or Z80 bench ROM**. The directory, image name and legacy Pascal request remain compatible.
The [coordinated plan](../../docs/ACK-LANGUAGE-PLAN.md) tracks guest execution,
editor adoption and later platforms separately.

The source build uses the owner's `CrispStrobe/ack` fork at the repaired
revision `c9155c3bca046bc09a1113477608cb454466515a`. All eight integer smoke
fixtures built through the HTTP service and ran on the matching DOS and CP/M
runners with bw-board `bc951049f`. This service is a
host cross-compiler; the returned program executes on the selected guest.
A successful compilation is not an execution or live-endpoint qualification.

Brickwright also bundles the **ACK WASM C → CP/M** pilot. That Code route
compiles locally in a worker and emits a CP/M `.COM`. The native service
continues to provide DOS86, Z80 bench ROM, Pascal, Modula-2 and ACK BASIC routes.
The app's bundled package comes from ACK revision
`939e81fc945380d034af8df15cf14ca0ce4239bd`. The supplied ZIP SHA-256 is
`9ec19c8ad0165eea8b388c030ab089f72a7bc13114e5457a5393848b1bf429ff`.
The bundle carries the original licenses and per-file checksums.

## Request contract

```http
POST /compile
Content-Type: application/json

{"source":"program hello(output); begin writeln('hello') end."}
```

Omitting the profile fields keeps **Pascal / msdos86**. New callers select both
explicitly:

```json
{
  "source": "#include <stdio.h>\nint main(void) { puts(\"hello\"); return 0; }\n",
  "language": "c",
  "platform": "cpm"
}
```

| `language` | Server-selected suffix | Frontend selection |
| --- | --- | --- |
| `c` | `.c` | ACK ANSI C, with `-ansi` |
| `pascal` | `.pas` | ACK Pascal |
| `modula2` | `.mod` | ACK Modula-2 |
| `basic` | `.bas` | ACK's BASIC dialect |

| `platform` | Compiler target | Success metadata | Intended runner |
| --- | --- | --- | --- |
| `msdos86` | `-mmsdos86` | `cpu: "i8086"`, `abi: "dos"` | DOS 8086 service layer |
| `cpm` | `-mcpm` | `cpu: "i8080"`, `abi: "cpm"` | CP/M service layer on the Z80 |

| `z80bench` | `-mz80bench` | `cpu: "i8080"`, `abi: "z80bench"` | Bare-metal Z80 bench, 32 KiB ROM at address zero and input/output on port 0 |

DOS86 and CP/M artifacts have a `.COM` extension, but their CPU/OS contracts differ.
Consumers must use the explicit platform and ABI to select the runner. ACK's
CP/M backend emits 8080 instructions; it is not a Z80-specific optimizer.

Legacy `pascal`, `code` and `src` source aliases remain available for the
Pascal/DOS request. Use the canonical `source` field for other profiles. Unknown
fields, ambiguous source selections and unsupported profile names fail
explicitly. Clients cannot supply compiler switches, executable paths, include
paths, output paths or environment variables.

## Responses and limits

A successful response retains `success`, `format`, `bytes`, `base64` and
`warnings`. It adds `language`, `platform`, `cpu`, `abi`, `stage: "compile"`
and `executionVerified: false`. These identify compiler output, not a runnable
or deployed editor capability.

| HTTP status | Meaning |
| --- | --- |
| `200`, `success: true` | ACK returned a nonempty, bounded binary; `format` is `com` or `bin` |
| `200`, `success: false`, `errors[]` | ACK rejected the source; retain diagnostics and available line numbers |
| `400` | Invalid JSON/request, source type, conflicting fields or unsupported profile |
| `413` | Request/source exceeds its size limit |
| `500` | Compiler unavailable, timed out, exceeded diagnostic limits, or returned missing/invalid output |

The raw JSON envelope is limited to 1 MiB; source text to 512 KiB of UTF-8;
combined compiler output to 64 KiB; and a `.COM` artifact to `0xff00` bytes,
matching a 64 KiB address space loaded at `0x100`. A Z80 bench ROM is limited to 32 KiB. The default compile deadline
is 20 seconds. Each invocation uses a separate temporary directory. The wrapper
terminates timed-out compiler processes and cleans their work after completion.
These controls do not replace process/filesystem isolation for a public service.

`GET /health` describes the running service and configured ACK location. It
does not invoke ACK and does not prove any language/platform combination.
The Node server also retains `POST /` as an alias. The serverless adapter
accepts the same compile request and response contract at its routed URL.

## Run locally

Build prerequisites are a supported Unix host with a C build toolchain, flex,
bison, m4, Ninja, Lua, Python and Git. The build selects `msdos86`, `cpm`, and `z80bench` at
the pinned revision. Use a temporary directory writable by the host tools;
ACK's assembler also uses libc `tmpfile()`.

```sh
cd services/pascal-ack-compiler
ACK_WORK="$PWD/.ack-build" bash build-ack.sh
# Export the ACKDIR and ACK_BIN values printed by that command.
node server.js
```

The listener defaults to port 8080; set `PORT` to override it. `ACKDIR` names the
complete staged toolchain. `ACK_BIN` overrides the driver location; setting
only a driver path does not supply its frontends, backends or runtime libraries.
Set `CORS_ORIGIN` to the intended browser origin when integrating a client.

For example, send an explicit Pascal/CP/M request:

```sh
curl --fail-with-body http://localhost:8080/compile \
  -H 'content-type: application/json' \
  --data-binary @- <<'JSON'
{"source":"program h(output); begin writeln('hello') end.","language":"pascal","platform":"cpm"}
JSON
```

Check `success`, platform and ABI before decoding or loading the returned
base64. A `200` status alone can still contain compiler diagnostics.

## Layout and verification

| Path | Responsibility |
| --- | --- |
| `lib/` | Shared profile validation, bounded host compilation, diagnostics and response contract |
| `lib/compile-pascal.js` | Compatibility entry for existing Pascal callers |
| `server.js` | Dependency-free Node HTTP transport |
| `api/compile.js` | Function-style HTTP adapter using the same core |
| `build-ack.sh` | Pinned fork build of DOS86 and CP/M toolchains |
| `Dockerfile` | Staged compiler plus Node service image |
| `test/` | Wrapper/transport controls and optional real-compiler checks |
| `DEPLOY.md` | Image selection, controlled deployment and actual consumer qualification |

```sh
npm test
# With a built compiler, export ACKDIR/ACK_BIN and run the same tests again.
# CI additionally sets ACK_REQUIRE_REAL=1 so missing ACK fails instead of skipping.
```

Tests using a simulated compiler prove routing and failure handling only.
Real-compiler tests require a complete ACK installation and must be reported
separately from skips. Guest execution evidence belongs to the
[media-lab harness](https://github.com/CrispStrobe/brickwright-media-lab/pull/46)
and the appropriate engine. The
[ACK fork helpers](https://github.com/CrispStrobe/ack/pull/1) also keep compiler
and runtime receipts separate and bind the full staged toolchain to its source.

The image workflow validates review builds before allowing publication. Only
an eligible `main` release may publish the existing GHCR image; a feature
branch or pull request must not replace `latest`. A published image still
requires its own endpoint and consumer qualification.

## Current language and runtime boundaries

- ACK BASIC is a separate dialect from BBC BASIC/CrispBASIC. It does not inherit
  BBC procedures, VDU/graphics or the logical-device bridge.
- ACK's CP/M runtime does not support floating point. BASIC may enter runtime
  paths using floating point despite integer-looking source; compilation
  alone is insufficient evidence for that cell.
- The retained compiler pin compiled all eight matrix fixtures in
  [ACK CI](https://github.com/CrispStrobe/ack/actions/runs/46232485163), then
  passed five of eight guest executions. DOS Pascal exits 103 after an `OUTPUT`
  close diagnostic; DOS BASIC exits 255 with a file-not-found error; CP/M BASIC
  prints `TRAP!` instead of the expected output. A newer compiler candidate
  passes DOS BASIC, but this service keeps its retained pin. See the plan's
  [runtime matrix](../../docs/ACK-LANGUAGE-PLAN.md#initial-implementation-checkpoint)
  and media-lab receipts for exact source and runner identities. These smoke
  fixtures do not establish complete language or hosted-service support.
- Existing GCC/SDCC/cc65 MCU compilers and CrispBASIC's C99 route retain their
  ownership. ACK objects and runtimes are not interchangeable with theirs.

No hosted route should be marked verified from this service's health response,
unit tests or successful compilation alone. The existing editor endpoint and
readiness gates require a separately recorded compile-to-guest run.

## Licensing

This wrapper is MIT. ACK's compiler and runtime are BSD-3-Clause; preserve
applicable notices when distributing runtime code. Compiler licensing does
not automatically change the license of an authored program or its other
linked components. See the fork's `Copyright` and media-lab's `COPYING.ACK`.
