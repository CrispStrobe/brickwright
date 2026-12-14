# Repair source-suite integration for native application contracts

- Owner: Codex native application contracts task.
- Branch: `feat/native-app-contracts`; isolated checkout.
- Base: `4974794`.
- Status: DONE; included in the native application contracts integration PR.
- Scope: two source-suite failures observed on PR #2759: the completed authored Pseudocode export helper bypasses the registered compiler entry point, and the current-main generated language/device table omits existing profile rows. Owns the helper import, focused art/export regression and current-pin generated matrix refresh.
- Coordination: the authored-pseudocode-game-export lane is DONE. The active TFT intake lane continues to own supplier pins, provenance and its future-pin reports; this repair changes no matrix declarations, generator, census, supplier or board pin. Reuse its generated current-pin rows where identical.
- Qualification: preserve actual SHAPE/COSTUME/BACKDROP vector SVG bytes through both standalone writers; run vector registration and matrix freshness checks, the NA contract suite and the hosted source suite. No skipped or weakened checks.

The helper now imports the existing registered compiler entry. A functional
regression preserves exact artwork bytes in source, web and pygame packages
without caller registration. The generated matrix adds only the nine rows
already declared by the current routes; its census, pin and existing rows are
unchanged. Independent review and the 11 focused export/registration/matrix
checks pass. PR #2759 carries the final hosted qualification.
