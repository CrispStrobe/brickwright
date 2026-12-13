# Qualify a bounded Arcade Linux AOT probe

- Owner: Codex.
- Base: d06ac975.
- Status: Active.
- Scope: NA-02 vertical probe for one admitted MakeCode Arcade listing. Reuse the pinned PXT compiler/simulator as a reference and compare it with direct lowering of a small authored subset to C and an SDL2 host. Owns the fixture, probe tools, focused tests and decision record. Excludes product wiring, source and build contract schema, general Arcade SDK coverage and supplier pins.
- Qualification: reproduce PXT simulation and firmware output when the pinned assets qualify; build and inspect a real Linux ELF, verify input, changed graphics and generated audio, and refuse operations outside the probe subset at their authored location.
