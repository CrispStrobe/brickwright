# Robot Lab frame and replay ownership

- Owner: Codex
- Worktree: isolated Robot Lab replay integration checkout.
- Base: 012dd4ed758aca5f64ae9af1e596c9d936b4c95c
- Status: DONE
- Scope: Frame-loop ownership, replay timeline and seek events, and current-scene readings and measurement publication. Excludes recording file formats, physics math, and app packaging.
- Qualification: 708 headless Node tests passed serially. Added 25 cases, 24 of which failed against the previous frame and telemetry code. Adopted the worker publication fixture from PR #2759. The independent wall-clock control case timed out in the first wider run. Hosted CI and desktop build skipped.
