# Code console and debugger ownership

- Owner: Codex
- Worktree: isolated Code console integration checkout.
- Base: 14739e3b6e96a33ba44ce7624f3c31d37d6c6380
- Status: DONE
- Scope: Code console, debugger attachment, controller keyboard and Stop ownership across machine, profile and VM runtime replacement. Excludes compiler engines, native integration gates, and app packaging.

Code runs now track the VM runtime and selected route through worker startup, console publication, input, and debugger registration. Replacing the runtime transfers the Code lifecycle listeners and retires the old route. Console teardown releases its own resources and preserves a successor started during cleanup. CPCBasic uses the same ownership checks for Controller faces, frames and keys.

The headless suites cover 24 new regressions. Reusing the gallery fixture fix from PR #2759 also restores the existing example-selection tests on main.
