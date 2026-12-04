# MINIX native C disk persistence

- Owner: Codex Media Lab continuation.
- Worktree: /private/tmp/bw-z80-6502-cli.uEiBcL
- Base: fe58acbbc
- Status: DONE — reproduction candidate
- Scope: Extend the browser-free native MINIX compiler check to snapshot a flushed boot disk, reopen the copy, and verify a previously compiled program. Document the CLI evidence and the remaining Controller work.

The pristine archive and prepared disk continued to compile and exit with 42
and 48. The opt-in persistence case reached `sync` and timed out twice. The
observed final ATA write completed both sectors, signalled IRQ and returned
status `0x50` with no ATA error. Headless QEMU reproduced the stall on the
full publisher disk. In fresh QEMU control boots from the same disk, `sync`
returned after login and after writing the source before compilation.
Additional boots showed timing sensitivity before the flush: one did not
reach login within 25 seconds, and a separate build in `/tmp` did not
return from `cc` within 60 seconds. Those runs do not establish which
guest operation causes the post-build stall. Persistence stays open. MINIX 1.7 and ELKS
DeSmet saved-floppy checks passed, and all 25 focused tests passed. No local
browser was launched.
