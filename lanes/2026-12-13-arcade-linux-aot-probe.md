# Qualify a bounded Arcade Linux AOT probe

- Owner: Codex.
- Base: d06ac975.
- Status: DONE for the bounded Linux AOT probe and PXT reference comparison.
- Scope: NA-02 vertical probe for one admitted MakeCode Arcade listing. Reuse the pinned PXT compiler/simulator as a reference and compare it with direct lowering of a small authored subset to C and an SDL2 host. Owns the fixture, probe tools, focused tests and decision record. Excludes product wiring, source and build contract schema, general Arcade SDK coverage and supplier pins.
- Qualification: reproduce PXT simulation and firmware output when the pinned assets qualify; build and inspect a real Linux ELF, verify input, changed graphics and generated audio, and refuse operations outside the probe subset at their authored location.

The [decision record](../docs/ARCADE-LINUX-AOT-PROBE.md) records the verified
Linux ELF, four matching PXT frame hashes, queued audio, SAMD51 UF2 and the
unsupported-operation boundary. The CLI accepts an authored listing in the
same subset. The probed PXT VM/SDL compile reported `NO_BASE_HEX`; general
Arcade lowering, VM compatibility and platform packaging remain open.
