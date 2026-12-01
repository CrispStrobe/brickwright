# CP/M 2.2 Workbench in Machines

Owner: Codex Media Lab continuation. Status: DONE.
Worktree: isolated checkout on branch feat/cpm-workbench-catalog.
Base: 6286b1e92e8cd2ac38f7e019207dc921ea0d59b7.

Scope: the built-in CP/M Workbench catalog entry, its manifest selection,
and its Controller launch option in Machines. Keep the existing Sieve Code
action and the zForth, serial, and VDP routes intact. Qualify manifest
identity, media integrity, and shared-shell behavior headlessly.

The catalog and Controller launch contract passed the new focused test and
19 existing CP/M and Machines UI checks. The production catalog fetched the
reviewed manifest and its three hash-verified files, booted to A>, and ran
DIR, TYPE, HELLO and SIEVE through the shipped CP/M 2.2 ROMs. The wider
library suite's GW-BASIC test extraction failure also reproduced against
the base test. Leave hosted qualification and the Media Lab PR #111 as
landing gates.
