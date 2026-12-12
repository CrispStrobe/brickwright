# Per-example Instruments preference

Owner: Codex.
Base: 36d45fac3a.
Worktree: isolated sparse checkout on PortableSSD.
Scope: Circuit and Code gallery handoffs, the exact Circuit UI dependency adoption, and the reviewed example catalog opt-in. Track the policy and KIM-1 regression under E1.
Status: implementation qualified on the VPS and published for Brickwright landing.

The catalog uses the optional boolean `openInstruments`. The two gallery
entry points pass the preference only with the admitted circuit. The
designer applies it once on successful load. Importing an ordinary circuit
collapses the panel unless a debugger lives there. Run and SIM keep the
current panel state. Direct trainer selection keeps the existing behavior.

Supplier candidates are [Circuit UI #227](https://github.com/CrispStrobe/bw-circuit-ui/pull/227)
and [catalog #303](https://github.com/CrispStrobe/sb3-creator/pull/303).
The initial catalog opt-in is the RC scope lesson. The KIM-1 gallery keeps
Controller for its front panel. The app wiring has two focused checks.
The product rollout needs the landed supplier pins and a combined gallery check.

Follow-up: catalog #303 landed at `20fc14350`. Its complete diff from the
previous supplier pin is the RC scope index entry, which this branch adopts.
Circuit UI #227 at `1c04ff9` repairs the CARDIAC verifier's wait for the
actual loaded circuit and verifies KIM-1 against the Board commit declared
in package.json. The VPS passed 9 CARDIAC and 17 KIM-1 browser assertions
and verified the checked-out Board against the installed package. The 14
workflow pin checks and 8 Instruments behavior checks also passed. The
automatic Circuit UI checks and the combined Brickwright browser proof
remain pending.

Follow-up: [Circuit UI #227](https://github.com/CrispStrobe/bw-circuit-ui/pull/227)
landed at `eeec0b888` after both automatic checks passed. Brickwright pins the
tested source commit `075bc1d5235a4501b71ca39571555c37ecf04a13`, whose tree
matches that merge. The VPS production build from the integration branch
`432191a15` used that same Circuit UI source. The gallery proof loaded the
RC scope lesson, checked that Instruments opened, loaded an ordinary LED
lesson and checked that Instruments collapsed, then checked manual collapse.
Later main changes to the CrispBASIC run path were folded into the landing
branch after that build.
