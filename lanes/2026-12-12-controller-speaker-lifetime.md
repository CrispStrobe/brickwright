# Controller machine speaker lifetime

- Owner: Codex
- Status: Done
- Base: 179cd62d031dba5a24bc9222e573708bd5ac6085
- Worktree: /Users/christianstrobele/code/local/bw-speaker-lifetime.wUrYJY/app
- Scope: Machine audio speaker, tracked mirror, speaker tests and a B8 receipt.

- Verification: all 12 tests in `test/audio-speaker.test.mjs` passed. The previous implementation failed all four new scheduling and allocation cases.
- The headless Chromium probe on the VPS measured native Web Audio at the analyser and verified silent startup, playback, silence after Stop, and no further polls.
