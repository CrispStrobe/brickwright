# uHex desktop downloads on XT and AT

- Status: DONE in this candidate
- Owner: Codex Media Lab session.
- Base: aecc54f34cc3cce17774e8427da06b056960fe35.
- Worktree: /tmp/bw-uhex-download.ZDMOhc.
- Scope: uHex-only DOS download registry and desktop allowlist, focused tests, fetch census and Media Lab roadmap. Reuse the two FreeDOS floppies and the original publisher ZIP.

All 74 focused tests passed. A rendered desktop Machines check exercised both
empty file forms with an IPC test bridge returning the real publisher and
Media Lab bytes. Each pinned guest edited a byte, saved it and reopened it
after reboot from the exported floppy. Installed desktop verification remains
open. The publisher does not send CORS headers, so browsers keep local ZIP
selection and automatic boot media.
