# Current-main Code IDE intake

Owner: Codex. Status: DONE.
Base: 9837885b60ed1e1810060560468218bbb4d44551.
Worktree: /tmp/bw-reconcile-code-ide.9Yu9xa.
Scope: qualify #1984 on current main and preserve the existing micro:bit and media launch ownership at the integration boundary. No work on the separate #2085 draft.

This integration preserves the #1984 head. It keeps existing pending Code
cancel and micro:bit frame ownership alongside the shared IDE adapter. Loaded
Wasm routes have explicit artifact metadata, and the fixtures use the current
route registry and retired-frame rules.

All 174 focused tests passed, including CP1 loading, 386 disk lifecycle, IDE
route metadata, controller session replacement, Code toolbar, micro:bit
debugging and the new Media Lab routes. The hosted browser proof stays part
of the candidate's qualification.
