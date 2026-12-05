# Export a Pascual application as desktop C or browser Wasm

The native exporter translates a Pascal source file, rebuilds the generated C with
Clang, and writes a relocatable ZIP. Extract the ZIP on a Linux desktop with
Clang, make and libc development headers. Run `make CC=clang`, then `./app`.
The extracted project builds offline and needs neither Pascal nor Git. The
Brickwright entry point for this route is the command below.

## Export an edited program

From the Brickwright root, make local checkouts containing the pinned revisions.
The exporter reads tracked files from those commits with `git archive`. Local
edits and prebuilt compiler executables in the supplier checkouts have no role.

```sh
git clone https://github.com/jtarrio/pascual.git /tmp/pascual-src
git clone https://github.com/CrispStrobe/CrispLib.git /tmp/crisplib-src
p=services/pascal-variants/pascual
python3 "$p/export.py" "$p/fixtures/checksum.pas" -o checksum.zip \
  --pascual /tmp/pascual-src --crisplib /tmp/crisplib-src
mkdir exported-checksum
unzip -q checksum.zip -d exported-checksum
make -C exported-checksum CC=clang
./exported-checksum/app
```

This prints `10673`. Change the last digit in the Pascal string to `8`, run the
export again and rebuild from the new archive. The edited application prints
`14736`. For a plain program, omit `--crisplib`. The supplied `scoped.pas`
exercises bounded arrays, a top-level procedure, a `var` parameter and Turbo-style
string concatenation. Its two arithmetic edits print `Pascal 42` and `Pascal 48`.

## What ships

| Path | Contents |
| --- | --- |
| `source/` | Original Pascal entry and transitive includes seen by the lexer, with authored bytes and relative layout. Includes must reside in the entry file's directory tree. |
| `program.c` | C emitted by the self-hosted Pascual translator. |
| `runtime/` | The nine upstream C sources, their headers and the Apache-2.0 license from Jacobo Tarrío's Pascual project. |
| `crisplib/` | When selected, the canonical C89 CRC implementation, public headers, MIT license and the adapter for Pascual strings. |
| `Makefile`, `README.txt`, `LICENSE.Brickwright` | Offline desktop build, launch instructions and Brickwright license. |
| `manifest.json` | Entry point, compiler and provider revisions, adapter digest, Clang version and target, inventory, sizes and SHA-256 values. |

The exporter retranslates the copied Pascal tree and compares the resulting C
before building it. Only a successful build replaces the destination ZIP.
Repeated exports with the same inputs, tool versions and compression library
produce the same bytes. Each archive stores source material and the build recipe.
A local rebuild produces the executable.

## Compiler and library boundary

Pascual is pinned at `a99dc89fe39ad6949fa20fce614e2a48f7218001`.
Clang builds the upstream runtime archive and `compiler/stage0.c` into
`compiler/bootstrap`. Upstream make then sets `PC=./bootstrap` for
`pascualc compiler.pas`. This translates the Pascal compiler to C, which the
selected Clang builds into `dist/pascual`. That self-hosted executable translates
the edited input. Its private lexer reports opened files, accepts tabs and CRLF,
and diagnoses an unfinished comment at EOF. The compiler reads up to 255 bytes
per source line. The exporter checks this limit to catch text the original
scanner could discard. Windows and Unix source line endings survive in the ZIP.

Selecting CrispLib adds one typed builtin, `CrispCRC16(const text: string): integer`,
when building the translator. The generated call goes to the small C adapter.
It passes the length and bytes of the Pascual short string (0–255 bytes) to
CrispLib's `cl_crc16`. Embedded zero and high-bit bytes count as data.
CrispLib is pinned at `35655fae4ed1acf40c93c156fbc273fdbf642821`.
The provider translation unit builds with `-std=c89 -pedantic-errors`.
The adapter checks that a Pascal integer holds the unsigned checksum through
65535. The generated program and Pascual runtime use Clang's GNU11 mode.

Generated C includes `pascual.h`. The runtime uses fixed-width integers,
anonymous unions, packed structures, compound literals and variadic stdio.
The generated C can use GNU statement expressions for temporary string values.
It includes the process entry point, argv/environment access, hosted files and
POSIX directory functions, heap allocation and system math (`-lm`). The
Makefile uses `-iquote runtime` so upstream `math.h` and `string.h` and the
system headers of those names resolve correctly. The qualified target is
x86-64 Linux with Clang. The browser application profile below cross-compiles this generated C and runtime
with Emscripten. A browser-hosted translator, ACK C89 and board execution each
require separate backend qualification.

Pascual reports syntax and name errors at an authored file, row and column.
For nested routines this pin emits a nested C function. Clang rejects the
definition in `program.c`; that diagnostic has a generated C location.
Range checking of a dynamically indexed array reports `Run-time error: Out of
bounds` at execution. A generated-C source map and source-level stepping
remain open.

## Replay

```sh
python3 services/pascal-variants/pascual/verify.py \
  --pascual /tmp/pascual-src --crisplib /tmp/crisplib-src
```

The replay uses the public export command, extracts into fresh directories,
rebuilds and executes the results there. It also checks exact source bytes,
archive member hashes, nested includes, long output paths, repeatable export
and preservation of the previous ZIP on errors. The focused GitHub workflow
uploads a sample `checksum.zip` and its replay output under `pascual-desktop-c`.

[The native reference](native-reference.json) records the six local builds on
Debian 13.7 x86-64 with Clang 19.1.7. The replay compares source and generated-C
hashes across desktop runs. ZIP sizes and executable sizes are measurements
from that host and may differ with compiler, linker and compression versions.

## Export and run a browser application

Supply the same edited Pascal entry point and supplier checkouts as the desktop
export. Activate Emscripten SDK 4.0.23 and place Node, Python 3, GNU make and
native Clang on PATH. The native translator emits the application C. Emscripten
then compiles that C, the Pascual runtime and the selected provider to wasm32.

```sh
p=services/pascal-variants/pascual
python3 "$p/export.py" "$p/fixtures/checksum.pas" --target browser-wasm \
  --pascual /tmp/pascual-src --crisplib /tmp/crisplib-src -o checksum-browser.zip
unzip -q checksum-browser.zip -d checksum-browser
```

Open `checksum-browser/app.html` directly in Chromium. The application runs in
a worker. The page displays its output, errors and final status, including while
disconnected. **Stop** terminates the current worker and **Run again** starts
with fresh memory and an empty working directory. Standard input supplies EOF.
The host uses Emscripten's in-memory filesystem. Browser compilation of edited
Pascal and integration with the Code tab remain separate work.

The ZIP includes the executable `app.wasm`, the matching JavaScript runtime
embedded with that binary in `app.html`, the authored source, generated C,
Pascual runtime and license notices. From the extracted directory,
`python3 browser/build.py` rebuilds both application files. The manifest
identifies the native translation host, cross-compiler, artifact hashes and the
actual WebAssembly imports for the particular program. These modules use the
supplied Emscripten worker host.

Pascual's pinned decimal formatter assumes that C `unsigned long` holds a
16-digit mantissa. On wasm32 the type is 32 bits. This profile gives the
decimal parser and formatter explicit 64-bit intermediates and converts a
negative Pascal integer to 64 bits before negating it. The numeric replay
reads 15 significant digits, prints scientific notation and `-2147483648`,
and checks EOF.

After installing the repository's locked Playwright and Chromium, replay the
exporter and its distributed browser entry point with:

```sh
node "$p/verify-browser.mjs" --pascual /tmp/pascual-src \
  --crisplib /tmp/crisplib-src --results /tmp/pascual-browser-results
```

The replay report and example ZIP are also produced by the focused CI workflow
under `pascual-browser-wasm`.

### Offline Chromium results, 5 December 2026

[The browser replay](browser-reference.json) records eight applications opened
from local disk in Chromium 158.0.8127.0 with networking disabled. Original and
edited multiplication printed `Pascal 42` and `Pascal 48`. CRC printed `10673`
and `14736`, with `65535` for empty input and `63729` for the three bytes
`41 00 ff`. The bounds fixture reported its runtime diagnostic. The infinite
loop printed `ready` before Stop on two consecutive runs. The unadapted wasm32
numeric runtime trapped with a divide-by-zero while printing a real. The
fixed-width profile matched native Clang on the numeric fixture.

The checksum Wasm was 16,751 bytes. Its five function imports were
`env._abort_js` and `wasi_snapshot_preview1` functions `fd_write`, `fd_read`,
`fd_close` and `fd_seek`. Two exports produced identical ZIP bytes. After
relocation, rebuilding produced identical `app.wasm` and `app.html`. A missing
backend compiler preserved the last successful ZIP.

## Translate edited Pascal in the offline browser

The standalone translator cross-compiles the Pascual compiler itself to
WebAssembly. Once built, open `compiler.html` directly in Chromium, edit
`main.pas`, choose **Translate to C** and follow **Download C project**.
The ZIP includes the exact text in the editor, generated C, native runtime,
CrispLib CRC-16 provider, license texts, Makefile and a source hash manifest.
Extract it on Linux and run `make CC=clang` followed by `./app`.

This editor accepts one source file and registers `CrispCRC16`. The CLI
exporter supports includes and optional provider selection. The browser
worker starts with fresh memory on each translation. Editing and Stop both
invalidate the active translation. Diagnostics use Pascual's original file,
row and column. The desktop C compiler diagnoses backend-specific errors
when the project is built, including unsupported nested C functions.

Build the page using the supplier checkouts from the command-line export,
native Clang, the repository's locked npm dependencies and Emscripten 4.0.23.

```sh
p=services/pascal-variants/pascual
mkdir -p /tmp/pascual-translator
python3 "$p/build-translator.py" --pascual /tmp/pascual-src \
  --crisplib /tmp/crisplib-src -o /tmp/pascual-translator/compiler.html
node "$p/verify-translator.mjs" --compiler /tmp/pascual-translator/compiler.html \
  --results /tmp/pascual-translator
```

The focused workflow opens the page with networking disabled, edits and
downloads projects through the UI, compares the generated C with the native
translator's recorded hashes, builds the extracted projects using Clang and
compares their output. The successful job uploads the HTML, a sample project
ZIP and the replay receipt as `pascual-browser-translator`. This entry point
is independent of Brickwright's Code tab.
