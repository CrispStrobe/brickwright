# Independent compact C targets

CrispBASIC emits its own C89 program and bounded runtime for these machines.
The C compiler supplies machine code and ordinary integer compiler helpers.
There is no BASIC interpreter embedded in the output and no Cowgol compiler,
intermediate language, runtime, startup, or target driver in the build path.

The [compact frontend](../../src/compiler/compact.mjs),
[platform catalog](../../src/compiler/compact-platforms.mjs), and
[direct build driver](../../src/compiler-compact-targets.mjs) define the
implementation. The three legacy 16/32-bit OS formats additionally use the
[legacy driver](../../src/compiler-legacy-targets.mjs).

## Language and numeric contract

These targets select `portable-integer` automatically. Variables and array
elements are checked signed 32-bit integers. Arithmetic overflow, division by
zero, invalid shift counts and invalid subscripts stop with a diagnostic.
Arrays use static storage, inclusive bounds and repeated-DIM value retention.
The runtime has no heap allocation, floating point or 64-bit arithmetic.
Numeric PRINT retains the documented nine-significant-digit presentation;
integer storage remains exact even when decimal output uses scientific notation.

This profile accepts numeric assignments, supported structured control flow,
static numeric arrays, bit operations, integer builtins and literal text
output. Unsupported real-number expressions, dynamic dimensions, string
variables, INPUT, OS calls and other features receive explicit compiler
diagnostics. The common frontend ceiling is 32 KiB of static variable/array
storage; the target linker imposes its smaller actual memory limits.

## Machine and artifact contracts

| Targets | Direct compiler | Artifact and console |
| --- | --- | --- |
| `cpm8080` | ACK ANSI C, CP/M platform | COM image loaded at `0x0100`; raw BDOS character I/O. |
| `cpmz80` | SDCC Z80 | COM at `0x0100`; own startup and raw BDOS. Code stays below `0x8000`; static data occupies `0x8000..0xbfff`. Requires a CP/M TPA that includes that region. |
| `msdos` | ACK ANSI C, 8086 | Actual MZ executable; own checked MZ conversion preserves the PSP. Raw DOS handle I/O prevents duplicate CRLF conversion. |
| `unixv7` | ACK ANSI C, PDP-11 | Unix V7 a.out and raw read/write/exit calls. |
| `bbct`, `bbctiny` | cc65, 65C02 | BBC MOS binary loaded and entered at `0x0e00`; OSWRCH output, OSRDCH input adapter; 2 KiB software stack. |
| `bbct6502` | cc65, NMOS 6502 | Same MOS loading contract, restricted to 6502 instructions. |
| `eater6502` | cc65, 65C02 | Exactly 32 KiB ROM at `0x8000..0xffff`, reset vectors included; 1 KiB software stack. Fixed 1 MHz board with W65C51 ACIA at `0x5000`, 19200 baud, 8N1. |
| `stc89c52rc` | SDCC 8051 | Intel HEX for 8 KiB flash, 256-byte internal RAM and 248-byte XRAM region starting at 8. UART uses an 11.0592 MHz crystal, 12T clock and 9600 baud, 8N1. |
| `fuzix6303` | FCC 6303 | FUZIX `80a8` executable, CPU/features 2/3, fixed load `0x0100`; own startup and direct read/write/exit SWI bindings. |
| `ataritos` | GCC, original 68000 | Genuine relocatable TOS executable and GEMDOS traps; retained ELF is a debugging companion. |
| `amigacpm` | GCC, original 68000 | Genuine absolute CP/M-68K executable loaded at `0x0500` and raw BDOS; retained ELF is a debugging companion. |
| `bk10dx` | ACK, PDP-11 | BK load image with its real load/length header and independent DX-DOS startup/monitor bindings; retained ACK object is a debugging companion. |

Runtime output already contains CRLF, so every console adapter writes raw
bytes. The compact host adapter selects binary stdin, stdout and stderr on
Windows, preserving Ctrl-Z input and avoiding a second CRLF translation.
Failure to select binary streams stops before executing the BASIC program.
Bare-metal END idles after finishing output. Eater's transmitter uses a
conservative delay because the W65C51 transmit-empty indication is unreliable;
the fixed clock and serial settings are part of this port's contract.

Every direct driver checks its actual output format, rejects empty/incorrect
artifacts and only publishes after successful compilation. CPU-specific
resource checks cover the configured flash, RAM, load addresses or sections.
An ELF file alone is not accepted as a TOS, CP/M, DOS, FUZIX or BK executable.

## Toolchains and repeatable execution

Set `ACK`, `SDCC`, `CL65`, `M68K_CC` or `FUZIX_CC` to select explicit compiler
executables. An override still must produce the required machine/OS format.
The FCC route needs no target libc. Its pinned installer also supplies the
generic 6800 long-add helper omitted from the upstream 6303 support archive:

```sh
scripts/install-fcc6303.sh /absolute/toolchains/fcc
export FUZIX_CC=/absolute/toolchains/fcc/bin/fcc
FCC_SOURCE_DIR=/absolute/toolchains/fcc/src/fcc \
  scripts/build-compact-emulators.sh /absolute/test-emulators

CRISPBASIC_REQUIRE_COMPACT_CROSS=1 \
CRISPBASIC_COMPACT_EMULATORS=/absolute/test-emulators \
CRISPBASIC_COMPACT_REPORT=validation/compact-cross/qualification.json \
  node --test tests/compiler-compact-cross.test.mjs
```

The required cross suite performs real builds and CPU execution for eight
targets: both 8080/Z80 CP/M routes, the four 6502 routes, FUZIX6303 and STC8051.
It checks exact byte output for static/repeated DIM, signed arithmetic,
large multiplication, DIV/MOD, 32-bit shifts and descending FOR. CP/M, MOS
and FUZIX use minimal console-ABI harnesses with independent CPU engines;
the STC test runs the UART/timer under uCsim C52. Missing dependencies fail
required mode. Default local test runs may explicitly skip this external
toolchain suite.

The [legacy tests](../../tests/compiler-legacy-targets.test.mjs) cover DOS,
PDP-11 and 68000 execution and executable container behavior separately.
CPU/ABI qualification does not claim full OS boot, graphics, storage or
physical-board execution. The builder itself reports `build-only`; execution
receipts are produced only by the test that actually ran the artifact.


### ZX Spectrum

`zx-spectrum-rom.c` uses the stock SDCC Z80 startup with code at `0x0200`,
static RAM at `0x8000`, and the stack at the top of RAM. The build checks
the 16 KiB ROM boundary and reserves the top 4 KiB of RAM for stack. ASCII
`PRINT` writes to the ULA bitmap with wrapping and scrolling. Keyboard
input and Sinclair BASIC ROM calls are outside this compact target.
