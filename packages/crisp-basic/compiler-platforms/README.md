# Direct C99 cross compilation

These are original CrispBASIC startup files, linker layouts and C platform
services. Programs are emitted by CrispBASIC's own C99 frontend and linked by
the selected C toolchain. No other language compiler or runtime is involved.

The `riscv32` and `rp2040-sram` targets preserve the compiler's `binary64`
numeric profile. They require a target C library with allocation, strings,
formatting and double-precision math. A missing target libc is a build error.

## Target contracts

| Target | Toolchain and runtime | Artifact and memory contract |
| --- | --- | --- |
| `rp2040-sram` | ARM GCC, soft-float Cortex-M0+, newlib or picolibc | ELF, raw BIN and image JSON. Load into SRAM at `0x20000000`; 264 KiB total SRAM, 16 KiB reserved stack and a separate completion mailbox. The vector table identifies MSP and the Thumb entry. |
| `riscv32` | RISC-V GCC, RV32IMAC/ILP32, newlib or picolibc | ELF, raw BIN and image JSON. Console-machine entry `0x1000`, 4 MiB machine RAM and 32 KiB reserved stack. The ABI uses ECALL 64 for output and ECALL 93 for exit. |
| `lx386` | `i686-linux-gnu-gcc`, static Linux libc/libm | ELF32, machine 80386. Compiler flags select 32-bit i386 code. Target libc must also support the intended CPU. |
| `lxthumb2` | `arm-linux-gnueabihf-gcc`, static Linux libc/libm | ELF32, ARMv7-A Thumb-2 with VFPv3-D16 and hard-float EABI. |
| `lxppc` | `powerpc-linux-gnu-gcc`, static Linux libc/libm | Big-endian ELF32 PowerPC. |
| `lx68k` | `m68k-linux-gnu-gcc`, static Linux libc/libm | Big-endian ELF32 m68k, 68020/68881 Linux ABI. Original-68000 Atari and CP/M platforms require their separate runtime ports. |

All six routes produce image metadata and validate the real ELF architecture,
endianness, entry and load segments. The two SRAM layouts additionally reject
stack overlap. A raw BIN contains the validated file-backed load segments;
startup clears uninitialized storage itself.

### RP2040 SRAM

This is a loader/debugger image, not a flash boot image or UF2. It installs its
own vector table and stack, enables the 12 MHz crystal, uses that clock for
the CPU and UART, and configures UART0 on GPIO0/1 at 9600 baud, 8N1. Digital GPIO
uses GPIO2..22 and GPIO25..28. Milliseconds derive from the hardware timer;
`PROCdelay` blocks for the requested duration.

The loader must install every ELF load segment before jumping to the Thumb
entry. Startup zeroes BSS even when SRAM is dirty. A halted program writes its
exit status and the `0x43524953` (`CRIS`) completion marker at the addresses in
the image JSON. A CPU fault uses a nonzero status. Neither a WFI instruction
alone nor the presence of printed output establishes success.

Register definitions follow the [RP2040 datasheet](https://datasheets.raspberrypi.com/rp2040/rp2040-datasheet.pdf).
The source files document the specific peripherals used. This port does not
include USB, a flash filesystem, multicore startup or a PLL setup.

### RV32 console

This is the RV32 console-machine ABI, not a Linux executable. The machine
offers output and exit calls; there is no input, GPIO or wall-clock syscall in
this profile. Input returns EOF, GPIO operations report an error, and delay
advances an explicitly logical millisecond counter. The image JSON records
these limits. It must not be described as a real-time hardware delay.

Startup initializes SP, GP, the TLS pointer and BSS. The libc allocator is
bounded by linker symbols below the stack reservation. The newlib syscall
adapter and picolibc console bindings are in `libc-console.c`.

## C libraries and overrides

Ordinary installed toolchains should locate their target libraries directly.
The RV32 builder discovers `picolibc.specs` through the selected compiler when
available. For a separate or locally extracted installation:

```sh
export RISCV_LIBC_SPECS=/absolute/path/picolibc.specs
export PICOLIBC_PREFIX=/absolute/path/picolibc-prefix
```

`PICOLIBC_PREFIX` names the prefix containing
`lib/picolibc/riscv64-unknown-elf`. `ARM_LIBC_SPECS` is the corresponding optional
ARM specs override. `ARM_CC`, `RISCV_CC` and `CROSS_CC` select compiler
executables. A compiler override still has to emit the requested target's
validated architecture and ABI.

## Qualification

The test file exercises actual Cortex-M0+ and RV32 instructions, including
dirty-memory startup, allocation, arrays, strings, loops, binary64 math,
console output, GPIO/delay where supported, and failing bounds checks. It
also verifies that failed compiler runs preserve existing artifacts and that
companions cannot overwrite the input source.

Install `rp2040js@1.3.3` and the C cross toolchains; for RV32 execution, check
out `CrispStrobe/bw-board` at the exact commit recorded in `pins.json`:

```sh
CRISPBASIC_REQUIRE_FREESTANDING=1 \
CRISPBASIC_REQUIRE_RISCV=1 \
BW_BOARD_ROOT=/path/to/pinned/bw-board \
node --test tests/compiler-freestanding.test.mjs
```

`CRISPBASIC_RP2040JS_ROOT` may name a separately installed `rp2040js` package
directory. The `REQUIRE` switches turn missing dependencies into failures,
instead of optional local skips. CPU emulation is distinct from physical-board
testing. Build reports say `build-only`; only a separate successful execution
test establishes an execution result.
