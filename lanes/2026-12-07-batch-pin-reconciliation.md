# Reconcile the integration batch with the W65C22 board pin

Done. Codex Code and Media Lab session.
Worktree /tmp/bw-batch-pin-merge.hAt2sJ/app. Main base 9cc0be38ae8d2b993f17d0af51d8e13c7ccfdf37. Integration batch base 47b1190c4c3ef27b75ac69b7b25f3fa2452f93fe.

Scope is the overlapping lines of vendor-pins.json in the #2250 merge with main. Preserve the existing pins from each side and verify the resulting package references and terminal and pane tests. No new supplier pin or workflow changes.

The merge retains main’s bw-board pin d3143a8a and the batch’s sb3-creator
pin 485133f0 and CrispBASIC pin 8a29a234. All 55 focused package identity,
pane, and terminal checks passed before hosted qualification.
