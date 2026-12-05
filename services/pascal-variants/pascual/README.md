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
The host uses Emscripten's in-memory filesystem. Edited Pascal is translated in
the browser by the offline editor and the Code tab below; this browser-Wasm
application export is not yet a Code-tab action.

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
WebAssembly. Extract `pascual-offline-editor.zip`, open its `compiler.html`
directly in Chromium, edit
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

Build the portable editor using the supplier checkouts from the command-line export,
native Clang, the repository's locked npm dependencies and Emscripten 4.0.23.

```sh
p=services/pascal-variants/pascual
mkdir -p /tmp/pascual-translator
python3 "$p/build-translator.py" --pascual /tmp/pascual-src \
  --crisplib /tmp/crisplib-src -o /tmp/pascual-translator/pascual-offline-editor.zip
unzip -q /tmp/pascual-translator/pascual-offline-editor.zip -d /tmp/pascual-translator/editor
node "$p/verify-translator.mjs" --compiler /tmp/pascual-translator/editor/compiler.html \
  --results /tmp/pascual-translator
```

The focused workflow opens the page with networking disabled, edits and
downloads projects through the UI, compares the generated C with the native
translator's recorded hashes, builds the extracted projects using Clang and
compares their output. On success the workflow uploads the portable editor
ZIP, a downloaded C project and the replay receipt as `pascual-browser-translator`.
The Code tab runs the same admitted editor build; see
[Export from the Code tab](#export-from-the-code-tab).

### Wasm compiler regression

With Emscripten 4.0.23 and plain `-O1`, translating the CRC example appeared
to succeed but produced an empty `pascual_main()`. The resulting C had SHA-256
`8234ac29e27d31be40e8120737e74bb753fbfcd4c3bcf1ba5b048aa904934281`.
Pascual's parser appends statements through untyped `var` parameters and
`absolute` aliases. The generated C reads and writes the same pointer
storage through different record-pointer types. Compiling the translator
with `-fno-strict-aliasing` retained the assignment and call to `CRISPCRC16`.
The corrected C matched the native translation byte for byte (SHA-256
`031bdd11a0c0ee8d169d6d4e8c4f6c7be48a53bafdd674d6216acf6b1ca520a1`).

### Offline compiler replay, 5 December 2026

[The rendered replay](translator-reference.json) ran on Debian 13.7 x86-64.
Chrome for Testing 151.0.7922.34 opened the extracted editor with networking
disabled. It made zero HTTP requests. Each of six downloaded projects
contained the edited source and generated C byte-identical to native Pascual.
Clang 19.1.7 rebuilt the extracted projects. Executing them produced
`Pascal 42` and `Pascal 48`, CRC `10673` and `14736`, and empty and binary CRC
`65535` and `63729`. The numeric fixture printed the 15-digit real and
`-2147483648`, then reported EOF. The repeated checksum project ZIP was
byte-identical and measured 24,792 bytes.

The unknown identifier pointed to row 3, column 18. An unterminated comment,
a 256-byte line and an unsupported include each produced a diagnostic.
Editing after a failure recovered, and Stop followed by the next translation
created a fresh downloadable project.

| Distributed file | Bytes | SHA-256 |
| --- | ---: | --- |
| Portable editor ZIP | 252,296 | `07635fc26c7a274d53f47dc5cd6ce066796d141fd0f999809feea57b9dd2b3f7` |
| Extracted compiler.html | 910,875 | `4e4545b1457149af8cb74e9425f9396cf096bb87b789f31507bb4805023a7e81` |
| Embedded compiler Wasm | 317,669 | `ab9cd632a8b5bf125a97d4874b817a91dd817b06921b48b8b315a7b2fed4238d` |

Two independent builds of the portable editor under different directory names
produced the same ZIP. These identities correspond to native Clang 19.1.7,
Emscripten 4.0.23 and the source and dependency pins in this recipe.

## Export from the Code tab

In Code, open or write Pascal, then choose **Export desktop C project · Pascual**
from the download (↓) menu. That menu lists **Save** (the editable `.pas` file)
first. The export translates the text the project stores, including CRLF line
endings, and downloads `<project title>-pascual-c.zip`. Extract it on Linux
and run `make CC=clang`, then `./app`. The status panel shows the source
SHA-256, the Pascual, CrispLib and translator Wasm pins and the build command.
Inside the ZIP, `manifest.json` repeats these with the `desktop-c` target and
every member's hash. The licences ship beside the sources.

[`pascual-translator.lock.json`](../../../pascual-translator.lock.json) admits the portable
editor ZIP listed above, from the qualifying CI run. The ZIP is kept in
`docs/receipts/pascual-translator-20261205/`.
`npm run package:pascual-translator` unpacks the seven worker inputs of its
`compiler.html` unchanged into `overlay/scratch-gui/static/pascual-translator/`
and regenerates the GUI pins; `npm run package:pascual-translator:check`
verifies tree, pins and archive. Before starting a worker, the Code tab checks
each member's size and SHA-256 and the translator identity against those pins.
A missing, truncated, corrupted or mismatched package is refused with the
member named. It then builds the editor's worker from the same bytes and posts
the same message. The downloaded ZIP is the editor's ZIP for the same source.
Translation makes no compiler-service request; the package is read once per
page from the app's own origin. Diagnostics become `main.pas:LINE:COL: message`
with the authored line quoted. Editing the source or Stop cancels a running
translation.

`test/pascual-code-export.test.mjs` runs the packaged worker script under Node
for the six replayed sources and the four recorded diagnostics. With
`BW_PASCUAL_NATIVE_BUILD=1` it also builds and runs four exported projects.
`scripts/verify-code-pascual-export.mjs <build> --results DIR` drives an
assembled GUI build in Chromium. It aborts requests to every other host, opens
each source through Code's file picker and clicks the export action. The edited
checksum is typed in the editor and exported offline. Each extracted download
is rebuilt and run.

