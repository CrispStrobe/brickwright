# Native desktop SDL and Windows ARM64 compiler qualification

This change supplies native SDL build/package paths for macOS ARM64, macOS
x64 and Windows x64, plus a native Windows ARM64 C compiler execution gate.
The artifacts use the pinned BBCSDL core. The macOS/Windows SDL dependency
closure is built statically from immutable Git commits, retaining its notices
and the explicit FreeType FTL license selection.

## Local observations

- Fresh full static Linux x64 SDL runtime and launcher build succeeded with
  GCC 14.2.0 and NASM 2.16.03. Nine semantic fixtures passed direct execution
  and two relocated package executions each: **27 real program executions**.
- Existing native SDL source/bundle and replay suites, new desktop packaging
  guards and workflow selection tests passed **46 tests**, with no skips.
  The actual SDL runs use a software renderer and dummy audio.
- A fresh Windows x64 runtime and launcher cross-build succeeded using GCC
  14.2.0 MinGW on Linux. Both complete PE images passed the architecture and
  structural validators. Their imports are restricted to Windows system DLLs;
  the pack needs no SDL, FreeType or MinGW DLL sidecars.
- Windows ARM64 toolchain/fixture policy and native-image contract checks
  passed locally. The actual ARM64 Windows compiler job uses the immutable
  LLVM-MinGW 20261117 UCRT ARM64 archive and checks its published SHA-256.

The local Linux executions and Windows cross-build do **not** establish native
macOS or Windows execution. The combined PR must pass the newly added
`Full native SDL macos-arm64`, `Full native SDL macos-x64`,
`Full native SDL windows-x64` and `Native compiled C on Windows ARM64` jobs,
along with all previously required jobs. Each native SDL gate requires nine
fixtures, two relocated executions per fixture, byte equality with direct
source, fixed semantic anchors, matching host architecture, runtime identities,
resource relocation, normal-exit extraction cleanup, and retained notices.
macOS verifies both packaged Mach-O signatures after unpacking the app.

## Reproduction

```sh
npm run build:sdl:native
node .github/scripts/verify-desktop-sdl.mjs
node --test tests/sdl-desktop.test.mjs .github/tests/release-workflow.test.mjs
```

To reproduce the shared static dependency build on Linux, use
`node scripts/build-sdl-desktop.mjs`; the existing default Linux builder stays
unchanged. Set `CRISP_BASIC_TARGET=windows-x64`, an explicit MinGW `CC`, and
matching optional `WINDRES` / `OBJDUMP` to cross-build Windows from Linux.

Runtime receipts record every build command, exact upstream revisions,
local-source hashes, native artifact identities and dynamic dependency census.
Execution receipts additionally record current source hashes and worktree
state; a revision alone is not used to attribute a run of modified files.

## Retained local evidence

`evidence.json` binds the saved logs and receipts to implementation commit
`5329ff0c589b5e98553d4eb4f38914a86e662799` and its exact tree. The final Linux
execution receipt records a clean worktree, all relevant source hashes and
the precise runtime identities. Its nine fixtures use paths containing spaces
and non-ASCII characters, and `linux-x64-program-output.json` preserves the raw
program stdout/stderr as base64 alongside byte counts and SHA-256 values.

`linux-x64-runtime.json` and `windows-x64-runtime.json` retain the complete
build commands, source locks, artifact hashes and system import census. The
Windows receipt explicitly records `crossCompiled: true`. Build logs and the
46-test native suite log are included; the final desktop/workflow contract
rerun passed all 28 tests without skips. Generated executables and dependency
checkouts are not stored in Git; the hosted workflow retains those artifacts.

## Remaining limits

- Windows ARM64 full SDL is not advertised: this increment qualifies its C
  compiler separately from the native SDL interpreter/package.
- macOS packages use ad-hoc signed runtime images in a relocatable `.app` ZIP.
  Developer ID, notarization and App Store delivery are separate release work.
- Native software rendering and dummy audio cover real renderer/readback and
  sound-queue behavior; they do not prove physical keyboard, mouse or speaker
  behavior on a user's desktop.
- The initial static SDL_ttf build excludes optional HarfBuzz shaping.
- Normal Windows application exit removes its private extracted files. Forced
  launcher termination can leave private temporary files; the Windows job
  object terminates its runtime child.
