# Clear an outgoing machine frame from saved VGA widgets

- Owner: Codex
- Status: Done
- Base: 1c8e2db4e9d852596289c2cc52b9e4887e6d924b
- Worktree: /Users/christianstrobele/code/local/bw-vga-detach.LYZENS/app
- Scope: Machine video mirror and its tracked mirror, video tests, and roadmap B3 receipt.

- Verification: 103 Machine Manager and video mirror tests passed with no skips on the VPS against the pinned Board package. Two stop and switch regressions failed on the original mirror.
- Guest proof: the actual 8086 CGA and VGA demo ROMs drew distinct pictures. The same saved monitor blanked during the handoff and on Stop, preserving widget identity and layout.
