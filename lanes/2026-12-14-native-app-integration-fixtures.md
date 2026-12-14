# Repair the remaining native app integration fixture drift

- Owner: Codex native application continuation.
- Branch and integration: `feat/native-app-contracts`, PR #2759; isolated checkout.
- Base: main `1dc80e79e377779cf73d4106a74bc9d3b0f8acdd`; failing integrated candidate `1dceb6cf8c60f2d45c6fef109083c0ebeda93be4`.
- Status: CLAIMED.
- Scope: repair the two stale simulation test adapters to supply the current complete physics snapshot shape, compare each compatibility audit Markdown report against its own JSON provenance, and qualify the six currently advertised micro:bit BASIC actions. These are integration fixture repairs; production simulation validation and audit change detection remain unchanged.
- Paths: `test/bw-sim-startup-diagnostic-session.test.mjs`, `test/bw-sim-measurement-publication.test.mjs`, `test/compat-audit.test.mjs`, `scripts/verify-matrix-ui.mjs`, focused existing route/census tests, `CI-POINTERS.md` only for actually executed matching cases, and this claim.
- Qualification: reproduce failures, preserve every diagnostic/disposal/publication assertion and exact route ordering, compare emitted audit content with its own immutable report, run affected tests and retain their real negative controls. Count skipped external-ROM tests honestly. Require fresh selected integration CI before #2759 can merge.
- Boundaries: physical bench seating, the supplier keypad footprint, external ROM availability and unsupported platform cells remain separate blockers. Never manufacture execution references or relax a gate to clear them.
