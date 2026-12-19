# CrispWright

CrispWright is a browser and native-app workbench for building circuits,
programming computers, and controlling robots. A project can combine Scratch
blocks, text source, a breadboard, and a machine or robot that runs the program.

[Open CrispWright on the web](https://brickwright.vercel.app) ·
[Documentation](docs/README.md) · [Terminal commands](docs/CLI.md)

## Quick start

1. **Build a circuit.** Open **Circuit**, choose an example, and press the
   green flag. Change an input and use the meter or scope to see the response.
2. **Run a program.** Open **Code**, choose a machine and run profile, then
   load a matching example. Select **Run** and watch its output in
   **Controller**. Use **Debugger** to inspect a supported emulated CPU.
3. **Explore a robot.** Open **Robots**, load a Robot Lab example, and run it
   before editing its program, connections, or parts.

Save the project as an `.sb3` to take the workspace with you. The
[application walkthroughs](docs/WORKFLOWS.md) explain what each surface
stores, what its Run control starts, and where to look for output.

## Choose a workflow

| Goal | Start here |
| --- | --- |
| Save, reopen, or recover a project | [Project files and autosave](docs/PROJECT-FILES.md) |
| Find a program, circuit, or robot example | [Example galleries](docs/EXAMPLE-SURFACES.md) |
| Wire a board and measure it | [Circuit and instruments](docs/CIRCUIT-WORKFLOWS.md) |
| Create costumes, animate pixel art, or edit sounds | [Artwork and sound workflows](docs/ARTWORK-WORKFLOWS.md) |
| Write code or convert it to blocks | [Code, source, and profiles](docs/CODE-WORKFLOWS.md) |
| Compile C or C++20 offline | [Install Clang](docs/COMPILER-WORKFLOWS.md#compile-c-in-the-browser-with-clang) · [Run C++20](docs/COMPILER-WORKFLOWS.md#run-c20-on-the-wasi-console) |
| Compile and run with ACK, Cowgol, CrispBASIC, or compiled Logo | [Compiler workflows](docs/COMPILER-WORKFLOWS.md) |
| Use a board face or build an interactive widget panel | [Controller workflows](docs/CONTROLLER-WORKFLOWS.md) |
| Boot a computer, load a ROM, or open a compiled program | [Working with emulated machines](docs/MACHINES.md) |
| Pause a program, inspect the CPU, or replay a recording | [Debugger workflows](docs/DEBUGGER-WORKFLOWS.md) |
| Set breakpoints and step through your own C, BASIC, Pascal or MicroPython | [Source-level debugging](docs/DEBUGGER-WORKFLOWS.md#debug-your-own-source-in-code) |
| Build, run, and measure a robot | [Robot Lab](docs/ROBOT-LAB-WORKFLOWS.md) |
| Edit CAD geometry, preview a mechanism, or drive it from a circuit | [CAD workflows](docs/CAD-WORKFLOWS.md) |
| Connect a real board or LEGO controller | [Hardware workflows](docs/HARDWARE-WORKFLOWS.md) |
| Run a classroom exercise or try Academy Python | [Lesson workflows](docs/LESSON-WORKFLOWS.md) |

## Try Clang in the browser

Open **Code → C** with no board selected. Choose **Clang · WebAssembly**,
enter `int main(void) { return 6 * 7; }` and press **Run**. Install the optional
[Clang v0.4.0 pack](https://github.com/CrispStrobe/CrispLLVM/releases/tag/v0.4.0)
when prompted, then run again to see `main() returned 42`.
The browser verifies the download and keeps it for offline use. Manage it
in **Settings → Toolchains → C compilers**.

For [Clang language tools](docs/CODE-IDE.md#c-with-crispllvm), press
**Ctrl+Space** for completion or **Ctrl+Shift+Space** inside a call for
signature help. [Hover and go-to-definition](docs/CODE-IDE.md#clang-symbol-navigation-on-development-builds)
require a newer adapter than the one in v0.4.0. Developers can
[check navigation with the v0.5.0 candidate](docs/LLVM-WASM-ROADMAP.md#check-navigation-before-changing-the-application-pin)
without changing the installed version in the app.

Use the WASI console for `printf` or switch to the C++20 libc++ profile
for `<vector>`, `<string>` and `<algorithm>`. The same pack can compile C for
the Arduino Uno and run a source debugger for [RV32](docs/COMPILER-WORKFLOWS.md#debug-c-on-the-rv32-console)
and [STM32F103](docs/CODE-IDE.md#c-with-crispllvm). On the Uno, Arduino
sketches remain the default. Select Clang explicitly for the C console.

For the **Eater W65C02**, install [LLVM-MOS](docs/COMPILER-WORKFLOWS.md#run-c-on-the-eater-w65c02)
separately. The [0.1.0 pack](https://github.com/CrispStrobe/CrispLLVM/releases/tag/mos-v0.1.0)
builds a 32 KiB ROM for the simulator. You can
remove either package without affecting the other.

## Use the terminal

The `brickwright` command opens the same family of tools from a shell.
Use `npm run cli --` from the checkout, or link the command with `npm link`
after [setting up the checkout](docs/DEVELOPMENT.md). For example, compile a C
program to DOS and run the resulting file:

```sh
brickwright ack build hello.c --target msdos86 --out hello.com
brickwright machine run-program hello.com --target msdos86
```

See the [CLI guide](docs/CLI.md) for multi-file builds, guest files and
arguments, CrispBASIC and Cowgol, circuit tests, and hardware commands.

## Build and contribute

Use Node.js 22 for the development setup. The
[development guide](docs/DEVELOPMENT.md) covers the source-only tests, web
build, Tauri build, and the relationship between `overlay/` and the prepared
GUI. The [documentation index](docs/README.md) points to platform support and
qualification records.

| Companion project | What CrispWright uses it for |
| --- | --- |
| [cw-board](https://github.com/CrispStrobe/cw-board) | Emulated machines, boards, and debug adapters |
| [cw-circuit-ui](https://github.com/CrispStrobe/cw-circuit-ui) | Circuit models, instrument tools, and editor components |
| [sb3-creator](https://github.com/CrispStrobe/sb3-creator) | Conversion between blocks and text representations |
| [ACK](https://github.com/CrispStrobe/ack) | Native and EM artifacts from several languages |
| [Cowgol](https://github.com/CrispStrobe/cowgol) | A small-system language with native, C, and EM workflows |
| [CrispLLVM](https://github.com/CrispStrobe/CrispLLVM) | Optional browser-hosted Clang and LLD, runtimes and language services |
| [CrispBASIC](https://github.com/CrispStrobe/crispbasic) | BBC BASIC interpretation and independent compilation |

## Licensing

CrispWright's application code uses the [BSD-3-Clause license](LICENSE).
See [third-party notices](THIRD-PARTY-NOTICES.md) and
[distribution and attribution](docs/DISTRIBUTION.md) for component licenses,
optional downloads, and trademarks.

## Trademarks

CrispWright is an independent project. **Not affiliated with or endorsed
by Scratch, MIT, the LEGO Group, STC, Arduino, or Raspberry Pi, nor by the makers of the
circuit file formats the Circuit tab imports and exports (KiCad, EasyEDA, EAGLE,
LTspice). All trademarks belong to their owners.** It is likewise not authorized
or sponsored by any company whose products, hardware, file formats or trademarks
it names for compatibility.

In particular, **LEGO®, MINDSTORMS, SPIKE, WeDo, BOOST, Powered Up and Technic
are trademarks of the LEGO Group, which does not sponsor, authorize or endorse
this project.** CrispWright uses these names only to identify the LEGO
products it supports. The virtual SPIKE hub is an independent reimplementation
and bundles no LEGO firmware (the LEGO MINDSTORMS MicroPython firmware that
real-hardware USB use requires is supplied by the user). Scratch is a trademark of the Scratch Foundation / MIT;
micro:bit is a trademark of the Micro:bit Educational Foundation; MakeCode is a
Microsoft project; and Arduino, Raspberry Pi, STC, Adafruit, Arduboy, and the
circuit file formats the Circuit tab reads and writes (KiCad, EasyEDA, EAGLE,
LTspice) are trademarks of their respective owners.

All such names are used only to identify compatible hardware, software and file
formats. Their use does not imply any affiliation or endorsement, and all
trademarks remain the property of their respective owners.

The earlier TurboWarp-based edition remains available as
[Brickwright Legacy](https://github.com/CrispStrobe/brickwright-legacy).
[Repository migration notes](docs/REPOSITORY-RENAME.md) explain the rename and
compatibility links.
