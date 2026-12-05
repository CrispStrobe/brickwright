# ACK Wasm release intake

- Owner: Codex Media Lab continuation.
- Worktree: /private/tmp/bw-supplier-intake.S4Aixf
- Base: a5dceb8cd3d7b6e58b3d3c1ba85c6c192bb035a0
- Status: DONE — candidate, hosted qualification pending
- Scope: advance the shipped ACK Wasm compiler to the verified 734ac299 release. Use the existing release importer and refresh its generated profiles, tracked mirrors, and package source assertion. Qualify compiler execution together with the separate Cowgol EM22 candidate before publication.

The supplier ZIP, manifest, and build receipt passed their SHA-256 checks.
The existing importer verified all 150 payloads. The consumer probe passed
39 tests covering compiler requests, real CP/M BASIC execution, and the
EM22 and EM44 Code paths. The two mixed C/EM tests produce `42` with the
new package and fail on both models with the preceding package.
