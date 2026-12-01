# xv6 filesystem save and reopen

Owner: Codex Media Lab continuation. Status: DONE candidate.
Canonical base: cfeb03b718b15cd84b0d3d693c0292b4e6795ee4. Worktree: bw-app-xv6-machine.HcRfzF.
Continue the xv6 Machines lane on feat/xv6-machine.

Scope: the xv6 Machines optional local filesystem override, the owned debugger
handoff to the Controller terminal export, and focused live and unit tests.
Preserve existing terminal and media routes. Consume the qualified Board
snapshot API through the exact dependency pin.

Claim #1992 landed before source edits. In the rendered Node/JSDOM probe the
Machines row downloaded both stock disks, booted xv6 and wrote a file over COM1.
Clicking the actual Controller Save filesystem button produced the idle ATA
slave's 512,000-byte copy. The optional Machines picker reopened those bytes,
downloaded only the reviewed boot disk, and the fresh shell read the file back.
The runner also refused saving before the shell prompt and after disposal.
Seventy-three focused app tests passed. This probe uses the Board #824
candidate. The app pin update and exact-head hosted qualification are pending.

Board #824 merged at 85a8a1a0f9041c47e5e8bdc99f825377bd34696c. Re-ran the
rendered save/reopen with that exact checkout. All 79 focused app controls
passed, including the ROM's recorded source ancestry. The dependency locks,
static provenance, package notices and generated Board records were refreshed.
Hosted app qualification remains open.
