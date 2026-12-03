# xv6 filesystem and process CLI qualification

- Owner: Codex Media Lab continuation.
- Worktree: /private/tmp/bw-z80-6502-cli.uEiBcL
- Base: adcccad36bd27e37f47936bee080323226328e17
- Status: DONE — candidate
- Scope: Extend the existing xv6 CLI probe across COM1 process, shell and disk operations with save and reopen checks on the reviewed release. Changes limited to that verifier and qualification/roadmap docs.
- Verification: the two published xv6 disks booted on board pin `cac5b9e2fec38270aff6b43b05fdfe8c171d7636`. COM1 ran the fork/pipe lesson, piped shell output, created and listed a directory, wrote and read a file, and reopened the exported ATA slave in a fresh guest before reading and deleting the file there. The source bytes remained intact and the stopped runner refused export.
- All 54 focused Machines tests passed, including bad-image and cancelled-launch cases. The four Pico BASIC routes and Linux RISC-V also passed the CLI. The probe checks output separately from the echoed input because UART echo spacing can vary between timer slices.
