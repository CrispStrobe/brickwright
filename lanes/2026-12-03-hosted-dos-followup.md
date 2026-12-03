# Direct DOS downloads and hosted guest interaction

- Owner: Codex Media Lab continuation
- Worktree: /tmp/bw-hosted-guest-routes.HQ7OyJ
- Base: 602ddad71b538f6444176b461311b7e8b4f136c7
- Status: DONE
- Scope: Continue #2129. Fix OpenGEM and DOjS verifiers and route five more existing browser proofs through the optional workflow with hosted media. Update matching route checks and documentation.

ALICE Pascal, TPASM and GrafX2 passed their hosted download and interactive
checks on the preceding head. OpenGEM reached its desktop, and DOjS loaded
the editor. This change uses an actual pointer-motion check for OpenGEM and
handles the Code toolbar overflow for DOjS. Five other existing verifiers now
exercise the in-app downloader. The 32 focused contract checks pass.
