# Repair the native candidate's source and editor lifecycle gates

- Owner: Codex.
- Worktree: isolated app checkout.
- Base: native PR #2759 at `e9496d360` and current main.
- Status: Claimed.
- Scope: reproduce the fetch-census and four Node fixture failures in runs 49276276666 and 49276276704. Record the historical compiler URL in the existing source-link census and make the Code/CrispBASIC and Controller fixtures execute the current production lifecycle and ownership checks. Keep the production app, both supplier pins, runner triggers, and published native and wired acceptance heads intact.
