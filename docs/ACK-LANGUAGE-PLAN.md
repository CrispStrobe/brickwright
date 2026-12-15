# ANSI C, Pascal and BASIC: coordinated ACK integration plan

Date: 2026-11-29. Owner-requested scope: document the existing language routes,
make ACK useful across the existing repositories, and start a bounded first
implementation. **Do not create another repository.** The owner has already
created [CrispStrobe/ack](https://github.com/CrispStrobe/ack); it is the compiler
fork for this work. A future repository split needs a concrete reason and a
separate decision.

This is the coordinating plan. The current lane is
[ACK language integration](../lanes/2026-11-29-ack-language-plan.md). Existing
[language/platform work](../notes/languages.md#language-execution-across-simulator-and-silicon--2026-11-28)
and [runtime/source ownership](CODE-RUNTIME-AND-GAME-EXPORT.md) retain their
scope. ACK extends the retro toolchain family; it does not replace the MCU
compilers or CrispBASIC's BBC-compatible runtime.

## 1. Decisions

1. Keep GCC/SDCC/cc65 and their existing target runtimes for modern boards and
   established C routes. A compiler accepting C is not proof of identical C
   dialect, library, numeric model or device support.
2. Keep CrispBASIC/BBCSDL for BBC BASIC. Its host interpreter, logical device
   bridge and C99 subset compiler are distinct execution modes. ACK BASIC is
   another dialect, with its own profile and examples.
3. Expand the existing `services/pascal-ack-compiler` in place. Preserve the
   directory, container name and legacy `{source}` request; introduce explicit
   language and platform selection for new callers.
4. Start with native host ACK producing `msdos86` and `cpm` binaries. Qualify
   ANSI C, Pascal, Modula-2 and ACK BASIC individually. Compiler success and
   guest execution are separate results for all eight cells.
5. Use `CrispStrobe/ack` as the supplier while retaining upstream provenance.
   The initial compiler pin remains
   `7afa32a0a0f13e865fa2e8104e442689005cd627`; changing the remote is not a
   compiler-version upgrade. The fork's default head at the audit was
   `f735f09412f2a6902dfd815b1be36ba8c3ac294e`, which is not silently adopted.
6. Keep endpoint and UI verification gates closed until the exact hosted
   compiler response has run on the intended machine. A `.COM` extension
   cannot distinguish DOS from CP/M; responses and saved artifacts must carry
   the platform, CPU and ABI.

### Initial implementation checkpoint

The first candidate implements reproducible build/compile helpers and four
deterministic fixtures in the ACK fork, plus a strict DOS/CP/M execution
receipt consumer in media-lab. The fork's CI checks the existing consumer pin
and the candidate fork head separately. Neither branch upgrades Brickwright's
compiler pin. The follow-on service candidate extends the existing API in place
while retaining the Pascal/DOS default.

Six compiler-receipt controls and three media-harness tests pass locally.
They test provenance, stale/empty artifacts, ABI/source mismatch, tampered
bytes and false-positive run results; they are not language-conformance proof.
The first local native build stopped at libc `tmpfile()` because this execution
environment lacks `/tmp`. The subsequent
[ACK CI run](https://github.com/CrispStrobe/ack/actions/runs/46232485163)
at helper revision `4c4250cf8b02f724d8565f2fd86846278af1e777` completed both
compiler builds and **all eight compile cells for each revision**. Its receipts
bind the clean compiler source, helper/fixture source and complete staged
toolchain. Generated build products are explicitly excluded from the source
inventory; edited and untracked source files remain detectable.

The genuine CI binaries were then executed with the
[media-lab harness](https://github.com/CrispStrobe/brickwright-media-lab/pull/46)
at `5964bb9da7ea2ed2b58a2ceee5233b51654d2970`, bw-board
`7edad380200f800fd42b4fee6c859d1cf908db33` and Brickwright
`5890b43a1f6be35bc40bc07ff65c8279bed70db2`. The fixtures check arithmetic and
exact console output, bounded termination, zero exit and unsupported services.
The initial runtime result is:

| Language / platform | Retained compiler `7afa32a0` | Candidate compiler `4c4250cf` |
| --- | --- | --- |
| ANSI C / DOS86 | Pass | Pass |
| Pascal / DOS86 | Fail: `OUTPUT` close error, exit 103 | Same failure |
| Modula-2 / DOS86 | Pass | Pass |
| ACK BASIC / DOS86 | Fail: file-not-found error, exit 255 | Pass |
| ANSI C / CP/M | Pass | Pass |
| Pascal / CP/M | Pass | Pass |
| Modula-2 / CP/M | Pass | Pass |
| ACK BASIC / CP/M | Fail: `TRAP!`, wrong output despite exit 0 | Same failure |

Thus the retained pin passes **5/8** smoke executions and the newer candidate
**6/8**. Both complete runtime receipts remain failed; neither a printed marker
nor exit zero alone is sufficient. These are named fixture results, not full
language conformance or hosted-service qualification. The compiler pin remains
unchanged. Raw manifests, binaries, runtime receipts and artifact provenance are
preserved in media-lab's
[immutable matrix record](https://github.com/CrispStrobe/brickwright-media-lab/tree/93e39c456323fdc1d0a937b4cd4209cb9ba6280e/projects/ack/results/2026-11-29-matrix).

A [fresh historical-binary receipt](https://github.com/CrispStrobe/brickwright-media-lab/blob/5964bb9da7ea2ed2b58a2ceee5233b51654d2970/projects/ack/results/dos-recheck-2026-11-29.json)
records strict 8086 XT execution on bw-board `7edad380`: the existing C and
Modula-2 examples exit 0; Pascal still prints its expected numbers, then an
`OUTPUT` close diagnostic and **exits 103**. No unsupported DOS calls were
reported. Keep Pascal cleanup as an open defect; the previous “cosmetic”
classification is not sufficient acceptance.

A targeted trace of the retained-pin Pascal fixture localizes that failure:
bw-board's DOS `INT 21h/AH=3Eh` rejects closing standard-output handle `1` with
carry set and error `6`. ACK then reports `OUTPUT` close failure and exits 103.
This is an implemented DOS operation with incorrect standard-handle behavior,
so an empty unsupported-service list cannot detect it. The next fix belongs in
bw-board's DOS handle bookkeeping, with exact-artifact and handle-lifetime
regressions; see the [owning plan candidate](https://github.com/CrispStrobe/bw-board/pull/792).
No emulator source change is part of this service slice.

The owner approved the Brickwright plan and claim, merged in
[PR #1870](https://github.com/CrispStrobe/brickwright/pull/1870) after its checks
passed. The service/API candidate now adds the explicit profiles, shared HTTP
validation, bounded compiler invocation and target metadata described below.
Build recipes select both targets from the retained fork pin. Review image
validation is separate from main-only publication; neither changes the editor
endpoint or marks guest execution verified. See the
[service contract](../services/pascal-ack-compiler/README.md) for exact limits.

## 2. What already exists

Baseline sources inspected: Brickwright `90ce67c`, media-lab `a42c51d`, bw-board
`7edad380`, stc-compiler `bf9da5c`, plus the default branches of CrispBASIC and
sb3-creator. These source observations are not a report of the current live
website, container registry or physical hardware. See the references below.

### Existing C routes

| Machine/profile | Existing compiler family | Boundary to preserve |
| --- | --- | --- |
| STC / 8051 | SDCC mcs51, optional WASM and hosted | Target-specific memory/startup; hosted route uses C99 mode |
| AVR / Arduino | avr-gcc; sketches use C++ | Library/toolchain versions matter; CrispBASIC's binary64 profile needs the qualified compiler |
| RP2040 / Pico | ARM GCC; separate SDK builds | Hosted SRAM images and SDK flash/UF2 builds have different boot guarantees |
| STM32 | ARM GCC | Per-part vectors, linker layout and supported peripherals |
| 6502 / Eater 65C02 | cc65 | Its C subset and runtime, not a blanket modern ANSI/C99 conformance claim |
| Z80 bench / CP/M | SDCC | Bench ROM and CP/M `.COM` are different ABIs; stc-compiler already has `z80-cpm` |
| RV32 | shecc WASM subset; GCC + picolibc | Small educational C and fuller GCC console ELF routes are separate from Linux |
| ESP8266 | Xtensa GCC + bw8266 | SDK-free target shim; not an unrestricted Arduino/wireless runtime |
| 8086 DOS | SmallerC WASM pipeline; ACK host compiler | SmallerC's frontend/assembler/startup route is not full libc; ACK has its own runtime |
| 386 | GCC experiments and finite DJGPP/CWSDPMI evidence | This does not establish a general deployed editor compiler or all DPMI clients |

See [the generated matrix](generated/LANGUAGE-DEVICE-MATRIX.md),
[stc-compiler](https://github.com/CrispStrobe/stc-compiler/blob/main/README.md)
and [SmallerC's wrapper](../overlay/scratch-gui/src/lib/smallerc-wasm/compiler.js).
The matrix is generated capability data; add measured ACK profiles there only
after qualification, not by editing the generated table alone.

### ACK is already integrated

| Location | Existing behavior | Still missing |
| --- | --- | --- |
| [Pascal service](../services/pascal-ack-compiler/README.md) | Host ACK, Pascal to 8086 DOS `.COM`, Node HTTP and function adapters, Docker recipe | Broader request contract, target qualification, an independently verified live endpoint |
| [DOS/CP/M route registry](../overlay/scratch-gui/src/lib/bw-debug/dos-toolchain-routes.js) | Pascal hosted DOS route; CP/M run route accepts compiled bytes | DOS endpoint is null and unverified. CP/M run proof does not supply a compile endpoint |
| [CP/M workflow](../.github/workflows/ack-z80-cpm.yml) | Builds pinned ACK, compiles a Pascal sieve, runs it through the actual Z80 CP/M layer | Four-language matrix and a shared build manifest; latest CI was not rechecked by the initial audit |
| [Media ACK project](https://github.com/CrispStrobe/brickwright-media-lab/blob/main/projects/ack/README.md) | Reproducible DOS Pascal, C and Modula-2 samples with binaries and captured output | Missing ACK BASIC and systematic CP/M sample receipts |

The media project's historical Pascal sieve is 4,138 bytes, C factorial 13,990
bytes and Modula-2 sieve 18,688 bytes. The recorded Pascal run printed correct
results and then `file OUTPUT: close error`; the initial implementation's fresh
recheck above confirms exit 103 on the inspected runner. The other two examples
exit cleanly in both the historical record and the fresh recheck. Any later
claim about a changed emulator still needs the exact artifact rerun.

ACK's `cpm` platform emits **8080** code (`ARCH=i80`) that the Z80 can execute.
It is not a Z80-specific optimizer. The checked-in CP/M test contains genuine
ACK Pascal output and the workflow checks expected output, termination and
instruction-budget exhaustion. Its success does not qualify another language.

### BASIC is several deliberate choices

- [CrispBASIC](https://github.com/CrispStrobe/crispbasic/blob/main/README.md)
  runs a pinned real BBCSDL tokenizer/executor in native processes or restricted
  WASM workers. Host execution with simulated GPIO is not firmware on each
  named MCU. `bundle` embeds source and an interpreter; it is not AOT compilation.
- CrispBASIC's separate structured-subset compiler generates C99 and its own
  runtime. [Board qualification](https://github.com/CrispStrobe/crispbasic/blob/main/COMPILING-BOARDS.md)
  includes native GCC, Pico SDK and Arduino Uno, with actual simulator receipts
  and explicit binary64 AVR requirements. Those receipts are not physical-board
  proof. Brickwright's [integration](CRISPBASIC-C99.md) preserves authored BASIC.
- Retro choices already include BBC BASIC Z80, MS BASIC 6502, PicoBB, DOS
  uBASIC and ELKS BASIC. uBASIC's DOS build requires 80186 instructions. The
  GW-BASIC route remains gated; naming it in the README does not qualify it.
- ACK BASIC does not promise BBC BASIC `PROC`, VDU/graphics, saved-program or
  bridge semantics. Keep its lessons, lexer/profile and unsupported constructs
  explicit. Do not label an ACK BASIC execution as CrispBASIC.

### Other Pascal/OS paths

ALICE Personal Pascal has bounded DOS IDE/menu evidence, not a complete
edit/compile/save/run receipt. Minix 2.0.4 reaches a shell on the experimental
386 machine with a 16-bit protected-mode kernel; that does not establish a
working native ACK compiler inside the image. Minix 1.7 and Free Pascal remain
separate investigations. No general MCU Pascal route or arbitrary Pascal-to-
blocks round trip was established by this audit.

## 3. Platform scope

The table follows ACK's [pinned README](https://github.com/CrispStrobe/ack/blob/7afa32a0a0f13e865fa2e8104e442689005cd627/README)
and [example build matrix](https://github.com/CrispStrobe/ack/blob/7afa32a0a0f13e865fa2e8104e442689005cd627/examples/build.py).
A listed compiler target is not automatically a Brickwright machine or a
qualified language/runtime combination.

| ACK platform | Artifact / CPU / OS | Brickwright decision |
| --- | --- | --- |
| `msdos86` | 8086 DOS `.COM`; optional small-model MZ exists upstream | First tier; retain tiny-model `.COM` for this service |
| `cpm` | 8080 CP/M `.COM`, runnable on Z80 | First tier, **no floating point**; language/runtime gates remain per cell |
| `pc86` | Bootable 8086 floppy | Next experiment: console/integer examples, minimal BIOS/runtime; not DOS |
| `msdos386` | 32-bit DOS DPMI executable | Later integer-first proof with preloaded CWSDPMI; no general DPMI or FPU claim |
| `minix68k` | 68000 Minix executable | Compiler/backend candidate for the future 68000 track, requiring a new SBC platform/runtime |
| `linux68k` | 68020 Linux ELF | Does not directly match the planned 68000 SBC |
| `linux386` | i386 Linux ELF, limited runtime/syscalls | No inference from the existing x86 CPU or RV32 Linux support |
| `linuxmips` | Little-endian MIPS32r2 Linux | No current corresponding machine acceptance |
| `linuxppc` | 32-bit PowerPC Linux ELF | No current corresponding machine acceptance |
| `osx386`, `osxppc` | Historical x86/PowerPC Mach-O | Not current macOS application targets |
| `pdpv7` | PDP-11 Unix V7 binary | Separate emulator/OS proposal if needed |
| `rpi` | VideoCore IV GPU binary | **Not ARM, RP2040 or Pico**; example matrix is C-only and FP is incomplete |
| `em22` | EM22 intermediate bytecode | Research only; Pascal is disabled in the example matrix due to library symbol conflicts |

ACK's CP/M README explicitly states that floating-point operations terminate
the program. Descriptors giving float/double sizes do not establish a usable
runtime. BASIC can exercise floating point internally even when its source
looks like integer arithmetic; a successful link therefore cannot qualify
CP/M BASIC. Prefer a string-only diagnostic fixture first and report blocked
numeric behavior explicitly.

`pc86` has a small memory model, limited/stubbed system calls and FPU-dependent
floating point. `msdos386` needs a preloaded DPMI host and an FPU for floating
point. The existing finite CWSDPMI proof is useful evidence, not acceptance of
ACK's complete runtime. Initial 386 work must be integer-only and must record
actual runtime dependencies; do not assume BASIC is integer-only by appearance.

### DOS386 floating-point execution gate

Use the FreeDOS and CWSDPMI media already pinned for the DOS386 guest. With
the qualified ACK stack-loader release, run the Algol 68S rectangle lesson
and a Fortran `REAL` arithmetic and formatting program in Brickwright and
DOSBox. Retain the artifact hashes, exact output and exit statuses. The
rectangle program must print `42`; exit zero alone previously passed even
when the 386 model had discarded x87 operations.

Give the 386 guest a qualified x87 implementation or a qualified software
floating-point runtime. Preserve the existing behavior for machines configured
without a coprocessor. Until the implementation is available, a DOS386 run
advertised for integers must report an unsupported floating-point operation
before it can display a silently corrupted result. Cover failed and stopped
runs as well as a subsequent successful run.

Enable the Fortran and Algol 68S profiles in the language-profile registry
after the corresponding boundary passes. Require all twelve gallery lessons
per profile, the floating-point probe, and both Scratch Stage and selected
386 Run entries to produce the expected results. Generate the displayed matrix
from the updated registry.

The upstream build matrix lists all four languages on most historical native
targets. This is build intent, not a current end-to-end support certificate.
Historical backend directories are not ready-made supported platforms.

There is no ready maintained ACK route here for 8051, AVR, 6502, Cortex-M,
RP2040/STM32/nRF, RISC-V, Xtensa, ARM64 or LEGO H8. A new backend is a separate
compiler project, not a switch in the UI. Continue using their established tools.

## 4. Compiler service and artifact contract

Keep the service in this repository; no new compiler repository or parallel
deployment is needed. The first extension is:

```json
{"source":"program hello(output); begin writeln('hello') end.","language":"pascal","platform":"msdos86"}
```

`language` is a fixed enum: `c`, `pascal`, `modula2`, `basic`. `platform` is a
fixed enum: `msdos86`, `cpm`. Omitting both retains Pascal/DOS behavior. Only
server-selected lowercase suffixes and flags reach ACK: `.c` + `-ansi`, `.pas`,
`.mod`, `.bas`; no arbitrary command, path, include search path or compiler
flags are accepted over HTTP.

Success keeps `{success, format, bytes, base64, warnings}` and adds language,
platform, CPU and ABI. It describes **compiler output only**. Unsupported
request profiles fail explicitly; compiler diagnostics remain learner errors;
missing compiler, timeout or malformed output remain service failures. Reject
oversized source/output, bound diagnostics and isolate temporary directories.
Before opening a public endpoint, qualify process/resource isolation,
concurrency, source privacy and restricted filesystem/network access.

The build must record fork URL, upstream URL, exact revision, selected
platforms and command lines. Keep compiler, linked-runtime and user-source
licenses separate. ACK's BSD license does not automatically relicense an
authored program; carry applicable runtime notices with redistributed artifacts.
ACK uses its own object format; mixing its object files with GCC/SDCC objects
is not assumed to work.

`/health` reports service configuration, not successful compilation or a live
guest run. Never set a route's `verified` flag from health, byte counts or a
compiler unit test. In particular, feed DOS output only to the DOS runner and
CP/M output only to its CP/M service layer.

## 5. Work sequence and acceptance

| Phase | Deliverable | Acceptance / status |
| --- | --- | --- |
| ACK0 | This inventory, sibling ownership plans and compiler provenance | Record source evidence and unsupported cells; initial documentation slice |
| ACK1 | Fork-backed reproducible build/fixtures, then generalized existing service | Fork matrix compiles all eight cells at each of two revisions. Service candidate preserves the legacy contract and adds explicit profiles, bounded invocation and transport tests; its own image qualification remains required |
| ACK2 | Eight-cell compile/run qualification matrix | Initial genuine smoke matrix recorded: retained pin 5/8, candidate 6/8. Pascal/DOS cleanup and BASIC/CP/M remain failures; wider input, arithmetic, memory and error-path qualification is still open |
| ACK3 | Hosted endpoint and editor routes | Controlled deployment, real compile → correct guest execution, source preservation, Stop/restart and error UI; endpoint/verified gates advance per cell |
| ACK4 | `pc86`, then bounded `msdos386` | Bootable console example; separate DPMI/FPU and memory gates. Native Minix compilation is its own proof |
| ACK5 | Optional browser ACK/WASM experiment | Measured download/build size, worker cancellation, filesystem/process-driver adaptation and byte/output parity with native host |
| ACK6 | Future 68000 SBC and EM research | Follow the existing M68K roadmap; own startup/libsys/ROM/console port. EM22 interpreter and Pascal conflicts are separate research |

Do not complete ACK2 by multiplying a Pascal result across languages. Start
with tiny deterministic console fixtures, then arithmetic/arrays/procedures,
input, invalid source, stack/memory boundaries and any admitted floating-point
profile. Preserve raw stdout/stderr and actual termination status. A program
printing a success marker and then trapping is a failed run. Compare required
output exactly where practical, including numeric formatting and line endings.
Repeat fresh runs where state could leak. Keep emitted binaries generated by
real ACK; mocks are only for wrapper/transport failure behavior.

ACK1's test compiler doubles prove request routing and cleanup only. Real
compiler runs and real emulator runs must be separately identified in receipts.
The first branch must be reviewable without publishing `latest`; a tested main
release may publish the existing image after its own checks.

### Browser and EM distinctions

An ACK compiler ported to WASM would run in a browser worker and still emit
8086/8080 native guest code. The guest does not need a WASM runtime. ACK's
driver currently launches multiple tools, so a browser port needs a deliberate
single-worker or staged filesystem/process design; it is not just recompiling
one C file. Start host-first and use measured parity/size budgets to decide.

EM22 is a separate execution choice: compiled intermediate code plus a suitable
EM interpreter/runtime. It does not create native MCU firmware. Resolve the
known Pascal library-symbol issue before promising Pascal in that mode.

### BASIC and source conversion

Do not feed CrispBASIC's current C99 output directly into an ANSI-era ACK
frontend and assume equivalence. A future adapter needs explicit C89 lowering,
integer-width and binary64 analysis, runtime/libc replacements, memory budgets
and execution comparisons. Keep the authored BBC BASIC source and label any
generated projection. Likewise Pascal/Modula-2 readers or generators in
sb3-creator must define a qualified AST subset; arbitrary source round trips
are not part of the initial compiler service.

## 6. Repository responsibilities

| Existing repository | Responsibility / local plan |
| --- | --- |
| [brickwright](https://github.com/CrispStrobe/brickwright) | This plan, service contract, editor routes, capability evidence and source preservation |
| [ack](https://github.com/CrispStrobe/ack/blob/default/doc/BRICKWRIGHT-PLAN.md) | Upstream tracking, compiler build/smoke helpers and narrowly justified backend/runtime fixes |
| [brickwright-media-lab](https://github.com/CrispStrobe/brickwright-media-lab/blob/main/projects/ack/PLAN.md) | Reproducible source fixtures, build/run manifests, actual guest receipts and redistributable notices |
| [bw-board](https://github.com/CrispStrobe/bw-board/blob/master/docs/ACK-LANGUAGE-PLAN.md) | CPU/ABI execution and bounded DOS/CP/M/DPMI evidence; no compiler dependency in the emulator core |
| [crispbasic](https://github.com/CrispStrobe/crispbasic/blob/main/ACK-INTEGRATION.md) | BBC BASIC semantics, interpreter and C99 compiler; any future C89 lowering owned upstream |
| [stc-compiler](https://github.com/CrispStrobe/stc-compiler/blob/main/docs/ACK-LANGUAGE-PLAN.md) | Existing GCC/SDCC/cc65 targets, explicit host APIs; avoid duplicate ACK service ownership |
| [sb3-creator](https://github.com/CrispStrobe/sb3-creator/blob/main/docs/ACK-LANGUAGE-PLAN.md) | Future qualified language projections/readers and semantic refusal behavior |

These sibling documents are delivered as a coordinated change set. Their
default-branch links become available when the corresponding changes land;
review branches/PRs carry candidates first. No application-wrapper or bridge
repository needs speculative code changes for the initial host service.

## 7. Evidence and remaining decisions

Initial source audit references include the
[ACK DOS recipe](https://github.com/CrispStrobe/brickwright-media-lab/tree/main/projects/ack),
[CP/M target README](https://github.com/CrispStrobe/ack/blob/7afa32a0a0f13e865fa2e8104e442689005cd627/plat/cpm/README),
[DOS386 runtime limits](https://github.com/CrispStrobe/ack/blob/7afa32a0a0f13e865fa2e8104e442689005cd627/plat/msdos386/README),
[PC86 runtime limits](https://github.com/CrispStrobe/ack/blob/7afa32a0a0f13e865fa2e8104e442689005cd627/plat/pc86/README),
[VideoCore target](https://github.com/CrispStrobe/ack/blob/7afa32a0a0f13e865fa2e8104e442689005cd627/plat/rpi/README),
[finite DPMI receipt](https://github.com/CrispStrobe/bw-board/blob/master/docs/I80386-DPMI-HIGHMEM-AT-RESULTS.md)
and the [M68K roadmap](../PLAN.md). The 68000 SBC is planned, not shipped;
its proposed core and console hardware still need their own acceptance.

Open decisions are driven by evidence: which BASIC CP/M subset survives the
runtime, how to resolve the reproduced Pascal DOS cleanup failure, whether the
candidate's DOS BASIC improvement justifies a separately qualified pin move,
whether public
hosting is needed before a local/native compiler adapter, and whether browser
ACK's measured cost justifies the port. No decision here authorizes replacing
working MCU routes, adopting the fork's newest compiler revision, deploying a
public service or creating another repository automatically.
