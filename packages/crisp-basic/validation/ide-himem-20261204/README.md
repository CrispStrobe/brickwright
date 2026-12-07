# SDLIDE's `HIMEM = PAGE + &1000000`: hosted memory profile 1

SDLIDE line 17 sets `HIMEM = PAGE + &1000000`. This lowers HIMEM from its
initial `PAGE + &2000000`. Line 4702 later compares native pointers with
`PAGE` and `HIMEM` (`IF link%% < PAGE OR link%% > HIMEM SYS FNfree, link%%`).
Lines 2423/2425 contain `PAGE = PAGE + &200` only inside a string. This step
defines hosted memory profile 1 (roadmap P20-C2) and compiles `PAGE` reads,
`HIMEM` reads and `HIMEM =` under it.

## Contract

- **Routes.** Only the native target with `native-bbcsdl` numbers (exact
  signed 64-bit integers) is admitted. Every other route refuses `PAGE`/`HIMEM`
  with `unsupported-memory-profile` and its own reason. Compact targets have no
  memory image. WASM and boards have no reserved native address range. Native
  binary64 numbers are not an exact address contract.
- **Layout.** A program that uses either name reserves an address range on
  first use (`mmap` with `PROT_NONE`/`MAP_NORESERVE`, or `VirtualAlloc`
  `MEM_RESERVE`). The range has no access rights. The layout follows the pinned
  SDL interpreter: `PAGE` = base + `&31C00` (bbcsdl.h), and initial `HIMEM` =
  base + DEFAULT_RAM = `PAGE + &2000000` (version.h). The range is MAXIMUM_RAM:
  `&100000000` on 64-bit hosts and `&10000000` on 32-bit hosts. The reservation
  is halved while it fails, as long as it stays above DEFAULT_RAM.
- **Values** are real native addresses, assigned by the host as in the
  reference. No host allocation can fall between `PAGE` and `HIMEM`, so the
  classification at 4702 gives the right answer for host pointers
  ([case](oracles/himem-probe.mjs) `compare-sdlide-4702`).
- **`HIMEM = n`** follows bbexec.c THIMEML and `oshwm` exactly. The value is
  truncated to an integer (`expri`, including AArch64 saturation), aligned
  with `& -4` and narrowed to a pointer. It fails with **fatal error 0
  `No room`** (reported as error 512 and not trappable, like the reference) in
  three cases:
  - below `END + STACK_NEEDED` (512);
  - above base + MAXIMUM_RAM;
  - when its low 32 bits are zero. `oshwm` returns the address as a 32-bit
    `heapptr`, and 0 means failure.

  HIMEM is stored as a 32-bit offset from the base, as the interpreter's
  `heapptr himem` is. So `base + 2^32`, when accepted, reads back as the base.
- **Not a no-op, but two declared differences.** Compiled variables, arrays and
  strings live in host storage outside the range, so `END` = `PAGE`, and HIMEM
  does not limit them. As a result:
  1. a request just above `PAGE` succeeds, where the reference refuses because
     it would cut into its own program and heap (`low-request`); and
  2. a `DIM` larger than a lowered HIMEM succeeds, where the reference gives
     error 11 `DIM space` (`heap-below-himem`).

  Both differences are recorded below and not counted as matches. SDLIDE's own
  request leaves 16 MB, far above its program and heap at line 17.
- **Still refused:** `PAGE =` (it relocates the interpreter's program),
  `LOMEM`, `TOP`, `END` as a value, indirection and memory `DIM`.

## Evidence

| Check | Result |
| --- | --- |
| Unit tests | [tests/compiler-memory-profile-core.test.mjs](../../tests/compiler-memory-profile-core.test.mjs), added to `test:compiler`: 9 tests. They cover route refusals on all 36 catalog targets plus native binary64, and refusal positions. Programs are built with `-std=c99 -pedantic-errors` and UBSan, then run to check initial values, alignment, real truncation, all `No room` boundaries, untrappability, trapped `Type mismatch`/`Number too big`, both upper-bound outcomes and the 4702 comparison. All pass on macOS arm64. |
| [Probe](oracles/himem-probe.mjs) | 62 programs: 60 comparable cases and 2 declared differences. Each prints only values relative to `PAGE` or the base. |
| References | [CrispBASIC native host](oracles/reference-crisp-linux-x64.json) (pinned BBCSDL, Linux x64; its `main` sets MaximumRAM = DEFAULT_RAM). The **unmodified** console interpreter (`console/linux/makefile`, `console/macm1/makefile` at 6c302988), [Linux x64](oracles/reference-console-linux-x64.json) and [macOS arm64](oracles/reference-console-darwin-arm64.json). The program is typed into immediate mode, so the reference's own tokenizer reads it. |
| Compiled | `crisp-host` (PAGE offset &11300, MaximumRAM &2011300), `console` (offset &11300) and the default `sdl` profile. Built with gcc 13.3 on Linux x64 and Apple clang on macOS arm64 with UBSan. |
| [Comparison](oracles/comparison.json) | **0 mismatches, 300/300 comparable results.** That is 60/60 for each pair: crisp-host vs crisp (Linux), console and sdl vs console (Linux), and console and sdl vs console (macOS). |
| [Audit](ide-audit.json) | Both locked hashes are verified; 74 attempts, 0 C emitted, 74 refused. SDLIDE native/native-bbcsdl now stops at **41:1**, `SYS "SetWindowText", @hwnd%, Title$` (`forbidden-feature`, "OS calls are not portable"). The other 36 SDLIDE routes stop at 17:1 with `unsupported-memory-profile`. TouchIDE stays at 397:64 on all 37 routes. |

The references found three behaviors that source reading alone would have
missed. All three are now mirrored or tested:

- MaximumRAM in CrispBASIC's own native host is DEFAULT_RAM, not 4 GB. The
  constants are therefore compile-time macros, and each reference is met with
  its own values.
- `heapptr` truncation makes `base + 2^32` read back as the base.
- `oshwm`'s 32-bit return value makes the result depend on the base. On macOS
  arm64 the base is 4 GB-aligned, so `base + 2^32` is `No room`. On Linux,
  where the base is `&400000`, it succeeds.

On AArch64, `HIMEM = 1E30` saturates to `No room` instead of
`Number too big`, in both the reference and compiled code.

## Finding outside this step

The reference keeps only the low 32 bits of hex literals unless `*HEX 64` is
active (bbeval.c, `liston & BIT2`). `PRINT &100000000` prints 0 and
`&123456789` prints 591751049. The compiler reads them as 64-bit values. The
probes therefore avoid hex literals longer than eight digits. SDLIDE's
`&1000000` is not affected. The compiler's literal handling needs its own fix.

## Remaining boundary

- Line 4702 also needs `PROC_setptr`, structure addresses and `SYS`. DIMmed
  blocks would have to live inside the reserved range for "inside
  `[PAGE, HIMEM]`" to mean "BASIC-owned".
- A `DIM`/heap limit tied to HIMEM, and `END`/`LOMEM`/`TOP`, are not modelled
  (declared above).
- Windows `VirtualAlloc` reservation and 32-bit hosts are implemented but have
  not run here.
- The next SDLIDE refusal, `SYS` at 41 (inside `IF BB4W%`), belongs to P20-C3,
  native ABI and providers.
