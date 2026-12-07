# Reconcile CrispLib and Microtronic controls in the integration batch

Done. Codex Code and Media Lab session.
Worktree /tmp/bw-batch-crisplib-microtronic.9qfGhx/app. Main base e34cab796d1f4121ed62dba02afe9a11118ee77f. Integration batch base dbb31f90d13aa7626d9e9daa8f00188d388ee696.

Scope is the overlapping Circuit gallery, green flag routing and Code conversion controls when merging current main into #2250. Preserve the active Microtronic tab, CrispLib's wired run, and language-specific conversion availability.

All 39 focused catalog, Code handoff, conversion, and Microtronic checks
passed. Removing the active Microtronic guard made the new green-flag test
run the stale CrispLib source instead of Microtronic, as expected.
