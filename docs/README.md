# CrispWright documentation

| I want to… | Read |
| --- | --- |
| Start in the editor | [Application workflows](WORKFLOWS.md) |
| Find a program, circuit, or robot example | [Example galleries](EXAMPLE-SURFACES.md) |
| Work through a guided exercise or the Academy Python trial | [Lesson workflows](LESSON-WORKFLOWS.md) |
| Save, share, or restore a project | [Project files and autosave](PROJECT-FILES.md) |
| Edit costumes, backdrops, pixel animations, or sounds | [Artwork and sound workflows](ARTWORK-WORKFLOWS.md) |
| Use the terminal | [CLI commands and compiler workflows](CLI.md) |
| Use the optional Clang pack offline | [First C program](COMPILER-WORKFLOWS.md#compile-c-in-the-browser-with-clang), [C++20 profiles](COMPILER-WORKFLOWS.md#run-c20-on-the-wasi-console), [source debugging](CODE-IDE.md#c-with-crispllvm) |
| Run a C program on the Eater W65C02 | [Install LLVM-MOS and send a result over serial](COMPILER-WORKFLOWS.md#run-c-on-the-eater-w65c02) |
| Check C or C++20 without running it | [Syntax checks, completion and signature help](CODE-IDE.md#c-with-crispllvm) use the installed v0.4.0 pack. |
| Inspect a C or C++ symbol on a development build | [Hover, F12 and navigation history](CODE-IDE.md#clang-symbol-navigation-on-development-builds) require adapter 0.8.0 or later. |
| Check a compiler target or add a new one | [LLVM qualification roadmap](LLVM-WASM-ROADMAP.md) |
| Plan native graphical apps from Blocks, pseudocode or BASIC | [Native app compilation tasks](NATIVE-APP-COMPILATION-ROADMAP.md) |
| Build and run with ACK, Cowgol, or CrispBASIC | [Compiler walkthroughs](COMPILER-WORKFLOWS.md) |
| Build, test, or contribute | [Development](DEVELOPMENT.md), [vendor and overlay rules](VENDORING-REGIME.md) |
| Reproduce a failing test or check a CI shard | [Testing workflows](TESTING-WORKFLOWS.md) |
| Update a package or verify an installed pin | [Dependency updates](DEPENDENCY-UPDATES.md) |
| Plan a breadboard computer, expansion card or instrument | [Computer roadmap](BREADBOARD-ROADMAP.md), [laboratory tasks](BREADBOARD-LABS.md) |
| Add a circuit example or update its expected readings | [Circuit example authoring](CIRCUIT-EXAMPLE-AUTHORING.md) |
| Pause execution, inspect a target, or replay a trace | [Debugger workflows](DEBUGGER-WORKFLOWS.md) |
| Capture logs and document a failure | [Diagnostic workflows](DIAGNOSTIC-WORKFLOWS.md) |
| Find out what a machine models | [Emulator target matrix](TARGET-EMULATOR-PERFORMANCE.md) |
| Switch machines, choose a profile, or work with source | [Code editor workflows](CODE-WORKFLOWS.md), [language and device matrix](generated/LANGUAGE-DEVICE-MATRIX.md) |
| Find a display or connect a widget to a program | [Controller workflows](CONTROLLER-WORKFLOWS.md) |
| Run a compiled file, boot a disk, or inspect a machine configuration | [Machine workflows](MACHINES.md), [formats and backends](X86-LOADING-SCOPE.md) |
| Program or connect a physical device | [Hardware workflows](HARDWARE-WORKFLOWS.md) |
| Connect a hub or capture a Bluetooth self-test | [Hardware connections](HARDWARE-CONNECTIONS.md) |
| Check wiring, import a schematic, or reproduce a measurement | [Circuit workflows](CIRCUIT-WORKFLOWS.md) |
| Run and measure a robot | [Robot Lab workflows](ROBOT-LAB-WORKFLOWS.md) |
| Edit a CAD design, run a physics preview, or couple a circuit to CAD | [CAD workflows](CAD-WORKFLOWS.md), [circuit/CAD coupling](CIRCUIT-CAD-CO-SIMULATION.md) |
| Open, run, or export a MakeCode project | [MakeCode workflows](MAKECODE-WORKFLOWS.md) |
| Exchange a LEGO MINDSTORMS project | [MINDSTORMS archives](mindstorms-lms.md) |
| Check package boundaries or component licenses | [Distribution and licensing](DISTRIBUTION.md), [third-party notices](../THIRD-PARTY-NOTICES.md) |
| See the open roadmap of defects and compiler routes | [Roadmap 2026-12-12](ROADMAP-2026-12-12-TESTING-FEEDBACK.md) |

## Related projects

The [CrispWright README](../README.md#build-and-contribute) links the shared
board, circuit, conversion, and compiler repositories. Use their manuals
when working directly with those projects. Use the CrispWright guides for
the routes exposed in the editor and CLI.

## Engineering references

- [Code-to-circuit bridge design](CODE-TAB-LANGUAGE-DEVICE-BRIDGE.md)
- [Open development lanes](../LANES.md)
- [Project roadmap](../PLAN.md)
- [MicroPython firmware build provenance](../BUILD.md)
- [Repository migration notes](REPOSITORY-RENAME.md)
