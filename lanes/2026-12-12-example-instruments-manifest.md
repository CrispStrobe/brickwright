# Per-example Instruments preference

Owner: Codex.
Base: 36d45fac3a.
Worktree: isolated sparse checkout on PortableSSD.
Scope: Circuit and Code gallery handoffs, the exact Circuit UI dependency adoption, and the reviewed example catalog opt-in. Track the policy and KIM-1 regression under E1.
Status: active.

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
