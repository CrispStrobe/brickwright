# Main 2609 affected source observations — 2026-12-14

**Local firmware qualification is incomplete.** The complete 25-file invocation reported 945 test events: **942 passes, one failed test-file process, and two existing PicoBB firmware skips**. The failing file was terminated with `SIGKILL`; it did not report a failed assertion before termination.

This observation includes the prior fifteen-file Robot/Gallery source group and every changed test file between main `2ea81312` and `2609c1159`. All **1,342 recorded input hashes** were identical across the four invocations. Board and Circuit UI supplier identities remained fixed. The selected CrispLib producer and asset inventory are recorded in the [flat observation receipt](../../../../receipts/2026-12-14-native-main-2609-affected-source.json).

## Retained results

| Invocation | Scope | TAP tests/events | Pass | File failure | Skip |
|---|---|---:|---:|---:|---:|
| [Initial](affected-source-initial.tap) | Complete 25-file group | 945 | 942 | 1 | 2 |
| [Serial retry](firmware-serial.tap) | Complete firmware-export file | 5 | 4 | 1 | 0 |
| [512 MiB retry](firmware-512m.tap) | Complete firmware-export file | 5 | 4 | 1 | 0 |
| [192 MiB retry](firmware-192m.tap) | Complete firmware-export file | 5 | 4 | 1 | 0 |

Every invocation attempted the complete requested file scope. The firmware file declares six tests. In all four attempts, its first four assertions passed and its process then ended with `SIGKILL` before the Z80 firmware mapping and final project-ownership cases reported. The five events in each retry comprise four completed tests and the killed file-process failure. These overlapping counts must not be added as independent coverage, and none supplies a passing whole-file verdict.

Twenty-four files completed: 938 executed passes and the two existing PicoBB skips, or 940 total events. Their results do not convert the interrupted firmware file into a pass. The original per-file censuses accompany each TAP capture. The reporter records skipped cases among its pass events as well as in `skipped[]`; use the TAP summary to distinguish executed passes from skips.

The 192 MiB run verified that the old-space cap reached the test worker. Read-only sampling observed a maximum aggregate process RSS of 357,708 KiB; the waited-child peak was 332,920 KiB. No V8 heap-limit error was reported. These measurements do not establish the host cause of the kill. The proposed filtered last-two-case diagnostic was not run and is not counted as qualification.

## Explicit scope limits

The two skipped cases in `electron-pico-uart.test.mjs` require `PICOBB_UF2`. That variable was unset, as recorded. They exercise the Web Serial companion's raw-byte exchange with pinned PicoBB firmware and an emulated RP2040 boot covering edited INTRO/PIANO/menu transitions. The unchanged opt-in guards remain in place; this source task did not expand firmware prerequisites or repeat the compiled Electron matrix.

**Hosted complete firmware qualification remains mandatory.** This evidence does not claim successful full local VM preparation, additional Pico2 runtime routes, or a passing complete firmware-export file. Earlier 543-test, 1206-source, and named 45-route observations retain their original scopes.

Root subsequently merged main `011d926798859e7f1363932ae05c0afdcb912e1c`, including Controller lifecycle change `c541c9aaf28e50143ffc488ba18405d6fba84dbc`, after these observations and after all source readers stopped. This directory retains the observed main-2609 identities. It has not been rehashed or relabeled as evidence for that later source.

## Capture identities

The flat receipt contains exact commands, timestamps, all 1,342 input hashes, supplier identities, every original capture hash, normalized publication hashes, and the complete retry records. Public paths were normalized; original measured hashes were preserved separately. The recorded local Git head identifies the observed checkout and need not be the eventual public Git-data commit.
