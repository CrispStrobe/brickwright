# Shared graphics and platform continuation — 2026-11-30

## Reconciled inputs

- Current `main`: `8af52a67524596802db824879ae67835430a4e64`, including merged
  array-reference work (#19) and the newer board catalog identity (#22).
- Pending scalar RETURN implementation (#20):
  `2de9f164755f9e283a6bef4bc0dbaef3fdca2905`, preserved as a merge parent.
- The public scalar RETURN evidence remains in #21 and its companion corpus
  in `CrispStrobe/bbcbasic` #7. No frozen source head was rewritten. The
  integration plan below accounts for the board-pin advance after #20's
  qualification started.
- No separate open graphics/platform implementation PR existed in the initial
  48-branch inventory. This continuation is public PR #23.

## Implementation

- Compile `COLOUR`/`COLOR` text-colour and palette forms with source-order
  evaluation, conversions before emission and exact byte narrowing.
- Add `bundleVDU` and `render` for finite raw-byte replay through existing
  full native/web SDL hosts. Embedded stream/reader identity receipts and
  existing notices remain available. The compiler's original BASIC program
  is not rerun in the viewer.
- Repair Windows native executable staging, binary standard streams,
  monotonic `TIME` and produced-PE validation. Add actual Windows x64 compiler
  execution against the independent pinned WASM interpreter. Select MinGW's
  long-double-aware stdio before headers for native extended numeric profiles.
- Use path-aware containment for native and web SDL packs, including Windows
  drive and UNC paths. Protect the original replay capture against canonical,
  symbolic-link and hard-link output aliases.
- Integrate the API, CLI, tests, example and explicit graphics/platform support
  documentation. Native macOS/Windows SDL ports and live compiler graphics
  queries remain separate work.

## Completed local qualification

The executable implementation was frozen and saved remotely at
`c6dd53b6408b7bd6821755894a86cdda241770e1`, tree
`5b74073d4ae6f1fa212f75e338aaf282c9dddbce`. Final review checkpoint
`0057cc3b295d9903e0203cd524b2751ffa380fa9`, tree
`a5a5b73d3f8276e4f4bb82c029a9c1bcd77258a5`, changes only two test option
objects to select `web` explicitly and clarifies native versus emulated SDL
hosts in the graphics document. All production inputs remain identical.
The source/export and portable-packaging suites were rerun at that checkpoint.
The exact commit used for every suite is recorded in
[qualification.json](qualification.json).

| Suite | Passed | Failed | Skipped | Raw result |
| --- | ---: | ---: | ---: | --- |
| Source/package and vendor export | 237 | 0 | 0 | [source-vendor.log](source-vendor.log) |
| Compiler | 225 | 0 | 34 | [compiler.log](compiler.log) |
| Compiler versus native interpreter | 562 | 0 | 0 | [native-parity.log](native-parity.log) |
| Compiler versus WASM interpreter | 516 | 0 | 0 | [wasm-parity.log](wasm-parity.log) |
| Full native SDL and replay | 18 | 0 | 0 | [sdl-native.log](sdl-native.log) |
| Full browser SDL and replay | 15 | 0 | 0 | [sdl-browser.log](sdl-browser.log) |
| Workflow selection/release policy | 11 | 0 | 0 | [workflows.log](workflows.log) |
| Portable packaging and Windows validation units | 17 | 0 | 0 | [portable-packaging.log](portable-packaging.log) |

Counts overlap and are not a unique-test total. The 34 compiler skips are
optional unavailable toolchains; they do not establish target execution.
The hosted expanded target gates must execute their applicable target suites.
The vendor export verified 572 files at the review checkpoint while retaining
the existing `.github/` and `tools/` exclusions.

The fresh browser execution compared 144 independently compiled output bytes
to full interpreter source execution and replayed them offline. All
640 × 512 RGBA pixels and fixed black/red/green/blue anchors matched. The
raster SHA-256 was
`b1113a1b0a01df2931e0653138c9669c25b2955153fed85306faa58006ab6b86`.
The hold test remained running after replay, accepted a key, and completed
without added output bytes. See [browser-execution.json](browser-execution.json).
The example also compiled, captured and packaged through both viewer targets;
native replay reproduced its captured bytes exactly.

## Runtime provenance and limits

These are fresh executions against reused, verified runtime artifacts, not
claims of fresh local runtime builds. The native interpreter is a core-only
build with `standardLibrariesComplete: false`; these compiler parity suites
do not require the standard library. The restricted WASM module and binary
hashes, nine local build-input hashes and six pinned upstream input hashes
were verified against its receipt and the pinned Git objects.

All 17 native SDL pack files matched their manifest. The archived `bbcsdl`
file initially had mode 0644 and direct execution failed with `EACCES`.
An isolated byte-identical copy was restored to mode 0755, as its manifest
requires; all 18 combined native SDL tests then passed. The original archive
was not changed.

The browser runtime was reused from an earlier saved full SDL bundle. All
19 runtime/notice files and all six current local build inputs matched the
original receipt; locked upstream source hashes also matched. This was a
fresh browser execution of a verified existing runtime, not a claimed fresh
runtime build. The full hosted SDL workflow rebuilds the selected source.
Local browser execution used Chromium 156.0.8078.79 with Playwright 1.58.0;
hosted CI installs the repository's pinned browser tooling. The recorded
raster hash is an observed result, not a universal cross-browser constant.

The runtime receipts and replay provenance accompany this record. No physical
board, display, keyboard, mouse or speaker qualification is claimed.

## Qualification and integration status

Local qualification is complete. Hosted qualification must use the final PR
head that contains this evidence, not an earlier implementation checkpoint.
The new Windows gate must compile nine fixtures and execute each resulting
PE twice on Windows x64, compare exact bytes with the pinned WASM oracle,
and run platform and packaging tests. Its configured existence is not a
passing Windows qualification.

There are 33 required executed job gates: runtime/compiler/source (13), ARM
CPU (2), full SDL (4), direct targets (13), and compact targets (1). First
obtain the final head's source/history/catalog checks on a non-label event;
the source job intentionally skips label events. Then apply `ci:targets`
(which selects both direct and compact targets), and `ci:full` last. Later
label events can cancel full workflows. Preserve the final exact-head run
identities and require actual successful jobs, not just successful workflow
containers with skipped jobs.

Main advanced through #22 after #20's qualification started. Equality of the
GPIO header alone does not establish equivalence of the updated dependency
pin: it also selects a RISC-V simulator. The qualified #23 candidate contains
both `8af52a67` and `2de9f164` as ancestors. After #20's original 32 selected
jobs and #23's 33 selected jobs are all green, normal-merge #23 with an
expected-head guard and a freshly verified merge candidate. This integrates
#20's implementation through ancestry without merging an unqualified
intermediate candidate. Confirm #20's indirect merge state and the actual
ancestry in remote main. Then integrate the already-qualified companion
corpus #7 and the evidence-only #21, checking their exact heads, current
candidate contents and applicable gates. Retarget #21 to main when needed;
its six validation files must preserve all implementation now on main.

Unexpected source, workflow, dependency or test changes require renewed
qualification. Evidence-only additions may retain executable qualification
after explicit input-equivalence verification. Never overwrite concurrent
main changes or rewrite the frozen predecessor branches.

The repository has `main` and no `master` branch. Its native GitHub auto-merge
setting was disabled at initial inspection. Integration must retain current
main, use the expected reviewed head and wait for all applicable checks.
Skipped conditional release jobs are not execution passes. Remote checks,
reviews and protections remain in force.
