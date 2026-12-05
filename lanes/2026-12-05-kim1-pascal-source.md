# Stage and run editor source in the KIM-1 Pascal-M guest

Owner: Media Lab integration, branch `feat/kim-pascal-source-dec5`.
Worktree: `/private/tmp/bw-pascal-source.O21lpq/app`.
Base: `a96553b908` (Brickwright #2344). Status: active.

Own the Pascal-M source startup in `kim1-cpm65.js`, the associated KIM
messages, the Media Lab source staging pin under `cpm65-media/`, and focused
tests. Exclude the Code editor, language matrix, and GUI handoff. Test fresh
working disks, guest diagnostics, and refusal to export a failed build.
