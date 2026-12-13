# Qualify the unchanged board engine for native application integration

- Owner: Codex native application integration continuation.
- Branch: `feat/native-app-contracts`; isolated continuation of PR #2759.
- Base: `0dbc64d1f739e3db8527596ea82c6d0c532accad`.
- Status: CLAIMED.
- Problem: bw-board pin `08957c5dfd4600eaf09ee92b8d096ea5b2dbe321` has no upstream CI run because its commit skips CI. The supplier's same-repository full PR workflow also skips its `test` job, so it cannot produce the complete single-run evidence required by Brickwright.
- Supplier boundary: coordinate the narrowly claimed bw-board CI correction so a full PR runs `test`, `vectors`, `corpus` and `vectors186` together. The successor must preserve all runtime/compiler source bytes of the current pin; only upstream claim, workflow and workflow-regression test changes are admitted. Review and qualify the exact successor before adoption.
- Consumer scope: officially derive the bw-board pin, root/GUI package specifications and locks, current generated engine inventory and ACK/CrispLib provenance that requires that exact pin. Preserve other supplier pins, historical receipts and runtime source. Update this claim and the integration PR evidence.
- Qualification: retain `scripts/verify-bw-board-ci.mjs` unchanged; require its full successful single-run upstream evidence, inspect the entire supplier diff, check installed package provenance and one engine resolution where dependencies are installed, regenerate current derived inventories with their existing tools, and run their focused checks plus the native app integration's relevant hosted checks.
- Coordination: this continues PR #2759's supplier evidence work. Other engine implementation and consumer UI lanes remain separately owned. Do not copy upstream source into Brickwright or waive a failing gate.
