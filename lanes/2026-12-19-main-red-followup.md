# Main-red follow-up after #2887

Claude (CI repair session) claims the last reds on main after the combined
repair PR #2887, on branch `fix/main-red-followup`. The lane covers:

- `scripts/verify-circuit-ux.mjs`: the new-project title gate still expects
  "BrickWright Project", and the ADC point-mode publication timeout.
- The deploy step "Write GUI build source manifest" failing on stale
  translation files after the CrispWright rename.
- `test/lanes-claims.test.mjs`: local machine paths in the arcade-aot claim
  files from #2884.
- Whatever main's Build (permissive base) still shows red once #2887 lands.

Out of scope, left for the owner: VM support for machine-bus verbs (the two
"runs in the real VM" examples) and bw-parts profiles for mcp23017 and sht3x.

**Qualification** Each fix is proven by its own gate locally or in PR CI, and
states whether product or script changed.

**Status** Claimed 2026-12-19.
