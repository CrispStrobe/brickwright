# Enforce the wired route when Machines opens a Circuit example

- Owner: Codex.
- Base: 4c03f69.
- Status: DONE.
- Scope: propagate the resolved wired requirement from Machines through the generic Circuit starter, reject absent wired boot routes, and exercise the handoff in focused tests. The 386DX supplier, solver selector and vendor pins are outside this claim.

Machines now passes its wired requirement through the Circuit starter. Missing circuits and unavailable wired ROM routes surface an error. CPU ROM launches using the wired boot callback wait for attachment. The focused Node run passed 35 checks, including native ROM fixtures, fallback, attachment, and cancellation. The application and overlay source mirrors match.
