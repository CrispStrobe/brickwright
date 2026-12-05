# Independent package composition review

Reviewed 3 December 2026. Scope: strict locked-stage validation, output preservation, shared package namespaces, native entry descriptors, Linux/Windows descendant lifetime, macOS code/resource layout, and generic text-package compatibility. The root worktree changed during the review. `review-inputs.json` records its final reviewed file hashes and worktree status; the before/after records identify the exact tested source files. This report does not substitute a branch name or HEAD for the tested bytes.

## Findings and repairs

### 1. Nonboolean executable metadata produced an unusable accepted package

With a real `stageIDEResources` result, changing only `runtime.json`'s `files[bbcsdl].executable` from `true` to `"yes"` passed the stage validator's Boolean comparison. The writer used `=== true`, published the file with mode `0600`, and replaced a destination when `overwrite: true` was requested. The required runtime mode was `0700`. `malformed-executable-report.json` retains the direct observation and exact source hashes.

The repair rejects every present nonboolean executable field and requires the actual runtime's executable flag to be `true`. The new `tests/ide-bundle-integrity.test.mjs` stages the real locked upstream and native pack, verifies a valid control's original editor hash/filename/encoding/manifest metadata, then checks refusal with an existing output sentinel for executable values `"yes"`, `1`, `"false"`, `0`, and `null`; missing/extra inventory entries; modified/missing editor bytes; modified lock manifest; and a POSIX symlink to identical bytes. Refusal must preserve the sentinel byte for byte.

The corrected-upstream failing run recorded 8 passes and 4 failures (three accepted mutations plus the enclosing test). The earlier combined run also records an incorrect local upstream path; that setup failure is retained, not counted as a product defect.

### 2. Flattened macOS runtime files could occupy application-owned paths

An ordinary generic runtime file `crispbasic/entrypoint` was mapped to `Contents/Resources/crispbasic/entrypoint`, where the native launcher interprets it as the binary entry descriptor. The accepted generic application had no `metadata.programEntry`; `mac-namespace-report.json` records the resulting unwanted descriptor path. Runtime files `program/main.bas` and `bundle.json` also collided with the application's source/metadata after flattening.

The repair preserves ordinary generic runtime files below `Contents/Resources/runtime/`; only the actual runtime executable moves to `Contents/MacOS`, and `runtime/lib/*` maps to the SDL library location `Contents/Resources/lib/*`. Verified IDE packages retain the deliberate resource flattening and generated internal executable link. ZIP duplicate/path-prefix checks remain responsible for refusing collisions.

The new `tests/sdl-package-namespace.test.mjs` independently reads both x64 and ARM64 ZIP central directories. It covers the reserved descriptor, ordinary asset named `entrypoint`, application source and metadata, runtime libraries, and ordinary runtime example paths. Both architecture fixtures failed before the repair and pass after it.

The unchanged integrity/namespace tests passed **14 tests, zero failures, zero skips** against the fixed source hashes recorded in `after-test-hashes.json`. Local test commit: `8a22ea8b0e3cf817eccf3cde0dc55a028cf73032`.

### 3. Cleanup escalation missed the binary launcher's separate runtime group

The actual current Linux launcher was compiled with a tiny C runtime. The runtime's editor process exited with status 23; its descendant ignored SIGTERM and kept stdout open in a separate runtime process group. `stopOwnedProcess({grace:100, closeTimeout:100})` killed only the outer detached wrapper group, timed out waiting for streams, and left the descendant alive. The replay then explicitly killed only its observed fixture group. Its runtime also had a five-second alarm as a fallback bound.

The helper now captures PID/start-time identity, discovers PPid descendants through `/proc/*/stat`, and rechecks an observed member's identity before signaling a group. It discovers groups before termination and during the bounded grace period, covering cleanup before GUI selection and the uninstrumented second invocation. The GUI verifier additionally registers its independently verified runtime identity before event injection. Cleanup escalates nested groups before the wrapper. It reads no unrelated command lines or environments.

The two original leader-exit/TERM-resistance tests still pass. Two new separate-group cases cover automatic discovery and explicit registration; the latter also refuses a changed start time and an unrelated process. **4 tests passed, zero failures, zero skips.** The actual-launcher replay then returned editor status 23, closed its streams, and found no remaining descendant. Local repair commit: `382514b9264bd5d79072ca761e7eda370825b528`. Raw replay sources/results and `lifecycle-source-hashes.json` are included. The fixture uses a minimal C runtime, not BBCSDL; `/dev/shm` was used only for that fixture's executable scratch.

## Exact validation commands

Run from the regression worktree, with the reviewed fixed `bundle-ide.mjs` and `bundle-sdl.mjs` copied in for the first command:

```sh
CRISP_BASIC_SDL_RUNTIME_PACK=/tmp/crispbasic-idepack-8c57e779053b/.build/sdl/native/linux-x64/runtime \
CRISP_BASIC_UPSTREAM=/workspace/scratch/277b7cef9193/crispbasic/.build/BBCSDL \
node --test tests/ide-bundle-integrity.test.mjs tests/sdl-package-namespace.test.mjs

TMPDIR=/dev/shm/crispbasic-idepack-8c57-temp \
node --test tests/ide-process-lifecycle.test.mjs
```

The standalone before/after replay scripts contain their exact compiler invocation, unchanged native launcher path, archive entries, process topology, cleanup parameters, and owned-process cleanup. Their absolute paths identify this executor's original evidence location; the generated executable/archive inputs are deliberately omitted.

## Key source identities

Full hashes for all reviewed sources and tests appear in the JSON records. The repaired package source hashes used for 14/14 are:

| File | SHA-256 |
| --- | --- |
| `src/bundle-ide.mjs` | `ba3c762aac9f6f4ae3bdf21a4b9b14da3f52401a32f29fa3605c05cd746ababf` |
| `src/bundle-sdl.mjs` | `4348bbf876e2942f5c54e45d96640100755c48ff28a2d1374ad545f12241762b` |
| `src/sdl-app-zip.mjs` | `ad2495882616d59b2dd15b34b5e9346a3116983efd6aa553e6aa0025e47d9067` |

The unchanged native launcher used by both cleanup replays has SHA-256 `dfe3a9132fe13820ed63312bdfc4ad099f854d471f215f5dad4ce788b52f4561`. The repaired lifecycle helper is `ae6502b30ef708d09dc7dcf6ed2055e19c9d9b9f9514a0f6f92eb40932e4c91d`.

## Workflow selection review

The reviewed SDL workflow already selects the focused macOS ZIP/link, namespace, native descriptor, and actual-stage integrity tests in the desktop packaging step with `CRISPBASIC_REQUIRE_SDL_LAUNCHER_CC=1`. The Windows lifetime test runs in its own Windows-only step with the same required-compiler setting. Windows ARM64 inherits the explicitly installed compiler through `CC`. Both desktop builders acquire the upstream Git repository at the tests' default `.build/BBCSDL` path.

On macOS, the integrity test's valid control creates the real staged IDE archive and invokes the builder's codesign, ditto extraction, resource-seal and exact-payload verification. The dedicated native link test also relocates and executes a real compiled compatibility link and verifies that changing its target invalidates the seal. On Linux, the namespace tests inspect synthetic Mach-O archive fixtures for both architectures; native macOS execution remains the hosted gate's responsibility.

The selected Linux x64 CLI sequence stages, bundles, and runs the full packaged GUI verifier; its paths and SDL include directory match the build/install steps. Existing Linux native target environment variables select the correct pack for the ARM64/ARMv7 integrity tests, which do not execute the GUI. No new workflow job or matrix entry is needed for these checks.

Desktop integrity-control IDE archives are temporary. If a downloadable IDE archive is intended, the minimal further retention step is one desktop `stage:ide` / `bundle:ide --json` invocation and upload of its archive plus JSON receipt. The current desktop artifact list retains generic SDL samples and runtime/execution receipts.

## Limits

This review's executed evidence is Linux-only. The namespace fixtures and staging checks establish archive/metadata behavior; they do not establish native macOS or Windows SDLIDE interaction. Real macOS signing/relocation tests and native Windows job-object execution require their selected hosted runners. Developer ID signing, notarization, full native window-manager interaction, file-picker/debugger/add-in workflows, and independent BASIC-to-C compilation of the whole IDE remain separate qualifications. The Linux native pack used here retains its previously recorded local dependency qualification limits. Hosted current-head/current-main qualification and final GUI replay belong to the parent integration task.
