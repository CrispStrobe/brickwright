# Native application integration qualification — 14 December 2026

This record accompanies [Brickwright PR #2759](https://github.com/CrispStrobe/brickwright/pull/2759).
The delivered profile remains bounded authored JavaScript/Arcade to Linux x86-64,
including an explicitly selected authored document from a saved SB3 project.
Parent NA milestones retain the boundaries in the [roadmap](../../NATIVE-APP-COMPILATION-ROADMAP.md).
These are local observations; selected hosted checks must pass on the final candidate before landing.

Git IDs in these execution receipts identify the local checkouts observed during
qualification. Publication preserves the final local file tree through a new
Git-data commit, so local observation IDs need not occur in the published ancestry.
Per-file and artifact hashes retain the executed input identities; final hosted
evidence must identify the published candidate separately.

The [published implementation checkpoint](https://github.com/CrispStrobe/brickwright/commit/e60984ca4ede743e068547d0852cd480a441a5a1)
has exactly the local implementation tree
`292eb82429191128947190b5c48dcbb93e5f04e8`. Its intermediate supplier selection
remains in the final ancestry, so measured earlier pins retain their actual
manifest history.

## Execution evidence

Rows marked as passing report zero skips unless a row explicitly identifies optional cases. The ROM total composes the latest complete-file observations from three invocations; its initial failed run is retained.

| Check | Result | Evidence |
| --- | --- | --- |
| Linux lowering, relocated ELF package and provider after main's moving and multiple overlap registration changes | 139/139 | [Combined native TAP](native-linux-package-main-merge.tap), [manifest](compiler-qualification.json) |
| Source, descriptor, receipt, artifact and CLI contracts | 86/86 | [Contract output](native-contracts.txt) |
| Complete source suite after final Code/Controller integration | 1,217/1,217 | [Final source TAP](final-combination/source-011/source-011-qualified.tap), [commands and retained attempts](final-combination/source-011/README.md) |
| Controller lifecycle, actual effects and trainer handoff after final main integration | 185/185 | [Controller/handoff evidence](final-combination/controller-011/README.md) |
| All 76 Electron listings on both Wasm targets | 152/152 | [Matrix TAP](compiled-matrix.tap), [census](compiled-matrix.census.json) |
| Wasm HTTP builds and mixed BASIC/USR debugging | 4/4 | [HTTP TAP](wasm-http.tap) |
| ROM suites and focused harness regressions | 216/216 across 19 files | [ROM explanation](rom/README.md), [dated receipt](../../receipts/2026-12-14-native-rom-qualification.json) |
| Complete CPC suite and execution audit | 7/7; zero raw stdout bytes | [CPC evidence](cpc/README.md) |
| Robot lifecycle, gallery, frames, measurements, firmware export and Pico 2 catalog at the earlier main2ea combination | 543/543 | [Final combination](final-combination/README.md), [TAP](final-combination/robot-gallery.tap) |
| Latest affected Code/Robot/catalog group: 24 completed files | 938 passed; 2 existing PicoBB skips | [Exact main2609 observation](final-combination/main-2609/README.md); the separate firmware-export file was interrupted and remains locally incomplete |
| Canonical supplier-record contracts at their recorded source combination | 65 tests and 5 suites passed | [Exact counts and inputs](../../receipts/2026-12-14-native-final-record-generation.json) |
| Peripheral fixtures, package/catalog and circuit corpus invariants | 28/28 | [Integration TAP](peripheral-integration.tap) |
| Final seating and electrical negative controls | 9/9 | [Final supplier seating TAP](final-combination/peripheral-seating.tap) |
| Skip/step census, claims and TODO accounting | 27/27 | [Contracts](pointer-contracts.tap), [independent audit](pointer-audit.json) |
| Actual assembled-GUI machine-settlement controls | 2/2 | [Browser mechanism and limits](cpc/README.md#asm-startup-and-machine-settlement-correction) |

The earlier 136/135-test native, 1,170/1,198/1,206-test source and 68/376-test Robot
observations remain in their original files. The 139-test native observation
identifies main `df76e896e4bda4259b6415da0cbbb113f048e8f4`; all 15 recorded
native inputs remain unchanged after the final combination through
`011d926798859e7f1363932ae05c0afdcb912e1c`. All 182 recorded ROM inputs and
the three matrix/HTTP sources also match in the [new comparison](final-combination/unchanged-inputs-011.json).
The [final combination](final-combination/README.md) records current suppliers
and their package-verification bounds. The earlier
[history/provenance record](history/README.md) includes all four full supplier
histories: 136 passes, no failures and one explicitly unexecuted optional STC
compiler case. Public-candidate history and selected hosted checks remain
separate landing requirements.

## Initial peripheral qualification and supplier ownership

The remaining 74HC165, 74HC595, seven-segment, TMP36/MCP3008 and matrix-keypad
benches now have accepted physical seats. Their original terminal partitions were
captured before editing and independently reconstructed from revision
`23e3af1143847b8b57452c57f1f15c784a6ae7c6`. The real Circuit loader and save/reopen
preserve those partitions and peripheral seats. Missing/invalid keypad carriers,
an added row short and either removed controller rail jumper fail the regression.

The keypad uses the explicit `keypad-ribbon-header8` adapter from
[Circuit UI PR #235](https://github.com/CrispStrobe/bw-circuit-ui/pull/235).
The narrow supplier is `e14d901fe8058b01e33a25c832c673b2516abcbc`; Board remains
`c584734bbe72fc962e8a089b7de97614262afad9`. The bare membrane remains unseatable.
Installed-content checks compared 13,937 Board files and 1,535 Circuit UI files
in each of the root and GUI package locations against immutable Git/npm payloads.
Both locations resolve one Board engine. Exact pins, unchanged dependency graphs,
MIT/MPL notices and source URLs are recorded in the
[adoption receipt](../../receipts/2026-12-14-native-app-peripheral-adoption.json).
The carrier owner landed through Circuit UI #235. Circuit UI #239 subsequently
combined that exact carrier with the original Pico 2 language-picker change.
The later final-combination receipt records the selected supplier and does not
change this earlier measurement.

## Repairs and hosted landing obligations

The CPC report transport uses framed diagnostics without changing report fields.
The ROM repair admits only the measured eight-pixel MOS cursor phase at INPUT LINE
and gives the exact 512-mark SKETCH file a finite 5,000-frame redraw allowance.
All other pixels, saved bytes and existing limits remain checked; a real-ROM infinite
loop still fails. Original failures, measurements and negative controls are retained.
The Robot fixture checks the existing guarded cleanup. The ASM verifier waits for
the actual project and machine-switch completion before selecting a language.

The complete local ASM journey reached the 6502 assembly request, but Chromium
rejected its certificate under the environment's HTTPS proxy. i8086 passed. No
certificate bypass or mocked assembler result was used. Require the complete final
CrispBASIC production job, including the ASM, profile-picker and matrix-UI commands
in the repaired step, alongside the selected Build, native Linux, Arcade and supplier
gates. The PR retains `ci:build` and `ci:arcade` selections.

The 19 new CI pointers name actual ROM, matrix and HTTP execution. Historical supplier
identities are kept in flat dated receipt JSON under the existing evidence-role rule;
later supplier updates must preserve the measured identities.
