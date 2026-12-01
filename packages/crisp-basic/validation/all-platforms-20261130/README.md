# Combined platform qualification — 2026-11-30

## Scope and reconciliation

This candidate combines the scalar `RETURN` implementation (PR #20), its unchanged historical evidence (PR #21), shared SDL/COLOUR and Windows native work (PR #23), and the main-branch board pin update (PR #24). All 54 observed branch tips were compared against the combined history: the remaining divergent branches contain historical validation evidence, not omitted implementation. Those remote branches remain preserved.

New work adds native ELF/Mach-O identity validation, shell-free Windows Emscripten invocation, persistent full qualification after source updates, macOS x64 and Windows ARM64 portable host coverage, a Windows WASM gate, and required RP2040 SRAM compilation/execution with retained evidence. The expected qualification inventory is 37 executed jobs across six workflows, covering all 34 declared compiler routes at their documented assurance level. See `PLATFORM-SUPPORT.md`, `COMPILATION-TARGETS.md`, and the workflow files for the exact support contracts.

## Observed local results

`local-qualification.json` binds each result to the revision actually tested and records file hashes. On Linux x64 with Node 24.22.3 and GCC 14.2.0:

| Check | Result | Revision |
| --- | --- | --- |
| Source suite | 254 passed, no failures or skips | `98da521` |
| Compiler suite | 255 passed, 36 optional toolchain/runtime skips, no failures | `98da521` |
| Combined workflow policy | 20 passed, no failures or skips | `562a1c1` |
| Vendor export | 590 files verified; source suite passed inside export | `98da521` |
| Native artifact tests | 15 passed, no failures or skips | `98da521` |
| Independent GCC formats | Four executable formats accepted and executed; shared library and object file rejected | `98da521` |

The native tests and source/compiler suites overlap. The vendor export repeats the source suite. These counts must not be summed into an inflated total.

The independent native probe exercised dynamic PIE, non-PIE, static, and static PIE ELF output produced by the actual GCC compiler. Its receipt includes compiler arguments, observed hashes, ABI results and process exit results. The archived probe differs from the executed copy only in its relative repository paths so it can be rerun here. The original temporary executable files are not included; their hashes are observations, not a reproducible-build promise.

Production compiler/toolchain inputs are unchanged between `98da521` and `562a1c1`. The intervening commits add the unchanged PR #21 evidence and the SRAM workflow/test-evidence instrumentation. The final workflow policy was executed after that composition.

## Hosted qualification remains a merge condition

At publication of this local record, the combined candidate has not completed its expanded hosted qualification. Local optional skips, historical green jobs, skipped workflows, queued jobs, and a green policy test do not establish platform execution. Every applicable job must succeed on the final candidate before the guarded merge.

The full matrix includes native and portable Linux/macOS/Windows hosts, restricted interpreter WASM, Windows-built WASM, ARM CPU emulation, SDL/offline bundles, direct SDK/Linux/WASM/RISC-V outputs, AVR boards, Pico firmware, RP2040 SRAM CPU execution, and compact targets. The SRAM gate requires its compiler and pinned CPU model and retains the actual ELF/BIN/images, original inputs, stdout, status, steps, stack observations and hashes.

Structural binary validation does not by itself establish operating-system deployment or peripheral behavior. Windows ARM64 coverage is the portable CLI route. Native SDL packaging remains limited to its documented Linux hosts; the offline web path covers the other hosts. Physical-board qualification and interactive graphics remain separate from emulator execution and finite VDU replay.

## Historical evidence chronology

The unmodified archive in `validation/compiler-return-parameters-20261130` records local qualification of `f5d7b4c52cfcd55d2e7b3b1c91e26eff976fecc6` and `2de9f164755f9e283a6bef4bc0dbaef3fdca2905`. Its statements about pending hosted work describe its original publication time. Its verifier still succeeds (123 regular files; archive SHA-256 `c7ea852171859d510ea4a665c46727a83c472b27add22a7935b555004a8c03c7`). Later changes are assessed separately on this combined candidate. Historical corpus counts remain attached to their original compiler revision.
