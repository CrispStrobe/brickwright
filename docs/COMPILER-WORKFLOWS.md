# Build and run with ACK, Cowgol, or CrispBASIC

Start with the program's language and the environment where you want it to
run. For a first console program in **Code**, select **Scratch Stage**, choose
the language, then select an EM run profile for that compiler. Use
**Examples** to load a matching program and **Run** to see its output in
**Controller**. The [Code editor guide](CODE-WORKFLOWS.md) covers machine and
profile switches.

| Source | Compiler route | Example to try |
| --- | --- | --- |
| C or another supported ACK frontend | ACK with an EM22, EM24, or EM44 profile supported for the language | **Print 42 in EM44** in C |
| `.cow` or `.cowgol` | **Cowgol · EM22 (Controller)** or the corresponding EM44 profile | **Say hello** |
| Portable-integer BBC BASIC | **CrispBASIC · EM22 (Controller)** or the corresponding EM44 profile | **Add two values from a static array** |
| Freestanding C, compiled in your browser | **Clang · WebAssembly** (optional Clang pack) | A `main()` that returns 42 |
| C++20 in the browser | **Clang · C++20 (WASI, lite)** | [Print a template result](#run-c20-on-the-wasi-console) |

BASIC has separate ACK BASIC and CrispBASIC routes. In Code, confirm the
compiler in the profile. On the command line, use `ack build` for ACK BASIC
and `crispbasic build` for portable-integer BBC BASIC.

## Compile a program from the terminal

Install the `brickwright` command with the [CLI setup](CLI.md), or use
`npm run cli --` from the checkout in place of `brickwright`.

Save this as `hello.c`.

```c
#include <stdio.h>
int main(void) {
    puts("42");
    return 0;
}
```

```sh
brickwright ack build hello.c --target em44 --out hello.em
brickwright ack em-run hello.em
```

The program prints `42`. Use `--target em24` to build the same C program
for EM24.

For CrispBASIC, save this as `lesson.bas`.

```basic
10 DIM A%(2)
20 A%(0)=17:A%(1)=25
30 PRINT ;A%(0)+A%(1)
40 END
```

```sh
brickwright crispbasic build lesson.bas --target em22 --out lesson.em
brickwright ack em-run lesson.em
```

This prints `42` as well. The compact profile supports signed 32-bit integer
arithmetic, static arrays, control flow, and console output.

## Compile and link a Cowgol EM module

Save this as `greeting.cow`.

```text
include "cowgol.coh";
include "brickwright.coh";

bw_print_text("Hello from Cowgol");
```

```sh
brickwright cowgol build greeting.cow --target em22 --out greeting.e
brickwright ack em-build greeting.e --model em22 --out greeting.em
brickwright ack em-run greeting.em
```

The first command produces readable EM source. The second links it with the
matching ACK runtime. The last prints `Hello from Cowgol`. To use EM44, select
`--target em44` in the first command and `--model em44` in the second.
The [native Cowgol checkout workflow](ACK-EXECUTION-QUALIFICATION.md#compile-cowgol-source-from-the-cli)
covers using Cowgol's host stages and linking directly for a guest machine.

## Compile Logo through CrispLogo and ACK

[CrispLogo](https://github.com/CrispStrobe/CrispLogo)'s compiler, `logoc`,
has a compact C89 target: a console subset of Logo with procedures, words
and checked integers from −32767 to 32767. Brickwright's ACK package
compiles that C for the EM interpreters and the retro guests. Code has no
Logo profile for this route yet; use the terminal.

Build `logoc` in a CrispLogo checkout (on macOS, first run
`export SDKROOT="$(xcrun --sdk macosx --show-sdk-path)"`):

```sh
cmake --preset=host -DCMAKE_C_COMPILER=clang
cmake --build --preset=host --target logoc
```

Then compile a Logo program to C89 and build and run it with Brickwright.
CrispLogo's `tests/fixtures/compiler/compact-console.lgo` is a good first
program:

```sh
build-host/logoc --target c89 tests/fixtures/compiler/compact-console.lgo -o lesson.c
brickwright ack build lesson.c --target em44 --out lesson.out
brickwright ack em-run lesson.out
```

It prints `5`, `40`, `007`, `9` and `done`, one per line. The same
`lesson.c` prints the same lines on EM22 (`--target em22`), and as DOS and
CP/M programs:

```sh
brickwright ack build lesson.c --target msdos86 --out LESSON.COM
brickwright machine run-program LESSON.COM --target msdos86
brickwright ack build lesson.c --target cpm --out LESSONC.COM
brickwright machine run-program LESSONC.COM --target cpm
```

Logo outside the compact subset is
refused by `logoc` with the source line. CrispLogo's
[compact C89 guide](https://github.com/CrispStrobe/CrispLogo/blob/main/docs/COMPACT-C89.md)
lists the supported words, the CP/M stack option and its own qualification
on Linux/i386 and real ACK SDKs.

## Compile C in the browser with Clang

The **Clang · WebAssembly** profile compiles C with Clang and LLD running in
your browser, from the optional CrispLLVM pack. Choosing the profile downloads
nothing. The first **Run** offers **Install Clang pack** under the ↓ download
button. The pack is checked against the version this app pins, stored in the
browser and then works offline. **Settings → Toolchains → C compilers** shows
and removes it.

This app pins [CrispLLVM v0.4.0](https://github.com/CrispStrobe/CrispLLVM/releases/tag/v0.4.0).
Install the new pack to replace an older installation. For a project saved
with an earlier pack, choose **Use CrispLLVM 0.4.0** in the Code actions
menu to confirm the change. The source and selected profile stay the same.

```c
#include <stdint.h>

static int32_t scale(int32_t x) { return x * 7; }

int main(void) { return scale(6); }
```

**Run** prints `main() returned 42`. The profile is freestanding C: no
standard library and no `printf`. Clang's errors appear in **Problems** on
their line. **Stop** ends a `main()` that does not return. A saved project
reopens on this profile and records the pack version it was built with.

## Run C on the Eater W65C02

1. Open **Code → C** and choose the Ben Eater 6502 machine. Select
   **LLVM-MOS · Eater W65C02**.
2. Choose **Install LLVM-MOS** from the download menu, or open
   **Settings → Toolchains → C compilers**. This downloads the separate
   [Eater package](https://github.com/CrispStrobe/CrispLLVM/releases/tag/mos-v0.1.0).
   Allow about 68 MiB for its files in browser storage.
3. Enter this program, press **Run** and open the Controller terminal.
   Expect `42`. Change the 7 to 8 and run again to see `48`.

```c
extern void __chrout(char);

int main(void) {
    int n = 6 * 7;
    __chrout('0' + n / 10);
    __chrout('0' + n % 10);
    __chrout(10);
    return n;
}
```

The installed Worker uses freestanding C with 16-bit integers and pointers.
It links a 32 KiB ROM for the W65C02 at `$8000`. The Eater simulator reads
the reset vector and sends characters through the W65C51 at `$5000`.
The compiler always uses the Eater map, including when a different circuit
is open in the Designer. Press **Stop** during compilation to discard a
pending ROM. The debugger can step machine instructions after boot.

The Code editor submits one
file at `-Os`. The [supplier API](https://github.com/CrispStrobe/CrispLLVM/blob/mos-v0.1.0/packs/mos/README.md#project-contract-and-limits)
also accepts C projects with headers and up to 16 translation units.

This profile targets the W65C02 only. The NMOS 6502, BBC Micro, Electron
and other machines have different hardware or instruction sets. Removing
LLVM-MOS in Toolchains leaves the general Clang pack installed. You can
remove either package offline even when the cached adapter is damaged.

## Run C++20 on the WASI console

In **Code**, choose **C** with no board selected. The profile picker offers
C++20 modes for the same source. They use the optional Clang pack, run
in a separate Worker, stream console output and support **Stop**. Opening
a `.cc` or `.cpp` file also selects the C++ console. Saving source produces
`program.cpp`. After a successful run, a saved project remembers the selected
profile and the pack’s manifest digest.

**Clang · C++20 (WASI, lite)** supports templates, lambdas, constructors and
`constexpr` without the C++ standard library. Use C headers for console I/O.

```cpp
#include <stdio.h>

template<int N> consteval int answer() { return N * 7; }

int main() {
    constexpr int x = answer<6>();
    printf("lite=%d\n", x);
    return x;
}
```

This prints `lite=42` and returns 42. Packs with libc++ also offer **Clang · C++20 (WASI, libc++)**
for standard library headers and static linking with libc++ and libc++abi.
The following program prints `clang` and then `wasm` on separate lines.

```cpp
#include <algorithm>
#include <stdio.h>
#include <string>
#include <vector>

int main() {
    std::vector<std::string> words{"wasm", "clang"};
    std::sort(words.begin(), words.end());
    for (const auto& word : words) puts(word.c_str());
    return 48;
}
```

Both profiles omit exceptions, RTTI, threads and thread-safe initialization of
local statics. The console has no filesystem or interactive input. Use **Check
syntax** to inspect a source file without running it. **Ctrl+Space** requests
Clang completions. With adapter 0.6.0 or later, **Ctrl+Shift+Space** inside a call shows overloads and
highlights the current parameter when Clang supplies its range. Errors in
`editor.cpp` link to the edited source in **Problems**.

## Debug C on the RV32 console

In **Code**, choose C, the RISC-V device and the Clang route. Install the
optional compiler pack under **Settings → Toolchains**. Packs declaring
RV32 DWARF 4 support build the editor's C source at `-O0` with frame
pointers. Older packs keep the ordinary optimized run.

Try the [loop example](../test/fixtures/llvm/rv32-debug.c). Set a gutter
breakpoint on line 9, then run. **Inspect** shows `total` before each call
to `square`. Continue through the four stops to see −11, −10, −6 and 3.
Step into the last call to inspect `n = 4`. Step out to return to the
expression on line 9, then continue to print 19.

Only statements in `/src/editor.c` can stop. Inspect reads signed 32-bit
stack locals and arguments in the current frame at statement boundaries.
It omits unsupported types, out-of-scope variables and declarations on or
after the paused line. Missing or unsupported debug metadata leaves the
console runnable with instruction-level controls.

## Open the right output in Brickwright

| Artifact | Where to open it |
| --- | --- |
| Readable EM22 or EM44 module (`.e`) | Open it as source in **Code**, then choose the matching EM profile to link and run it |
| Linked EM22, EM24, or EM44 image | **Run linked EM image…** in the Code file menu, or `brickwright ack em-run IMAGE` |
| DOS or CP/M `.COM` | **Run DOS .COM…** or **Run CP/M .COM…** in the Code file menu, using the system chosen at build time |
| PC/XT 360 KiB boot floppy (`.img`) | **Boot PC/XT .IMG…** in the Code file menu |

EM22 uses 16-bit words and pointers. EM24 uses 16-bit words and 32-bit
pointers. EM44 uses 32-bit words and pointers. Use the same model for
each module and the linker. The runner reads the model from the linked image
header. See the [package and route reference](ACK-EXECUTION-QUALIFICATION.md)
for supported languages, compiler packages, and other export targets.
