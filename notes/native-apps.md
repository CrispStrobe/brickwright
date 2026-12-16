# Native graphical applications, NES/Amiga and LLVM/WASM — notes

Detail for the `native-apps` lane. Open tasks with their definition of done are in
[PLAN.md](../PLAN.md); finished work is in [HISTORY.md](../HISTORY.md). The sections below
were moved here verbatim from the old PLAN.md and ROADMAP.md (ROADMAP.md was removed on
2026-12-15); they are context and evidence, and any status they state is as of their own date.

## Task detail (triage of 2026-12-15)

The fuller wording of the tasks that PLAN.md condenses, as extracted from the
sections below when PLAN.md and ROADMAP.md were restructured.

- Land integration PR #2759: add the five CrispLib breadboard fixtures (keypad needs upstream connector/footprint), fix external-ROM/compiled-matrix references and the zero-test Electron CPC census.
  *Done when:* #2759 is merged with fresh green selected integration CI on its final head (verify whether done).
- Deliver NES/Amiga P0 (docs/NES-AMIGA-ROADMAP.md): NROM/OCS machine and artifact contracts, TetaNES/vAmiga core audits, base-68000 bare image/minimal ROM, extended MOS pack, portable Arcade runtime split, shared debugger adapters.
  *Done when:* each P0 item (RETRO-00–04 and first NES/AMIGA tasks) meets its gate in docs/NES-AMIGA-ROADMAP.md, with no proprietary ROMs.
- NA-02: compare PXT typed-IR and project-model lowering, reuse SDL/runtime code, and prove one graphical AOT app beyond the admitted Arcade TypeScript subset.
  *Done when:* backend choice recorded in docs/NATIVE-APP-COMPILATION-ROADMAP.md and one graphical AOT app from Blocks/pseudocode runs as a native binary.
- NA-03/04/05: compiled profile semantics and scheduling, sprite/game APIs, versioned SDL host, then qualified Linux (platform floor, menu presentation), macOS and Windows packages per CPU.
  *Done when:* each NA-05a/b/c OS/CPU cell has a packaged binary passing its roadmap qualification on clean machines.
- NA-06/07/08/09: Android, iOS and graphical Wasm app hosts; adopt CrispBASIC compiled-app SDK (C graphics host, platform packages).
  *Done when:* each platform has actual lifecycle/device/browser evidence recorded and CrispBASIC SDK is consumed via a pinned supplier revision.
- NA-10/11: general Blocks/pseudocode/BASIC editor and CLI export returning runnable packages with source maps, plus corpus and release qualification.
  *Done when:* editor export produces the requested runnable package for non-Arcade sources and NA-11 corpus/release gates pass.
- Build separate browser packages for the Z80 and Xtensa CrispLLVM targets (LLVM-WASM-ROADMAP.md).
  *Done when:* Z80 and Xtensa packs load in the browser and pass their target-specific checks in docs/LLVM-WASM-ROADMAP.md.

<!-- moved verbatim from PLAN.md on 2026-12-15 -->
## NES and Amiga — scoped native guest roadmap, 14 December 2026

The [cross-project NES/Amiga roadmap](../docs/NES-AMIGA-ROADMAP.md) scopes RETRO-00–04, NES-01–07 and AMIGA-01–09 with exact owners, dependencies and measurable gates. All new guest tasks open. Reuse released LLVM-MOS, revived ACK 6502 and 68000/Musashi, CrispBASIC and CrispLogo C generation, existing SDL/Arcade AOT and Code source-stepper; do not redo them. P0: NROM/OCS machine and artifact contracts, TetaNES/vAmiga core audits, base-68000 bare image/minimal ROM, extend existing MOS pack, split portable Arcade runtime and add shared debugger adapters. Then qualify CrispLib services, compact BASIC/Logo and constrained Arcade guest output; HUNK/OS and expanded mappers/other languages separately. Scratch C backend stays NA-03d; modern NA/CBAPP packages remain independent. Original media only, no proprietary ROMs or silent license expansion. Supplier plans are linked from the shared roadmap.

<!-- moved verbatim from PLAN.md on 2026-12-15 -->
## Native graphical applications — 14 December 2026

The [native application compilation roadmap](../docs/NATIVE-APP-COMPILATION-ROADMAP.md)
scopes actual compiled app exports for macOS, Windows, Linux, Android, iOS and
web, with graphics, input, audio, resources and saved data. All NA tasks are
open at the parent level. The [first source/build contract](../docs/NATIVE-APP-CONTRACT.md)
implements the NA-00/01 snapshot and receipt foundation and the NA-10 CLI
validation path, with default PR source checks. A bounded Linux provider is
available below. Broader native lowering, SDL host integration and platform
qualification remain open. Existing MCU firmware,
JS/Python packages and interpreter bundles retain
their own support claims; none alone closes this new application goal.

| Tasks | Scoped delivery |
| --- | --- |
| NA-00/01 | Current authored-source/Blocks snapshot, strict loss diagnostics, application profiles and immutable build receipts |
| NA-02 | Compare PXT typed-IR and project-model lowering; reuse SDL/runtime code; prove one graphical AOT app |
| NA-03/04 | Compiled profile semantics and scheduling, sprite/game APIs, versioned SDL host |
| NA-05a/b/c | Linux, macOS and Windows binaries/packages, qualified per CPU |
| NA-06/07/08 | Android, iOS and graphical Wasm apps with actual lifecycle/device/browser evidence |
| NA-09 | Adopt the [CrispBASIC compiled-app SDK](https://github.com/CrispStrobe/CrispBASIC/blob/main/COMPILED-APP-ROADMAP.md), including its C graphics host and platform packages |
| NA-10/11 | Editor/CLI build providers returning real artifacts, source maps, corpus and release qualification |

Pseudocode can own the authored document; the current block graph remains the
shared converter representation. Derived C/BASIC/game models stay tied to that
source revision. SDL is the platform library, and Clang plus each target SDK
is the initial modern app toolchain; CrispLLVM graphics profiles and ACK
targets require their own qualification. **LGPL is accepted by the owner**;
record the actual dependency and distribution requirements rather than
replacing a suitable component solely because of that license.

Start with NA-00/01/02 and one Linux graphical AOT slice, then deliver the
desktop cells and mobile/web hosts independently. CrispBASIC supplier work
can proceed in parallel. Generated source projects are useful intermediate
exports; NA-10 completes only when it returns the requested runnable package.

The [experimental Linux package command](../docs/LINUX-AOT-PACKAGING.md) now
delivers a relocatable x86-64 ELF archive for the admitted Arcade TypeScript
subset, with source/runtime hashes and declared system SDL2 dependencies.
Its focused qualification executes the extracted binary without the original
build tree or development tools on PATH. The [experimental NA-10 CLI
provider](../docs/NATIVE-APP-LINUX-PROVIDER.md) now connects an explicitly admitted
authored JavaScript/Arcade snapshot to this builder through `brickwright app
build`, with shared receipts, statement maps, progress and cancellation.
Ordinary authored Arcade Code documents can now keep their reviewed editor
preferences, including either BASIC line-number setting, in that build input.
The actual editor save/reopen path and the public CLI-to-ELF replay share one
complete fixture. Preference-only edits keep the native program unchanged but
change the source/receipt identity; authored edits change native behavior.
Unknown modes and external assets still refuse. See the
[saved document milestone](../docs/NATIVE-APP-COMPILATION-ROADMAP.md#saved-editor-document-delivery--14-december-2026).
The [authored saved-project handoff](../docs/NATIVE-APP-COMPILATION-ROADMAP.md#authored-saved-project-delivery--14-december-2026)
also reads that selected Arcade document directly from a current `.sb3`.
The source receipt binds the original archive separately from executable
resources. The actual editor/GUI save routine supplies the native fixture;
relocated ELF checks distinguish unrelated saved media changes from authored
program edits. Other project surfaces and external runtime resources remain
explicitly outside this bounded adapter.
After relocation, `brickwright app desktop my-app --out launchers` checks
the delivery and generates a Linux desktop entry for its installed path.
The general Blocks/pseudocode/BASIC and editor export, qualified platform floor,
desktop menu presentation and other OS/CPU cells remain open under NA-05/10.

**14 December continuation.** The Linux executable, shared receipts and
desktop launcher have been rechecked, and the production editor now meets
its unchanged startup budget. Electron lesson rendering and offline project
replay also pass the supplementary browser check. [Integration PR #2759](https://github.com/CrispStrobe/brickwright/pull/2759)
remains unmerged: five CrispLib breadboard fixtures (including a keypad that
needs an upstream connector/footprint), remaining external-ROM/compiled-matrix
execution references and the zero-test Electron CPC census still block landing.
The preceding candidate passed hosted native packaging and compiled
Electron/6502 execution. The stale simulation/audit/matrix fixtures are repaired;
fresh selected integration CI is required on the resulting head.
The [continuation evidence](../docs/NATIVE-APP-COMPILATION-ROADMAP.md#integration-continuation--14-december-2026)
records those integration blockers and the open native platform cells.

<!-- moved verbatim from ROADMAP.md on 2026-12-15 -->
## Native graphical app programme

The [native application roadmap](../docs/NATIVE-APP-COMPILATION-ROADMAP.md) adds
NA-00 through NA-11 for ahead-of-time compiled Blocks/pseudocode applications
on macOS, Windows, Linux, Android, iOS and web. It records the current MakeCode
Thumb firmware compiler, the reusable PXT VM/SDL host and their different
execution models, the authored-document/current-graph boundary, and the
[CrispBASIC supplier tasks](https://github.com/CrispStrobe/CrispBASIC/blob/main/COMPILED-APP-ROADMAP.md).

First deliver current-source admission and build receipts, select the native
backend with a graphical Linux probe, then qualify the shared host and each
platform package. The editor/CLI must return actual runnable artifacts.
Clang and platform SDKs are the initial build providers; future CrispLLVM
graphical packs are separately scoped. LGPL is accepted for suitable
dependencies, with their actual distribution requirements recorded.

These are open AOT tasks. G3/G4 and J4–J6 below remain the separate
Python/JavaScript package tracks, sharing useful semantics and delivery tests.
An interpreter/VM or WebView package does not close a native-program AOT task.

<!-- moved verbatim from ROADMAP.md on 2026-12-15 -->
## LLVM/WASM compiler programme

See the [LLVM roadmap](../docs/LLVM-WASM-ROADMAP.md) for target-specific checks
and [CrispLLVM](https://github.com/CrispStrobe/CrispLLVM) for supplier builds.
The optional v0.4.0 pack covers freestanding WebAssembly, WASI, RV32,
STM32F103 and ATmega328P. The separate [LLVM-MOS 0.1.0 pack](../docs/COMPILER-WORKFLOWS.md#run-c-on-the-eater-w65c02)
targets the Eater W65C02. The [Z80 reference](https://github.com/CrispStrobe/CrispLLVM/blob/48205f55395781db45ad6d8fa37dd7f240ba590b/packs/z80/README.md)
runs on Linux and covers both the Z80 bench and CP/M 2.2. Z80 and Xtensa
still need separate browser packages.
