# Qualify the unchanged board engine for native application integration

- Owner: Codex native application integration continuation.
- Branch: `feat/native-app-contracts`; isolated continuation of PR #2759.
- Base: `0dbc64d1f739e3db8527596ea82c6d0c532accad`.
- Status: DONE — upstream CI and landing verified; selected Brickwright checks still required.
- Problem: bw-board pin `08957c5dfd4600eaf09ee92b8d096ea5b2dbe321` has no upstream CI run because its commit skips CI. The supplier's same-repository full PR workflow also skips its `test` job, so it cannot produce the complete single-run evidence required by Brickwright.
- Supplier boundary: coordinate the narrowly claimed bw-board CI correction so a full PR runs `test`, `vectors`, `corpus` and `vectors186` together. The successor must preserve all runtime/compiler source bytes of the current pin; only upstream claim, workflow and workflow-regression test changes are admitted. Review and qualify the exact successor before adoption.
- Consumer scope: officially derive the bw-board pin, root/GUI package specifications and locks, current generated engine inventory and ACK/CrispLib provenance that requires that exact pin. Preserve other supplier pins, historical receipts and runtime source. Update this claim and the integration PR evidence.
- Qualification: retain `scripts/verify-bw-board-ci.mjs` unchanged; require its full successful single-run upstream evidence, inspect the entire supplier diff, check installed package provenance and one engine resolution where dependencies are installed, regenerate current derived inventories with their existing tools, and run their focused checks plus the native app integration's relevant hosted checks.
- Coordination: this continues PR #2759's supplier evidence work. Other engine implementation and consumer UI lanes remain separately owned. Do not copy upstream source into Brickwright or waive a failing gate.

## Qualification

The qualified supplier is `c584734bbe72fc962e8a089b7de97614262afad9`, from
[bw-board PR #875](https://github.com/CrispStrobe/bw-board/pull/875). Its complete
diff from the previous pin contains only `ci.yml`, the full-PR workflow event
regression, and lane records. Runtime/compiler sources, package dependencies,
ROM source and binary inputs are unchanged. The required complete upstream run
is [49167366539](https://github.com/CrispStrobe/bw-board/actions/runs/49167366539);
the single run passed the required test, vectors, corpus and vectors186 jobs
and their substantive steps. The [upstream merge](https://github.com/CrispStrobe/bw-board/commit/feea22da0dc3da467647defa62ba48b929f57d0b)
preserves the tested revision as a parent.

The earlier [8899eb9d run](https://github.com/CrispStrobe/bw-board/actions/runs/49161913388)
failed an existing workflow source guard. The successor preserves its bare
condition spelling and passes the unchanged toolchain guard plus the new event
matrix (25/25). [Qualification PR #876](https://github.com/CrispStrobe/bw-board/pull/876)
targets the immutable prior-pin branch so the tested merge tree equals the
candidate even while independent upstream work conflicts in the lane record.

The guarded pin writer and canonical specification function derive the package
identities. Local Git preparation exceeded available memory, so npm's bundled
pacote streaming pack of the independently verified candidate payload supplies its
actual new archive integrity. All 13,937 archive members match the exact Git
blob bytes and executable modes, including the original package manifest.
Only the dependency specification, resolved commit and archive integrity change
in each lock. Offline npm lock-only reconciliation succeeds for root and GUI
and leaves both derived locks byte-identical. Other dependency locks stay fixed.

All 39 focused pin, provenance, census/matrix, BIOS ancestry, preset ROM and
ACK Circuit tests pass without skips. The existing generators regenerate the
current inventories, notices and ROM provenance; all five changed tracked
artifact pairs match. The BIOS source's actual revision and every ROM byte are
preserved. Census stable source fields are unchanged; local tool/fixture
availability records reflect this host's observation.

Post-reconciliation checks compare all 13,937 board and 1,532 Circuit UI payload
files and modes with their Git objects, and the UI resolves its sibling board.
The official Circuit UI installed-package verifier passes. The board verifier's
additional full repack exceeds local memory, so its unchanged hosted gate
remains required; this local record does not substitute a verdict for it.
