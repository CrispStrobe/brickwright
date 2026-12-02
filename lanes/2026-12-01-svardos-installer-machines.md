# SvarDOS installer in Machines

Owner: Codex Media Lab continuation. Status: READY FOR QUALIFICATION.
Canonical base: 9e4481b9b52c7ed4a50582f8cbe519dee77e07e5. Branch: feat/svardos-installer-machines.
Worktree: /tmp/bw-app-svardos-catalog.2BfUBw.

Scope: add a local SvarDOS stable 20250427 installer entry for the functional
386 AT. Accept the original publisher ZIP or original extracted floppy,
verify both digests, and test the Controller keyboard and saved floppy.
The catalog links to the publisher and Media Lab recipe. Leave installer
payloads, current dependency pins and unrelated machine routes untouched.

The focused catalog, media, and launch tests passed 59/59. The rendered
Machines dialog accepted the original ZIP, booted the language menu on
the pinned 386 AT, and reached the recovery prompt with Esc. Guest
commands showed SvarCOM 2025.1 and INSTALL.COM. A command created a file
on the floppy and a fresh generic 386 session read it back from the
captured image. The rendered check used React and JSDOM with the real
debug runner and board. Hosted qualification and desktop checks remain.
