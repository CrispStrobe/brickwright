# Third-party notices

## BBCSDL interpreter

CrispBASIC's native and restricted WASM backends build the BBCSDL interpreter by R. T.
Russell, pinned to commit `6c302988ee2a08c5f9a65fa3eb8e76bcacc6079f` of
<https://github.com/rtrussell/BBCSDL>. The exact compiled inputs and SHA-256
digests are recorded in `upstream.lock.json`. Native standard `lib/*.bbc`
libraries are additionally verified against `native/libraries.lock.json`, whose
entries must cover the pinned library census exactly once. Other library
resources remain pinned to that same Git commit. External binary `.bbc` programs
passed to the session interpreters or bundler are decoded to plain-text Latin-1 source
by `src/detokenize.mjs`, using the BBC BASIC (Z80/x86/SDL) token assignments and
the pinned BBCSDL tokenizer/listing format as a compatibility reference. The
independent C99 compiler accepts plain-text source only and does not import
the binary detokenizer.

The direct full-native SDL runner instead validates tokenized framing and
passes the original bytes to the upstream native binary loader. This preserves
literal byte strings and original record numbers without broadening the strict
text-source or independent compiler contract.

The upstream interpreter is distributed under the zlib licence. Its complete,
unmodified notice is preserved in `native/BBCSDL-LICENSE.txt` and copied next
to generated binaries as `.build/BBCSDL-LICENSE.txt` and
`.build/wasm/BBCSDL-LICENSE.txt`. The source headers retain
their upstream copyright notices. New CrispBASIC host code uses this package's
licence; it does not replace the upstream interpreter licence.

This is a modified host integration, not an unmodified upstream distribution.
`native/patch-upstream.mjs` and `wasm/patch-upstream.mjs` record patches to the generated source
copies, which are also marked as modified. The patches rename the startup
identity, replace console terminal/input hooks, suppress the upstream console
entry point, and preserve batch execution and structured errors after `ON ERROR`.
The interpreter's parser, expression evaluator, and language statement execution
are used from the pinned implementation. The WASM integration additionally
rejects host calls, raw addresses and system variables at execution/evaluation
boundaries, validates dynamic EVAL text, and removes the SDL-specific data and
function tables. The original WASM header/core data layout and notices remain.

The project is branded **CrispBASIC**. References to BBC BASIC describe language
compatibility and acknowledge the original implementation. The upstream README
states that its permission to use the BBC BASIC name is not transferable to a
derived or forked work. No endorsement by the BBC or upstream author is claimed.

## Compiled SDL renderer development host

The [compiled SDL development builder](docs/compiled-app-sdl.md) selects the
pinned BBCSDL VDU/teletext, flood-fill and SDL graphics/rotozoom sources from
`sdl/upstream.lock.json`. It applies the existing Linux renderer patches and
extracts only the two built-in bitmap font tables, with canonical digest
checks. The interpreter core and its combined assembly data object are not
linked on this route. Font data and upstream sources retain their original
notices; the new adapter identifies its adaptations of BBCSDL framing,
readback and initialization and carries the complete Zlib notice alongside
the BSD-3-Clause license of the original integration code.

The builder copies the original selected sources and BBCSDL/CrispBASIC
licenses into `notices/`, along with the development machine's SDL2 and
SDL2_ttf notices. `bbcmos.c` and `bbcsdl.c` are reference-only inputs for the
adapter and are recorded separately from compiled upstream sources.
The build receipt records whether the embedded `stb_image` and `dr_mp3`
implementations survive section garbage collection; their original notices
remain preserved either way.

The development executable uses system SDL libraries. It inventories the
actual resolved shared-library closure and hashes, but does not redistribute
those libraries or qualify a package. Future package delivery must inventory
and meet the terms of every redistributed dependency and platform component.

## Optional SDLIDE resource stage

`npm run stage:ide` reads the exact resources recorded in
[`ide/resources.lock.json`](ide/resources.lock.json) from the same pinned
BBCSDL commit. The editor, helper programs, libraries, toolbar images and
keyword database remain unchanged. The stage includes the upstream zlib notice
and records the original runtime receipt and the complete resource inventory.

The two default SDLIDE fonts, DejaVu Sans and DejaVu Sans Mono, retain their
actual Bitstream Vera/Arev permission notices and public-domain DejaVu
attribution. The inventory preserves the complete text from each exact font's
embedded name-ID 13 record and writes it beside the staged notices. Those font
licences are not relabelled BSD, MIT or Apache.

The stage does not include GNU FreeFont/FreeSans or the separate upstream
chooser that selects it, other editors, the upstream application packager,
printing providers, or arbitrary user-installed fonts/add-ins. Their presence
in the upstream repository does not make them dependencies of this fixed stage.
See the inventory's exclusions and the [IDE guide](docs/ide-build-status.md).

## Optional reference font layer

`npm run stage:sdl-fonts` copies a verified SDL runtime pack and adds the nine
fonts that a BBCSDL installation from the pinned commit has in `lib/`
([`sdl/reference-fonts.lock.json`](sdl/reference-fonts.lock.json): Bedstead,
Bedstead-ext, DejaVu Sans, DejaVu Sans Oblique, DejaVu Sans Mono, GNU FreeMono,
FreeSans, FreeSerif and Unifont). Programs that select those fonts by name with
`*FONT` then behave as they do in the reference installation instead of
raising error 246, No such font. Each font keeps the notice embedded in its own
name table (ID 13, or the ID 0 copyright record for Bedstead, which carries no
licence record), written to `notices/fonts/` with the lock beside it.

GNU FreeFont is GPL-3.0-or-later with the font exception and Unifont is
OFL-1.1 or GPL-2.0-or-later with the font embedding exception. The layer is
therefore opt-in: it is never part of `build:sdl:native`, the default runtime
pack or a default bundle, and a distribution made from a font-staged pack
carries those licences.

## Emscripten and browser test tooling

The WASM build uses the separately installed Emscripten 3.1.64 toolchain. The
CI installer is pinned to emscripten-core/emsdk commit
`a7c808831a666cc903fedb906c171a718cd97341`. Emscripten's runtime/support code is
distributed under the [MIT and University of Illinois/NCSA licenses](https://github.com/emscripten-core/emscripten/blob/a1fe3902bf73a3802eae0357d273d0e37ea79898/LICENSE).
The toolchain's library components retain their own notices, including musl,
math-library source notices, dlmalloc and compiler-rt. Original notices and
Emscripten's author list are preserved in `wasm/licenses/`, with source references
and SHA-256 hashes in `wasm/toolchain.lock.json`. The builder verifies and copies
them to `.build/wasm/licenses/`. Preserve those notices when redistributing a
compiled module. A different compiler version requires updating and qualifying
the toolchain lock and its notices.

Playwright 1.62.1 is a locked development dependency for the real browser test
harness and is Apache-2.0 licensed. It is not imported or shipped by the runtime
API. A Chromium installation is required only to execute the browser tests.

esbuild 0.25.12 (MIT) is a locked development dependency used to transform the
actual Brickwright JSX renderer and parse the editor during integration tests.
It is not imported or shipped by the runtime API.

## Other build tools and separate distribution routes

GCC, NASM, Git and Node.js are build/runtime tools obtained separately and are
not vendored into this package. No Matrix Brandy, PicoBB, SDL or Box2D runtime
is linked by the headless native or restricted WASM session backend. Full SDL
bundles have a distinct dependency and notice contract; see
[SDL-BUNDLING.md](SDL-BUNDLING.md) and [SDL-WEB.md](SDL-WEB.md).

The optional Linux x86-64 EM44 package copies selected files from the pinned
Amsterdam Compiler Kit installation. Its `licenses/` directory carries the
[supplier's Copyright](compiler-platforms/retro/licenses/ACK-Copyright) and
[component notices](compiler-platforms/retro/licenses/ACK-runtime-notices.txt).
The package manifest covers both notice files. [Build procedure](ACK-INTEGRATION.md#verified-em44-package-on-linux-x86-64)

The separate RP2040 interpreter route uses unmodified [PicoBB](https://github.com/Memotech-Bill/PicoBB)
console firmware (zlib). Its own BBCSDL submodule (zlib), LittleFS (BSD-3-Clause),
Pico SDK (BSD-3-Clause), and other SDK dependency identities must be taken from
[pico/picobb.lock.json](pico/picobb.lock.json) and the locked upstream trees.
The [rebuild script](pico/build-firmware.sh) records source and tool identities
and checks firmware hashes. Preserve all relevant upstream component notices
when redistributing these firmware artifacts; this summary is not a replacement
for those notices. CrispBASIC's [portable library](pico/picobb-library.mjs) is
ordinary BASIC in an original BSD-3-Clause module, not a patch to PicoBB.
See [docs/picobb.md](docs/picobb.md).

## bw-board GPIO profile catalog

The generated `src/board-target-catalog.mjs` contains the canonical GPIO profile
data from `CrispStrobe/bw-board`, commit
`cda715c16d4b733ceb73f7720a236b5ea9e3f21d`, source `src/portable-gpio.js`.
The commit is recorded in this repository's `pins.json`. The catalog records that
source's exact Git blob identity and is verified by `scripts/sync-board-targets.mjs`. The standalone runtime does not include the
upstream electrical solver. The upstream MIT notice is reproduced unmodified:

```text
MIT License

Copyright (c) 2026 CrispStrobe

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## NMOS 6502, W65C02 and Z80 guest CPUs, Electron devices, disassemblers and encoders

The [guest modules](src/assembler/bw-board) are unmodified files from
[bw-board](https://github.com/CrispStrobe/bw-board) at commit
`02f1caed17172e2cb2cd365e937b678ab408aa06`.
See the accompanying [MIT license](src/assembler/bw-board/LICENSE).
This snapshot is independent of the portable GPIO catalog pin. It contains
no machine ROM or reference software. Redistribute the MIT notice when
packaging the guest host.
