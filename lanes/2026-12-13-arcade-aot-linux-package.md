# Package the experimental Linux Arcade AOT application

- Owner: Codex Linux compiled application delivery task.
- Branch: `feat/arcade-aot-linux-package`; isolated checkout.
- Base: `175fe48372f4cfacb2776def5c0bf5653b900357`.
- Status: DONE for the experimental package implementation; integration
  qualification and the full NA-05a platform contract remain open.
- Scope: a new package command and package helpers beside the existing Arcade
  Linux AOT probe, a separate package test and focused qualification workflow, a Linux
  package guide, and the NA-05a roadmap checkpoint. Bind the input, generated C,
  host sources, ELF and declared system libraries to a relocatable archive.
- Coordination: the active sprite-overlap-events lane owns existing lowering,
  host behavior, fixtures, probe tests and the probe guide. This lane does not
  modify those files. PR #2759 owns the common native source/build contracts;
  this experimental raw TypeScript package does not change their schemas.
- Boundaries: no supplier pin changes, vendored code, new language semantics,
  editor controls or unqualified native-platform claims. SDL2 and its platform
  libraries are declared system dependencies, not silently bundled libraries.
- Qualification: build and relocate actual ELF packages, compare deterministic
  frames/input/audio for original and edited source, run without development
  tools on PATH, verify archive bytes and executable modes, and refuse corrupt
  receipts/artifacts, unsupported source, missing dependencies and wrong CPUs.

After merging current main through `015ea16c` into the native application
integration branch, all 106 focused lowering, package, source, descriptor,
artifact and public CLI tests passed without skips. The delivered original and
edited ELFs ran with empty PATH outside their authoring/build directories;
all full-frame pixels and tone/input observations matched independent anchors.
Rebuilds produced identical archives. The tests also rejected stale cached
compiler code, missing transitive dependencies, false GLIBC summaries, altered
payloads, wrong architectures and competing publication. Archive creation
ignores ambient tar options and checks the actual tar inventory before publishing.

The focused `Linux Arcade AOT package` workflow records its own execution
receipt and publishes the tested archive. Local evidence uses native x86-64,
GCC 14.2.0 and SDL 2.32.4 with dummy video/audio drivers; it makes no physical
display, speaker, AArch64 or full distribution compatibility claim. The shared
contracts and this independent provider are collected in PR #2759, whose
existing upstream board evidence gate remains required before landing.
