# Saved machine library and local floppy media

- Owner: Codex
- Status: Done
- Base: 41152e67a601260389baee0fe20e2e3a30d63e94
- Worktree: /tmp/bw-saved-machines.lchoQN/app
- Scope: bw-machines machine-store.js, machine-store-instance.js, local-floppy.js, their tracked mirrors, focused regression tests and workbench roadmap receipt.
- Qualification: 254 headless checks passed with the six transaction cases enabled through fake-indexeddb 6.2.5. The restored baseline failed all 28 new regression cases. A local floppy loaded through the shipping XT BIOS and executed its boot sector. The suite also checked XT and AT catalog media and the 386 Board handoff. Browser and hosted qualification remain pending.
