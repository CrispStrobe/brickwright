# CP/M 2.2 Workbench in Machines

Owner: Codex Media Lab continuation. Status: DONE.
Worktree: isolated checkout on branch feat/cpm-workbench-catalog.
Base: 6286b1e92e8cd2ac38f7e019207dc921ea0d59b7.

Scope: the built-in CP/M Workbench catalog entry, its manifest selection,
and its Controller launch option in Machines. Keep the existing Sieve Code
action and the zForth, serial, and VDP routes intact. Qualify manifest
identity, media integrity, and shared-shell behavior headlessly.

The catalog and Controller launch contract passed all 56 focused tests.
The production catalog downloaded the pinned manifest and three hash-verified
files, booted to A>, and ran DIR, TYPE, HELLO and SIEVE through the shipped
CP/M 2.2 ROMs. Media Lab PR #111 qualified and landed. The hosted CP/M
browser gate covers interactive keyboard input and output in Controller.
