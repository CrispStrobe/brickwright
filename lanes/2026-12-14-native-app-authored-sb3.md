# Read the selected authored Arcade source from saved SB3 projects

- Owner: Codex native application continuation.
- Branch and integration: `feat/native-app-contracts`, PR #2759; isolated checkout.
- Base: main `1dc80e79e377779cf73d4106a74bc9d3b0f8acdd`; existing native provider `1dceb6cf8c60f2d45c6fef109083c0ebeda93be4`.
- Status: DONE — implemented and locally qualified; PR #2759 retains its independent integration gates.
- Scope: add an explicit authored SB3 source adapter for the current versioned Code document stored by the real project-bundle producer. Preserve the selected source, revision and complete generation preferences. Bind the original archive and consumed member identities separately from runtime assets; never substitute Blocks or a generated projection.
- Paths: `scripts/native-app.mjs`, a dedicated `scripts/native-app-archive.mjs` reader, the source contract under `overlay/scratch-gui/src/lib/bw-app/` and its tracked mirror, focused source/CLI/producer/native-provider tests and fixtures, the Linux package workflow and its source coverage, and the native application contract/provider/roadmap documentation.
- Qualification: exercise the real editor and SB3 bundle producer; preserve existing JSON/Blocks snapshot identities; verify exact source and archive bindings, explicit invalid/unsupported source refusals and destination preservation. Run saved SB3 through snapshot, describe, build, relocation and actual ELF frame/input/audio verification. Install only already locked JSZip/TypeScript inputs for hosted qualification.
- Boundaries: this is a bounded inline authored Arcade archive handoff. Other project surfaces, external resources, legacy bundles, editor build controls and additional platforms remain separately admitted. No provider resource refusal, source-authority check or integration gate is relaxed.

Qualification: **135/135** Linux lowering/package/provider tests and the full
**1,161/1,161** source suite pass, with zero skips. The latter includes 45 CLI
checks and 11 actual editor/GUI/project-save producer checks. Claim, tracked
mirror, audit and CI-census checks pass **31/31**, zero skips. The independently
installed workflow tools use exactly 14 packages from existing lock records;
offline installation and isolated JSZip/TypeScript resolution pass.

The saved fixture is 1,386 bytes, SHA-256
`eccf5b93ceba728cc4738c98c480e6967bd283904901e7f8c0d7f280a0ce3c96`.
The real producer reproduces it byte for byte, including its empty Controller.
The native consumer runs original, saved-context edit and authored edit after
relocation with an empty PATH. Context-only changes keep identical ELF bytes
and behavior while changing bound archive receipts; authored changes alter
movement and tone. The retained native artifact includes its actual input SB3.
Fresh hosted qualification remains required before integration can land.
