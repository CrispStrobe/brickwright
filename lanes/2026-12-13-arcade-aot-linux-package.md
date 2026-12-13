# Package the experimental Linux Arcade AOT application

- Owner: Codex Linux compiled application delivery task.
- Branch: `feat/arcade-aot-linux-package`; isolated checkout.
- Base: `175fe48372f4cfacb2776def5c0bf5653b900357`.
- Status: CLAIMED.
- Scope: a new package command and package helpers beside the existing Arcade
  Linux AOT probe, a separate package test and qualification script, a Linux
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
