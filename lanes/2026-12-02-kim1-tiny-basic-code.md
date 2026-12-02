# Tiny BASIC Total worksheet in Code

Owner: Codex Media Lab continuation. Status: DONE.
Base: 7c9d4d0fb3fac0d830341a1f4a758e3d11e1703b.
Worktree: /tmp/bw-kim-tiny-code.5bsGIt.
Scope: open the pinned Tiny BASIC listing from Machines in Code and run edited listings on the KIM-1 terminal. Includes targeted Code profile ownership, tests and tracked mirrors.

Machines opens the verified Total listing as an attached KIM-1 BASIC draft.
Code Run and the green flag stage the edited lines in a fresh guest, check its
LIST, and start RUN after Controller takes ownership.

Eleven focused tests cover the existing KIM-1 routes, successful handoff,
refused validation, external Stop and edit-then-revert during preparation.
A headless DOM check clicked the rendered Machines action and exercised the
production Code Run and green flag routes with the pinned guest. An edit
printed TOTAL49. A separate run accepted INPUT 8 and printed TOTAL56.
The browser regression has both cases and awaits hosted execution.
