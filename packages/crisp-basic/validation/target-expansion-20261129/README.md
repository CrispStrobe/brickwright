# Independent compiler target expansion

This work reconciles the recent compiler/corpus fixes with the current main
branch, then adds target support inside CrispBASIC. The parser, C99 and compact
C89 emitters, startup code, console adapters and executable packaging belong
to this repository. The comparison repository supplies a pinned target list;
it is not a compiler, runtime or test-emulator dependency.

The [target guide](../../COMPILATION-TARGETS.md) lists all 34 canonical targets,
their actual C toolchains, formats, numeric profiles and machine contracts.
Two reference host names alias `native`; the separate `pico` flash target is
retained. The reference's `wasm-tools` distribution is not an application
execution target.

## Evidence map

These receipts distinguish source emission, a successful real toolchain build,
execution by a CPU/OS harness and physical hardware execution. No physical
board was flashed during this expansion.

| Scope | Evidence | What was checked |
| --- | --- | --- |
| Source, compiler and native differential suites | [qualification.json](qualification.json) and adjacent logs | 230 source/package tests, 184 compiler tests, 315 native differential tests; each local suite had zero failures and skips |
| Repository-wide execution audit after adding the numeric example's input | [full audit receipt](repository-corpus-input-fixed.json) | 80 programs, 308 emissions, 12 reviewed refusals, 144 interpreter executions, 154 compiled executions and 139 exact comparisons; zero unexpected failures using the actual native and WASM references |
| Freestanding and Linux targets | [direct cross receipt](../direct-cross-20261129/qualification.json) | RP2040 SRAM and RV32 startup, memory and console contracts; four static Linux architectures and actual emulator/QEMU execution |
| Eight small CPU targets | [compact cross receipt](../compact-cross-20261129/qualification.json) | Real 8080, Z80, 6502/65C02, 6303 and 8052 instruction execution, exact console bytes, arithmetic, arrays and loops |
| All thirteen compact targets, clean hosted build | [required CPU CI receipt](../compact-ci-20261129/qualification.json) | 61 tests passed with zero skips at compiler `d4910ff`; pinned C toolchains and independent CPU oracles built from clean prefixes; every compact target actually compiled and executed |
| CP/M-68K, Atari TOS, BK DX-DOS and UNIX V7 | [legacy receipt](../legacy-cross-20261129/qualification.json) | Original-format loaders, multiple TOS load addresses, integer edge cases and exact output; compact and legacy tests total 47, overlapping the compiler suite |
| MS-DOS | [DOS receipt](../dos-cross-20261129/qualification.json) | Genuine MZ loading with the DOS PSP, stack allocation and four successful DOS tests |
| SDK boards | [seven-board hosted receipt](../direct-sdk-20261129/run-46313492171.json) | All seven SDKs compiled and linked a dynamic binary64 maths fixture, produced firmware packages and passed resource inspection; no physical boot claim |
| Standalone WASM and Linux hosted builds | [hosted run 46312751675](https://github.com/CrispStrobe/crispbasic/actions/runs/46312751675) | Both WASM targets and all four Linux targets passed their real toolchain/execution jobs; the historical STM32 failure in this same run was fixed and superseded by the seven-board run above |

Test suites overlap: the separate compact, legacy, DOS and target counts must
not be added to the 184 compiler tests as if they were additional tests.
The local qualification receipt records its actual source snapshot hashes;
later documentation, CLI wording and CI provisioning commits are not
retroactively assigned to those runs.

The first full hosted run at `d4910ff` passed both native runtime/compiler
jobs and the WASM runtime, binary64 compiler differential and external-corpus
gates. Its repository audit then found that the new numeric example's
interactive input was missing from the audit fixture map. Supplying its
reviewed `2\r\n` input fixes that audit setup; the local full-audit receipt
above records the rerun and its actual source hashes. The numeric example
produces 203 identical bytes in both interpreters and both compiled profiles.

## Private original-source qualification

The private [bbcbasic PR](https://github.com/CrispStrobe/bbcbasic/pull/2)
contains the source identities, detailed receipts and a hash-verified archive
of generated C and compiled artifacts. Those derivatives remain private.

The strict target gate emitted both unchanged selected originals for all 34
targets (68 emissions), built them on 26 targets (52 artifacts), and checked
both native executions byte for byte. The 26 include all 13 compact targets;
the seven SDK boards and Pico are qualified separately.

The full private [corpus run 46316013147](https://github.com/CrispStrobe/bbcbasic/actions/runs/46316013147)
tested compiler `d4910ff3da8e4af99416038998e89d08674d5f89` and passed all five
jobs. It classified 1,620 candidates: 1,040 UTF-8 texts and 580 tokenized or
invalid-UTF-8 inputs. Each of four C99 profiles accepted 190 texts and refused
850 explicitly. There were 380 real native/binary64 builds and eight exact
interpreter comparisons. Three unchanged originals also passed two cold
boots each on both Uno and Pico simulators, for 12 successful MCU runs.
The target smoke selection, broad source census and simulator runs are
different gates; none establishes that all corpus programs compile.

The final strict local target replay uses the same `d4910ff` compiler and
private source commit `a46f34da13add1b0b49c2acf39d87030c8c84b57`. Its compiler
snapshot remained clean and unchanged. Its 68 emitted C files are identical
to the earlier qualified revision. The 3,079,320-byte private archive retains
204 generated files with a verified per-file manifest; its SHA-256 is
`1e53d775fc9098aaecdfa8cc1424807412be15e20d2201f0ee4d9dbfe946e209`.

## Remaining qualification boundaries

All comparison application targets have a direct CrispBASIC build route.
Language and machine limits remain explicit in the target guide:

- The 13 compact C89 targets implement the checked `portable-integer`
  profile. Floating point, dynamic strings and unsupported language forms
  are rejected at the source location.
- MCU builds enforce flash and RAM limits, but tiny programs do not establish
  resource sufficiency for arbitrary applications.
- SDK firmware has been built and inspected; physical flash, boot, electrical
  GPIO and peripheral behavior have not been exercised here.
- BK DX-DOS requires the system EIS emulator ROM. Tests cover startup checks
  and the program's CPU/console contract, not execution of that vendor ROM.
- Linux `lx386` selects i386 instructions for generated C, while the qualified
  Debian libc has its own CPU requirements; this is not an original-80386
  hardware qualification.

Required CI modes turn missing compilers or emulators into failures. The
compact workflow builds pinned ACK/FCC C toolchains and independent CPU
oracles from their own upstreams, with explicit m68k cross-header dependencies.
