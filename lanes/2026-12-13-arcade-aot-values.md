# Qualify Arcade AOT integer values and conditional control

- Owner: Codex.
- Base: e37e76de.
- Status: Qualified. See [the Arcade AOT probe and reproduction steps](../docs/ARCADE-LINUX-AOT-PROBE.md#integer-values-and-conditional-procedures).
- Scope: NA-03a in the Linux Arcade AOT probe. Extend the existing source lowerer and SDL witness with signed integer and Boolean values, typed procedure parameters, lexical locals, conditionals, arithmetic and authored diagnostics. Owns only the probe fixture, tooling, tests and decision follow-up. Excludes product settings, general Arcade SDK, and the application contract schema.
- Qualification: execute the same authored conditional game with pinned PXT and a compiled ELF, check each branch by pixels, reject type and capability errors at their source locations, and exercise numeric bounds without C overflow.
