# Independent compilation targets

## Planned NES and Amiga profiles (not yet supported)

See [NES-04 and AMIGA-07](PLAN.md#nes-and-amiga-native-compilation--14-december-2026) and the [shared roadmap](https://github.com/CrispStrobe/brickwright/blob/main/docs/NES-AMIGA-ROADMAP.md). Reuse compact C89 and original-68000 legacy target support, with actual NROM and base-68000 guest runtimes, qualified compiler suppliers, relocated maps and strict memory/profile admission. Rich C99 graphics on Amiga is a separate measured extension. Existing `amigacpm` targets CP/M-68K, not AmigaOS; neither it nor Linux m68k is a HUNK or Amiga boot profile. Existing target table and counts remain unchanged until actual guest gates pass.

CrispBASIC's own parser and code generators compile BASIC directly to C and
then to each machine's normal executable or firmware format. The compiler
does not invoke Cowgol, translate BASIC into Cowgol, or link a Cowgol runtime.
The [pinned target reference](compiler-platforms/target-reference.json) records
the application targets used to compare coverage.

There are **38 canonical CrispBASIC targets**, including compact EM44,
its 16-bit EM22 sibling, expanded KIM-1 and the standalone Spectrum ROM.
The compiler covers the application routes in the pinned
reference: `cgen-host` and `cgen-console` both resolve to `native`, and
CrispBASIC also retains its separate `pico` flash/UF2 route. The compact CPU gate qualifies the `em44`, `em22` and `kim1` routes.
`wasm-tools` in the reference is a distribution of compiler tools, rather than
an application target. CrispBASIC's existing JavaScript compiler modules run
in browsers directly; no additional compiler-in-WASM process is needed to
generate C there.

This is compiler-route coverage, not a claim of identical interpreter, SDL,
peripheral or physical-hardware support. The [platform support matrix](PLATFORM-SUPPORT.md)
distinguishes those capabilities, including native macOS/Windows compilation
and the separate [shared SDL VDU replay route](GRAPHICS.md).

```sh
node bin/crispbasic.mjs compile --list-targets
node bin/crispbasic.mjs compile --list-targets --json
node bin/crispbasic.mjs compile program.bas --target cpmz80 -o program.com
node bin/crispbasic.mjs compile program.bas --target esp32-c3 -o program.zip
node bin/crispbasic.mjs compile program.bas --target wasm32-wasi -o program.wasm
```

The JSON catalog identifies each target's compiler, output format, extension,
numeric profile and companion artifacts. `--json` on a build returns real
artifact hashes and compiler commands. `--emit-c` stops after C generation;
`--emit-project` on an SDK target exports a buildable project archive. Neither
is reported as a completed firmware build.

## Simulator host source targets

`compileSource(source, {target: 'calliope-mini-v1'})` emits C99 for an external
Calliope mini 1.x nRF51 simulator host. BASIC digital I/O accepts logical ring
pads P0–P3 as `0`–`3`. The host maps those IDs to GPIO 0, 1, 2, and 22 and
supplies the SDK ABI for input, output, UART, and timing. This API entry emits
C source for simulator integration. Building a physical-device image requires
a separate board package and hardware qualification.

## Target map

`C99` below uses the established compiler and its full documented subset.
`C89` uses the compact profile described in the next section. CPU and OS
requirements are part of the target: an ELF for Linux cannot substitute for
a DOS, TOS, CP/M or bare-metal executable.

| Canonical target | Machine / environment | Direct C toolchain | Produced application |
| --- | --- | --- | --- |
| `native` | Host OS; aliases `host`, `cgen-host`, `cgen-console` | Host GCC-compatible C99 compiler | Host-validated ELF, Mach-O or PE application |
| `pico` | Raspberry Pi Pico, RP2040 flash boot | ARM GCC and pinned Pico SDK | `.uf2`, `.elf`, `.bin` |
| `arduino-uno` | ATmega328P, 16 MHz | AVR GCC with binary64 / libf7 | `.hex`, `.elf` |
| `arduino-nano` | Classic ATmega328P Nano, 16 MHz | AVR GCC with binary64 / libf7 | `.hex`, `.elf`; separate bootloader budget |
| `arduino-mega` | ATmega2560, 16 MHz | AVR GCC with binary64 / libf7 | `.hex`, `.elf`; 68 usable digital pins |
| `atmega168p` | Bare ATmega168P, 16 MHz | AVR GCC with binary64 / libf7 | `.hex`, `.elf`; 16 KiB flash / 1 KiB SRAM |
| `microbit-v2` | nRF52833 | PlatformIO Nordic nRF52 / Arduino C99 | Firmware ZIP, ELF, project ZIP, board JSON |
| `esp8266` | NodeMCU ESP8266 | PlatformIO Espressif8266 / Arduino C99 | Firmware ZIP, ELF, project ZIP, board JSON |
| `stm32` | Blue Pill STM32F103C8 | PlatformIO ST STM32 / Arduino C99 | Firmware ZIP, ELF, project ZIP, board JSON |
| `pybadge` | Adafruit PyBadge M4 | PlatformIO Atmel SAM / Arduino C99 | Firmware ZIP, ELF, project ZIP, board JSON |
| `esp32` | ESP32 DevKit | PlatformIO Espressif32 / Arduino C99 | Firmware ZIP with flash map and all required images |
| `esp32-c3` | ESP32-C3 DevKitM-1 | PlatformIO Espressif32 / Arduino C99 | Firmware ZIP with flash map and all required images |
| `esp32-s3` | ESP32-S3 DevKitC-1 | PlatformIO Espressif32 / Arduino C99 | Firmware ZIP with flash map and all required images |
| `rp2040-sram` | RP2040 SRAM loader, Cortex-M0+ | ARM GCC plus newlib/picolibc C99 | `.elf`, raw `.bin`, `.image.json` |
| `riscv32` | RV32IMAC / ILP32 console machine | RISC-V GCC plus newlib/picolibc C99 | `.elf`, raw `.bin`, `.image.json` |
| `wasm32-wasi` | WASI preview1 console | Clang/WASI SDK or Emscripten C99 | `.wasm` command |
| `wasm32-brickwright` | WASI plus CrispBASIC digital/timing imports | Clang/WASI SDK or Emscripten C99 | `.wasm` command |
| `lx386` | Linux x86, 32-bit | `i686-linux-gnu-gcc`, C99 | Static Linux `.elf`, image JSON |
| `lxthumb2` | Linux ARMv7-A Thumb-2, hard-float | `arm-linux-gnueabihf-gcc`, C99 | Static Linux `.elf`, image JSON |
| `lxppc` | Linux PowerPC, big-endian 32-bit | `powerpc-linux-gnu-gcc`, C99 | Static Linux `.elf`, image JSON |
| `lx68k` | Linux m68k, 68020/68881 ABI | `m68k-linux-gnu-gcc`, C99 | Static Linux `.elf`, image JSON |
| `cpm8080` | CP/M 8080 | ACK C89, `cpm` platform | `.com`, loaded at `0100h` |
| `cpmz80` | CP/M Z80 | SDCC C89 | `.com`, loaded at `0100h` |
| `zx-spectrum-rom` | ZX Spectrum 48K and 128K reset ROM | SDCC C89 | 16 KiB `.bin` with ULA text output |
| `msdos` | 8086 MS-DOS 2+ | ACK C89 plus CrispBASIC MZ writer | Genuine `.exe` with DOS PSP and stack allocation |
| `unixv7` | PDP-11 UNIX V7 | ACK C89, `pdpv7` platform | V7 `a.out` in `.exe` file |
| `bbct` | BBC MOS / Tube 65C02 | cc65 C89 | `.bin`, load/entry `0x0e00` |
| `bbctiny` | BBC MOS / Tube 65C02 | Same checked cc65 compact runtime | `.bin`, load/entry `0x0e00` |
| `bbct6502` | BBC MOS / Tube NMOS 6502 | cc65 C89 with 6502 instructions | `.bin`, load/entry `0x0e00` |
| `eater6502` | W65C02, 1 MHz, ACIA at `0x5000` | cc65 C89 | 32 KiB `.bin` ROM with reset vector |
| `kim1` | Expanded NMOS KIM-1, KIM monitor TTY and RAM at `$2000`–`$3FFF` | cc65 C89 | Addressed Intel HEX (`.hex`), entry `$2000` |
| `stc89c52rc` | 8052-compatible STC, 11.0592 MHz, 12T | SDCC C89, large model | Intel HEX `.ihx`, 8 KiB flash limit |
| `fuzix6303` | FUZIX on 6303 | FCC C89 | FUZIX `.exe`, fixed load at `0x0100` |
| `bk10dx` | BK DX-DOS console ABI | ACK PDP-11 C89 plus own startup | Load-address/length `.bin`, debug `.ack` |
| `em44` | ACK EM44 interpreter (`em_int`) | ACK C89 exported to readable EM, linked as external EM with the C runtime | EM44 load image `.em`, exported EM `.e` |
| `em22` | ACK EM22 interpreter (`em_int`), 16-bit `int` and pointers | Same route with `-mem22`; exported EM declares `mes 2,2,2` | EM22 load image `.em`, exported EM `.e` |
| `ataritos` | Original 68000 Atari TOS / GEMDOS | GCC `-m68000`, C89, own runtime | Relocatable `.tos`, debug `.elf` |
| `amigacpm` | Original 68000 CP/M-68K | GCC `-m68000`, C89, own runtime | Absolute CP/M `.68k`, debug `.elf` |

The `microbit-v2` SDK target supports `PROCmatrixPlot(x,y,level)` and
`PROCmatrixClear` for the board's built-in 5 × 5 LED matrix. Coordinates
are integers from 0 to 4, with (0,0) at the top left. Brightness is an
integer from 0 (off) to 15. The native driver scans the LEDs while the
program runs, including during `PROCdelay` and serial input. Board pins
5 (button A) and 11 (button B) accept `PROCpinMode(pin,"input-pullup")`.
`FNdigitalRead(pin)` reports 0 while the button is held.

`lx386` selects i386 instructions for generated C, but the selected Linux libc
also determines the minimum usable CPU. The qualified Debian i686 libc and
QEMU result do not establish execution on a physical original 80386. Likewise,
Linux m68k uses its libc's 68020/68881 ABI; the Atari and CP/M-68K routes use
68000-only startup and arithmetic and do not borrow that Linux libc.

## Language and numeric profiles

The `native` default remains `native-bbcsdl`. Other C99 targets default to
`binary64`. These profiles retain the compiler's existing arrays, strings,
procedures/functions, input, DATA/READ, maths and supported I/O; see
[COMPILER.md](COMPILER.md). Resource limits still apply to every application.

The 16 C89 targets default to **`portable-integer`**. This is an explicit,
bounded subset implemented in `src/compiler/compact.mjs` over the same
CrispBASIC parser. It does not package an interpreter or silently replace
floating point with integer arithmetic.

| Area | Compact profile contract |
| --- | --- |
| Values | Exact signed 32-bit default and `%` variables, even when C `int` is 16 bits; checked integer literals |
| Arithmetic | Checked `+`, `-`, `*`, signed `DIV`/`MOD`, comparisons, bitwise operators and shifts with counts 0..31 |
| Arrays | Static `DIM`, inclusive constant bounds, multidimensional indexing, checked access, repeated-DIM preservation, scalar fills, staged comma-separated initialization, rank/upper-bound queries and checked signed32 numeric `SUM` |
| Control flow | Inline/block `IF`, `CASE`, `FOR`, `WHILE`, `REPEAT`, matching `EXIT`, `END`/`QUIT` |
| Output | Literal strings including Latin-1 bytes, integer `PRINT`, field widths, separators, hex, BBC-style nine-significant-digit default formatting and exact CRLF |
| Storage | Static variables/arrays; no heap allocation, dynamic strings or recursive calls |
| Diagnostics | Unsupported syntax is rejected with the BASIC source position; integer overflow, division by zero and bounds errors terminate explicitly |

Real-number literals, `/`, exponentiation, dynamic string expressions,
user-defined PROC/FN, `INPUT`, `DATA`/`READ`, `@%` changes, byte/wide-integer
variables and portable GPIO/timing calls are outside this compact profile.
These limitations are observable compile errors, not untested successful
translations. Integer overflow is a profile limit: full BBC BASIC can promote
some expressions beyond signed 32-bit. Choose a C99 target when that behavior
is required. Small target memory limits can be tighter than the frontend's
32 KiB static-storage ceiling.

## Machine contracts and packaging

Compile a compact BASIC program for an expanded KIM-1 and import the Intel HEX
in the KIM-1 program loader. Use the ROM monitor and 300-baud TTY, then enter
`2000 G`. The runtime uses the monitor’s seven-bit TTY calls and returns to
`KIM>` on completion or after printing a BASIC runtime error. RAM from `$2000`
through `$3BFF` holds code and static data, with `$3C00`–`$3FFF` reserved for the
C stack. The unexpanded 1 KiB KIM-1 cannot run these images. The
[CPU qualification](validation/kim1-compact-20261205/README.md) records exact
execution and the reproducible emulator and compiler setup.

SDK platforms are pinned in
[`src/compiler/sdk-boards.json`](src/compiler/sdk-boards.json). Install
`platformio==6.1.18`; `--platformio /path/to/pio` selects its executable.
Each exported project includes CrispBASIC's own C/C++ console and pin adapter,
the generated program, a board profile and the pinned PlatformIO configuration.
Invalid or reserved pins are rejected before the SDK hardware call.

ESP32 ZIPs contain the SDK's complete flash-image set and offsets, including
boot images outside PlatformIO's build directory. Package validation refuses
missing or overlapping images. ESP8266 static RAM is measured from its actual
DRAM address region; a writable section in mapped flash is not counted as RAM.
The SDK build checks CPU identity, loadable ELF sections and target capacities.
Successful packaging does not establish physical flash/boot success.

RP2040 SRAM uses 264 KiB RAM, an original vector table/startup, a 16 KiB stack,
UART0 at 9600 baud and an explicit completion mailbox. RV32 uses the reference
machine's **4 MiB** address space, entry `0x1000`, a 32 KiB stack, output ECALL
64 and exit ECALL 93. Its delays advance a logical clock; it has no input or
GPIO service. The image JSON records these contracts. See the
[freestanding platform guide](compiler-platforms/README.md).

WASM commands use fixed 16 MiB linear memory by default.
Programs using the graphics host reserve 1 MiB of that memory for the stack
to support nested calls with strings. Console programs and custom budgets
below 16 MiB default to 64 KiB. The build API accepts an explicit
`stackBytes` override.
`wasm32-wasi` is console-only. `wasm32-brickwright` additionally imports six
functions from the **`crispbasic`** namespace: `pin_mode`, `digital_write`,
`digital_read`, `digital_toggle`, `delay` and `millis`. The production
[portable application host](COMPILED-WASM.md) runs both command types in
Node and browsers, with disposable workers, exact byte streams and logical
board descriptors. `tests/fixtures/compiler-wasm-runner.mjs` retains Node's
WASI as an independent execution reference. Neither path imports the
reference language's host ABI.

The shared browser catalog exposes all 37 compiler targets and aliases,
and the browser `compileSource` API emits their C99/C89 source. Final
target-specific C compilation and linking still use the real toolchains
listed above.

The DOS writer consumes ACK's linked sections, checks their bounds and emits
an MZ header with the real PSP-relative code/stack segments and 64 KiB memory
allocation. It does not rename a COM file. The Atari writer retains and
validates ELF relocations, then encodes the real GEMDOS relocation stream.
Tests load that image at several addresses. CP/M-68K uses its own absolute
header and BDOS startup. ELF companions are debug artifacts, not substitute
OS executables.

BK DX-DOS requires the system's EIS emulator ROM, because the original 1801VM1
CPU lacks instructions used by ACK's PDP-11 backend. Startup checks the ROM
signature, installs its trap vector and selects the SMK ROM page where needed.
It prints an explicit diagnostic before running BASIC if the ROM is absent.
Tests cover those startup paths and execute the program's instructions in a
separate PDP-11 CPU model; vendor ROM and physical BK peripherals have not
been executed. See the [legacy runtime contract](compiler-platforms/legacy/README.md).

## Install and reproduce

Typical Linux host dependencies are a C/C++ compiler, Python 3, GNU make,
Ninja, bison, flex, gawk, NASM and the relevant cross compilers. For compact
targets, install cc65, SDCC and uCsim.

ACK's host build also needs `m4`, Lua 5.4, `pkg-config` and `libconfig-dev`.
The emulator builders need `patch`. On Debian/Ubuntu, install
`gcc-m68k-linux-gnu` and `libc6-dev-m68k-cross` together: the latter supplies
the standard C headers even though CP/M-68K and Atari binaries do not link
glibc. The [compact CI workflow](.github/workflows/compact-targets.yml)
contains the complete tested package-install command.

These are the current build dependencies, not a declaration that every
default-production dependency meets the agreed licence policy. The
[SC05 inventory](docs/ack-em-roadmap.md#sc05) must identify the selected
compiler, SDK, linked libraries and redistributed tools, qualify permissive
default replacements, and keep GPL routes explicitly optional/reference.
All actual notices remain attached to their components.

The pinned installers build the remaining small C toolchains into a chosen
prefix:

```sh
sh scripts/install-ack-c.sh "$PWD/.build/toolchains/ack"
sh scripts/install-fcc6303.sh "$PWD/.build/toolchains/fcc"
export ACK="$PWD/.build/toolchains/ack/bin/ack"
export ACK_ROOT="$PWD/.build/toolchains/ack"
export FUZIX_CC="$PWD/.build/toolchains/fcc/bin/fcc"
```

ACK and FCC are used as **C compilers**. Their BASIC frontends are not part of
the pipeline. FCC's pinned 6303 support archive is augmented with its upstream
generic 6800 long-add helper, which that upstream archive's Makefile omits.
The installer records that adjustment and the exact source revisions.

### Compile and run compact EM44

On a Linux host with the ACK build prerequisites above, install the separately
pinned EM toolchain and compile a compact program:

```sh
sh scripts/install-ack-em.sh "$PWD/.build/toolchains/ack-em"
export ACK_EM="$PWD/.build/toolchains/ack-em/bin/ack"
export ACK_EM_ROOT="$PWD/.build/toolchains/ack-em"
node bin/crispbasic.mjs compile tests/fixtures/compact-cross.bas --target em44 -o .build/compact.em
"$ACK_EM_ROOT/lib/ack/em_int" .build/compact.em
```

The build exports readable EM as `.build/compact.e`, then assembles and links
that same module with ACK's C runtime into `.build/compact.em`. The full
`em_int` executes the linked load image. This is the checked signed32 compact
profile, with literal bytes and bounded static arrays; it does not add rich
BBC strings, floating arithmetic, PROC/FN or error handlers. The installer
keeps its ACK revision separate from the older native-C target installer.

The [EM44 suite](tests/compiler-em44.test.mjs) compares actual interpreter
execution with the same exported module through ACK's `linux386` backend and
with the host compact C build. On Linux x86-64, `--ack-em-package DIR` verifies
the relocated provider before compiling. [Package recipe and execution receipt](ACK-INTEGRATION.md#verified-em44-package-on-linux-x86-64).
The [EM03 roadmap](docs/ack-em-roadmap.md#em03) tracks EM22 capacity and runtime
qualification. Other hosted EM tool distributions, the complete
browser producer chain and richer EM output remain separate milestones.

### Other toolchain overrides

`SDCC`, `CL65`, `M68K_CC`, `AVR_CC`, `ARM_CC`, `RISCV_CC`, `CROSS_CC`,
`WASI_CC`, `WASI_SYSROOT` and `WASM_LD` select the corresponding tools.
Use `--cc` for one build. A selected compiler must still produce the requested
architecture, numeric ABI and executable format. The
[freestanding guide](compiler-platforms/README.md) explains separate libc
specs and extracted installations.

The generic RV32 route has a pinned Linux x64 installer for xPack GNU RISC-V
Embedded GCC 15.2.0-1, including the matching newlib and binary64 maths
libraries. It verifies the release archive's SHA-256 before extraction and
records the compiler and library identities:

```sh
sh scripts/install-riscv32-toolchain.sh "$PWD/.build/toolchains/riscv32"
export RISCV_CC="$PWD/.build/toolchains/riscv32/bin/riscv-none-elf-gcc"
export BW_BOARD_ROOT="$PWD/.build/bw-board"
CRISPBASIC_REQUIRE_RISCV=1 node --test --test-name-pattern=RV32 tests/compiler-freestanding.test.mjs
node scripts/verify-riscv32.mjs \
  --toolchain-provenance .build/toolchains/riscv32/toolchain-provenance.json \
  --output .build/direct/riscv32
```

`BW_BOARD_ROOT` must point to the exact `bw-board` revision in `pins.json`.
The verifier produces ELF, raw BIN and image metadata, then executes the array
query/reduction fixture twice from fresh, nonzero-filled machine memory. It
checks exact output and successful exit, the existing instruction budget,
actual stack bounds, unchanged executable bytes and reserved low memory.
This qualifies the documented console-machine contract; it is separate from
the ESP32-C3 board route and from physical RISC-V hardware.

```sh
npm run test:compiler:targets
node --test tests/compiler-target-coverage.test.mjs
node --test tests/compiler-compact.test.mjs
node --test tests/compiler-compact-cross.test.mjs
node --test tests/compiler-legacy-targets.test.mjs
node --test tests/compiler-dos.test.mjs
```

CPU execution suites use independent emulators and their documented console
or OS-call harnesses. Required-mode environment switches convert missing
toolchains/emulators into failures; optional local skips do not count as
qualification. The test-only emulator builders preserve their upstream
licenses and have no role in generated applications.

The source corpus remains in the separate private `CrispStrobe/bbcbasic`
repository. Its target harness binds unmodified original Git blobs and source
hashes, then records C emission, actual artifact builds and execution as
separate stages. The full corpus census and explicit unsupported-program
diagnostics remain separate from the two-original all-target smoke set.
Private source text and derived artifacts are not copied into this repository.
