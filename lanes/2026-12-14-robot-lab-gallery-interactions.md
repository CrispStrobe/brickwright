# Robot Lab gallery and lesson interactions

- Owner: Codex
- Worktree: isolated Robot Lab gallery integration checkout.
- Base: 11d194b36d68ef397b7e606090cf5a6ade3540bb
- Status: DONE
- Scope: Infinite-scroll gallery filters, focus restoration, artwork lifetime, and asynchronous lesson and selection interactions. Excludes catalogue content, simulator physics, native app gallery, and app packaging.
- Qualification: 656 headless checks passed across the broad run and reruns with the catalogue and CI fixtures materialized. Added 23 regressions, 22 of which failed against the previous components and loader. Adopted the existing gallery test audit annotation from PR #2759. Hosted CI and desktop build skipped.
