# Windows ARM64 SDL and optional macOS distribution hooks

This Priority 10.2 change starts at `f4307b7a44b7e0ec54f5dd2de6c245ded030c56c`
and is reviewed in [PR #31](https://github.com/CrispStrobe/crispbasic/pull/31).
It does not modify the compiler, `package.json`, `PLAN.md` or `COMPILER.md`.

Windows ARM64 has a full SDL target, matching PE validation and an actual
Windows ARM64 hosted execution gate. The source build retains the existing
immutable SDL/font/network dependency closure. LLVM tool selection and the
pinned interpreter's Windows ARM64 SYS argument-bank adaptation are checked
separately from executing the resulting applications.

macOS retains timestamp-free ad-hoc signing by default. Optional Developer ID
signing covers the nested runtime, launcher and completed resource-sealed app.
Runtime-only entitlements preserve MAP_JIT and Intel executable-memory use.
Optional notarization requires an accepted submission, a stapled/validated
ticket, final signature verification, and a metadata-preserving ZIP. The
separate manual workflow uses an ephemeral environment-scoped keychain and
never publishes a release. See [configuration](../../PLATFORM-SUPPORT.md).

## Local results

| Suite | Passed | Skipped | Failed |
| --- | ---: | ---: | ---: |
| `npm test` | 367 | 0 | 0 |
| `npm run test:compiler` | 263 | 36 | 0 |
| Native compiler differential parity | 562 | 0 | 0 |
| WASM compiler differential parity | 516 | 0 | 0 |
| Repository workflow contracts | 26 | 0 | 0 |
| Final signing/packaging focus | 22 | 0 | 0 |

The full repository corpus covers **97 programs**, **332 emissions**,
**56 reviewed refusals**, **156 interpreter executions**, **166 compiled
executions**, and **151 exact comparisons**, with **0 failures**. Its 38
unavailable native pin-reference results remain explicit. An initial run
stopped when the shared workspace filled; the complete successful rerun used
`--work-dir /tmp/crispbasic-desktop-corpus-20261201` and
`--output /tmp/crispbasic-desktop-corpus-20261201.json` with unchanged inputs.

[local-results.json](local-results.json) records the exact source SHA-256
values, compiler identity, interpreter reference hashes, test counts and
archive member digests. [local-evidence.tar.gz](local-evidence.tar.gz) retains
the logs, complete corpus report and reference build receipts. The reused
WASM module and binary hashes and every locked local WASM input were verified
against this branch before running parity; no interpreter rebuild is claimed.

## Executed Windows ARM64 cross-build

A real Linux x86-64 to Windows ARM64 build completed using the official
LLVM-MinGW `20261117` UCRT toolchain (Clang 23.1.6), CMake 3.31.10 and Ninja
1.13.1. All three tool archives matched the SHA-256 digests published on their
official GitHub releases. The repository build script compiled the exact five
locked dependency commits and produced both `bbcsdl.exe` and `launcher.exe`.

This check found a COFF linker defect in the pinned ARM64 data assembly:
`pfont`, `savesp` and `vduptr` were declared global without any definitions.
The Windows ARM64 adaptation now removes only those orphan declarations;
data labels, layout and storage remain unchanged. The full build then passed.

Independent LLVM inspection confirms `IMAGE_FILE_MACHINE_ARM64` for both
executables, system-DLL-only imports, and retained public SDL, SDL_ttf,
SDL_net and mixed-argument `rotozoomSurface` exports. The normal CLI produced
a 4,515,638-byte self-extracting ARM64 bundle. Independent archive inspection
verified the complete launcher prefix and all 25 embedded files against the
runtime receipt and original pack bytes. The source suite was rerun after
the fix: **367 passed, zero failures or skips**. Compiler inputs remain
unchanged from the earlier parity/corpus checkpoint above.

[cross-build-result.json](cross-build-result.json) records the exact source
hashes, artifact hashes, imports, package inspection and tool provenance.
[cross-build-evidence.tar.gz](cross-build-evidence.tar.gz) retains the original
link failure, successful build log, LLVM PE inspection, runtime receipt,
official release metadata and the rerun source-suite log.

**This is cross-build and static package evidence only. No Windows program
was executed locally.** Native ARM64 execution remains the hosted gate below.

## Exported macOS archive verification continuation

The bundler now verifies the delivered ZIP as well as the staging app. It
extracts the final ZIP into a fresh directory, checks the restored app's
signature, compares every signed payload byte, and (when requested)
validates the restored stapled ticket before the output destination is
written. The distribution receipt records these checks separately under
`archiveVerification`. Ad-hoc signing retains its deterministic ZIP writer
and reports no notarization claim.

The continuation's Linux source/package suite passed **367/367**, and its
focused desktop/bundle/replay/workflow tests passed **49/49**, with no
failures or skips. [archive-roundtrip-result.json](archive-roundtrip-result.json)
records exact changed source hashes and command results;
[archive-roundtrip-evidence.tar.gz](archive-roundtrip-evidence.tar.gz) retains
both logs. Native macOS `codesign`, `ditto`, and `stapler` were not executed
locally. The existing macOS packaging tests independently extract and verify
the exported app in native CI; the manual distribution workflow additionally
requires the final archive receipt and, when selected, the restored ticket.

## Remaining qualification

These are Linux-side source, packaging and differential results. They do not
establish native Windows ARM64 execution or native macOS signing execution.
The exact final PR head must pass its hosted SDL jobs, including native source
execution, mixed integer/double native API arguments, inline assembler and
two relocated runs per application. The skipped compiler tests require
separate cross/native-platform toolchains.

No Developer ID credential or Apple notarization submission was used for this
local qualification. Passing ordinary ad-hoc CI validates that default path;
the credentialed manual distribution workflow supplies separate evidence
when configured and explicitly run.
