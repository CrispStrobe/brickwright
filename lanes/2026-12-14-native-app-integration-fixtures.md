# Repair the remaining native app integration fixture drift

- Owner: Codex native application continuation.
- Branch and integration: `feat/native-app-contracts`, PR #2759; isolated checkout.
- Base: main `1dc80e79e377779cf73d4106a74bc9d3b0f8acdd`; failing integrated candidate `1dceb6cf8c60f2d45c6fef109083c0ebeda93be4`.
- Status: DONE — scoped fixture repairs locally qualified; selected integrated CI remains required.
- Scope: repair the two stale simulation test adapters to supply the current complete physics snapshot shape, compare each compatibility audit Markdown report against its own JSON provenance, and qualify the six currently advertised micro:bit BASIC actions. These are integration fixture repairs; production simulation validation and audit change detection remain unchanged.
- Paths: `test/bw-sim-startup-diagnostic-session.test.mjs`, `test/bw-sim-measurement-publication.test.mjs`, `test/compat-audit.test.mjs`, `scripts/verify-matrix-ui.mjs`, focused existing route/census tests, `CI-POINTERS.md` only for actually executed matching cases, and this claim.
- Qualification: reproduce failures, preserve every diagnostic/disposal/publication assertion and exact route ordering, compare emitted audit content with its own immutable report, run affected tests and retain their real negative controls. Count skipped external-ROM tests honestly. Require fresh selected integration CI before #2759 can merge.
- Boundaries: physical bench seating, the supplier keypad footprint, external ROM availability and unsupported platform cells remain separate blockers. Never manufacture execution references or relax a gate to clear them.

## Scoped qualification

The two simulation fixture files reproduced five failures in ten tests on the
merged source before repair. They now pass all ten, preserving diagnostic
admission, redo, divergence and disposal checks. Their mock cores declare the
body and joint identities, and the disposal fixture supplies a finite timestamp
and complete pose/joint arrays. Production snapshot validation is unchanged.

The audit tests verify each complete Markdown metadata header against the JSON
from that same invocation, then compare the complete remaining body. Changing
any of the three endpoint-change flags is rejected for both output modes and
both exit-code cases (12 controls). Invocation provenance is preserved rather
than assumed identical across separately executed audits.

The matrix browser assertion retains exact ordered equality for all six
micro:bit BASIC routes, including both TFT actions. Executing that assertion's
actual predicate against the live source registry passed; dropping, duplicating,
reordering or changing the kind of a route failed in all 23 controls. The
script's syntax check passed. A built production editor is absent in this
checkout, so a new browser run is not claimed.

The seven-file focused run (the two repaired simulation fixtures, physics
resume, the full compatibility audit, device languages, language matrix and
skip census) reported **76 tests: 74 passed, zero failed, two skipped**. Both
skips are the audit's existing unsynced PXT compiler cases; no test condition or
assertion was relaxed.

Only the two Pico firmware suites gained execution pointers. Hosted
[job 151410292224](https://github.com/CrispStrobe/brickwright/actions/runs/49217171977/job/151410292224)
sets the SHA256-verified `PICOBB_UF2` and ran both exact files **70/70, zero
skips**, on PR merge `05c827793aae2675104cbd46b4af50a5d6946a32`. The files,
workflow and firmware lock are unchanged from that tested candidate. The
other external-ROM and compiled-matrix omissions remain unresolved; the seven
ELKJS capacity cases skipped in the CPC job were not credited as executed.
