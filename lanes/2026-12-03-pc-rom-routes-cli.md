# PC ROM preset display and input checks

- Owner: Codex Media Lab continuation
- Worktree: /private/tmp/bw-z80-6502-cli.uEiBcL
- Base: 2ca789502af9b862ec95c870514ad36a20febd21
- Status: DONE
- Scope: Shared 8086 Machines preset configuration and CLI verification of the display, serial and keyboard ROM launches. Qualification documentation and the Machines media test fixture.
- Evidence: Ten production runner launches and 41 focused component and unit tests passed using bw-board `cac5b9e2fec38270aff6b43b05fdfe8c171d7636`. The CGA check rejected an intentionally wrong text attribute. The component test selected EGA and verified the ROM and display handoff.
