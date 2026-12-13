# DOSBox and Media Lab machine import compatibility

- Owner: Codex
- Status: Done
- Base: 2e5a829b16e256b58414f87f2b2e39e215ef2306
- Worktree: /Users/christianstrobele/code/local/bw-media-imports.a5GkGC/app
- Scope: shared machine importer and its tracked mirror, DOSBox and Media Lab import tests and roadmap receipt. Preserve the separate bounded DOS ZIP validator.

- Verification: all 201 checks passed with the pinned Board source, including CLI import, Machine Manager launch, bounded DOS packages, ELKS and GLaBIOS. All ten new focused checks failed with the original importer.
- Live evidence: the Machines launch path ran a command-tail program on both real-mode DOS benches with the intended output and exit code. The imported A-drive image booted on the XT BIOS and wrote its CGA text marker.
