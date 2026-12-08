# Repair DOSBox and Media Lab machine import compatibility

Done locally. Codex Code and Media Lab session.
Worktree /tmp/bw-machine-import-batch.vL5Z0j/app. Main base 1a59b35fda79ac8b846806412636a358db52b85b.

Own the shared plain DOSBox config importer, Media Lab manifest conversion, repository import validation, tracked mirrors, and local activation regressions. Preserve the separate bounded DOS ZIP parser and its validation contract.

The DOSBox and manifest regressions and both CLI refusal cases failed before the change. The normal Machines route exercised a CR-only config, and the 8088, 80186 and 80286 routes each ran a guest that read its imported DOS companion file. A process-level CLI smoke imported a quoted DOSBox program and preserved its drive and CPU.

The targeted suites passed 282 checks, with four further passes for the forward HDD control and selected DOS execution checks. The full DOS language suite was stopped after roughly two minutes.
