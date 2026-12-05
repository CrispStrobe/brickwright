# CrispBASIC

CrispBASIC runs BBC BASIC programs and compiles a documented BASIC subset into
standalone programs. It includes a command-line runner, embeddable runtimes,
an SDL application bundler and a compiler for desktop systems, guest machines
and microcontrollers.

## Try it

For the native interpreter CLI, use Node.js 22 or later, Git, and GCC/binutils
on Linux x86-64, ARM64 or ARMv7 hard-float, or the Xcode command-line tools
(Apple clang) on macOS ARM64. Linux x86-64 also needs NASM. From a checkout,
build the interpreter and run the example.

```sh
npm run build:native
node bin/crispbasic.mjs examples/hello.bas
```

The build verifies pinned BBCSDL sources and places the interpreter in
`.build/`. Run a program of your own by passing its `.bas` file to
`bin/crispbasic.mjs`, or start with the [examples](examples).
For a restricted WebAssembly interpreter, install the pinned SDK and follow
the [Wasm host setup](wasm/README.md).

## Choose how to run or distribute a program

| I want to | Command or guide |
| --- | --- |
| Run a BASIC source file or inspect CLI options | [Command-line reference](CLI.md) |
| Edit and run interactively in SDLIDE | [SDLIDE setup](docs/workflows.md#build-and-run-sdlide) |
| Package a program with its interpreter and SDL runtime | [Native and web bundling](docs/workflows.md#bundle-a-standalone-application) |
| Generate C, a native executable, or microcontroller firmware | [Compilation workflows](docs/workflows.md#compile-to-c-and-native-code) and [target contracts](COMPILATION-TARGETS.md) |
| Set breakpoints and inspect compiled program state | [Debugging workflow](docs/workflows.md#debug-a-compiled-program) |
| Embed BASIC in an application or use it in Brickwright | [Session APIs](docs/workflows.md#cli-and-embedding) and [Brickwright integration](BRICKWRIGHT.md) |

Use the [platform matrix](PLATFORM-SUPPORT.md) to check which interpreter,
bundle or compiler routes are available on your host. Use the
[compiler language reference](COMPILER.md) to check language support before
compiling. The [documentation index](docs/README.md) covers SDK requirements,
architecture and validation.

## Provenance and license

CrispBASIC's interpreter is built from Richard Russell's
[BBCSDL](https://github.com/rtrussell/BBCSDL/tree/6c302988ee2a08c5f9a65fa3eb8e76bcacc6079f).
PicoBB has a separate upstream source lock. Original CrispBASIC code uses
[BSD-3-Clause](LICENSE). BBCSDL and PicoBB retain their upstream zlib notices.
See the [third-party notices](THIRD-PARTY-NOTICES.md) before redistribution.
