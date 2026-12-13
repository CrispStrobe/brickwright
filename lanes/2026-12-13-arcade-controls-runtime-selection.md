# Prepare only the runtime required by Arcade controls

- Owner: Codex native application integration task.
- Branch: `feat/native-app-contracts`; continuation of PR #2759.
- Base: `9e3f0d095894f657d7bb9ae06010af75a94bf9eb`.
- Status: CLAIMED.
- Failure: PXT Arcade controls run `49159117504`, job `151223557947`,
  stopped before its browser proof because an unrelated micro:bit firmware
  base returned HTTP 403 while the shared sync prepared every target.
- Scope: `scripts/sync-makecode-runtime.mjs`,
  `.github/workflows/arcade-controls.yml`, focused runtime selection and
  workflow tests, and this claim. Add explicit target/simulator-only selection
  for the Arcade controls preparation while preserving the default full sync
  and every existing tarball and firmware checksum check.
- Boundaries: retain the actual PXT mouse/touch/keyboard/restart proof and its
  pinned compiler/simulator bytes. No compiler semantics, supplier pins, shared
  app contracts, firmware identities, or platform qualification changes.
- Qualification: prove with local HTTP/cache fixtures that selected Arcade
  simulator preparation succeeds without unrelated MCU firmware downloads,
  default full preparation still refuses its required firmware HTTP failure,
  altered selected assets still fail checksum verification, and check mode
  validates the selected served files. Keep the existing default and strict
  firmware behaviors, and require the selected hosted controls proof.
