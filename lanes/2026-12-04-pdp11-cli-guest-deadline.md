# UNIX V7 guest deadline in the CLI

- Owner: Codex Media Lab continuation.
- Worktree: /private/tmp/bw-z80-6502-cli.uEiBcL
- Base: 85bfc8255
- Status: DONE — candidate
- Scope: Reuse the production guest deadline in `scripts/verify-pdp11-gallery.mjs` and verify the hosted UNIX V7 kit with C, Pascal, Modula-2 and BASIC.

The hosted disk passed C, Pascal, Modula-2 and the C coordinates lesson.
ACK BASIC reached the former 45-second CLI deadline in that batch. The
unchanged BASIC source passed twice with the production guest deadline,
including through the updated CLI. Six local controls passed and a separate
production worker test booted the original RL02 image and handled Abort.
That test took 104 seconds on this Mac. No local browser was launched.
