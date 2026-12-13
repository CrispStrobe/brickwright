# Keep Spectrum ROMs, tapes and snapshots with their original file selection

- Owner: Codex
- Status: Done
- Base: 64ce167741bfd24452be685626b570b8bbdc2d27
- Worktree: isolated sparse checkout
- Scope: local Spectrum and OpenSE media intake, shared binary file checks and preserved tape and snapshot suffixes, focused tests and roadmap. Excludes activation, boot group cancellation, and Controller input.

- Evidence: All 11 new regression cases failed on the previous tree and
  all 76 focused VPS tests passed with no skips. Both Spectrum models loaded
  their tape and painted a frame. The tests reopened SNA and Z80 snapshots
  and ran Controller input against the checksum-pinned OpenSE BASIC ROM.
