# Reconcile live consumers of the wired TFT supplier pins

- Owner: Codex
- Worktree: isolated sparse checkout
- Status: Done
- Base: 837fd36cc1ed6a03c926a9d63bf3abdc37becc0b
- Scope: Regenerate current-pin capability reports, package notices and static provenance after the TFT merge. Excludes the standalone GUI lock and Controller code owned by the micro:bit Controller lane. Supplier pins and sealed historical receipts stay unchanged.

- Evidence: 32 focused report and provenance tests passed. The pinned 8086
  emulator assembled and ran six lesson programs through the Code assembly
  route, and the pinned ST7735R model and nine firmware tests passed. Verified
  seven unchanged 8086 demo ROMs, 24 CrispLib assets, 11 STC firmware assets
  and the source archive member bytes. The local census records which optional
  oracles were present during regeneration.
