# CHIP-8 offline player download

- Owner: Codex Media Lab continuation
- Worktree: /private/tmp/bw-z80-6502-cli.uEiBcL
- Base: 77bd380b268ed9169ff9c40a310d6682278ac0f7
- Status: DONE
- Scope: Expose the reviewed MIT Pulse Panel offline player under CHIP-8 in Machines, using an immutable download with exact byte verification and focused tests.
- Evidence: All 74 focused Machines tests passed. A live request downloaded the pinned 50,465-byte HTML file and passed the exact bytes into the Save handler stub. The tests reject a changed byte and an incorrect length and cancel a pending download when Machines closes. Floppy Bird, ImgEdit, SQLite and EDR-DOS AT passed the production CLI checks. The action exports the self-contained player. The Controller runtime remains open.
