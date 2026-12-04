# Bootable guest CLI checks

- Owner: Codex Media Lab continuation
- Worktree: /tmp/bw-machine-boot-cli.3L657E
- Base: 862160cd9ceb3b5c4495c516c1ad56095b56e448
- Status: DONE — candidate
- Scope: Extend the boot CLI across PC/XT and 386 for Berkeley Logo, Sopwith, Floppy Bird, MikeOS and MikeOS BASIC. Documentation and current qualification only.
- Focused verification: five real guests passed on bw-board `cac5b9e2fec38270aff6b43b05fdfe8c171d7636`, plus 37 media, Logo source and workflow tests. Sending a 44-unit Logo program made the original 45-unit check fail after CGA rendered the square. Sopwith then still passed and the process returned 1.
- Related hosted evidence: [OpenGEM VGA repair](https://github.com/CrispStrobe/brickwright/actions/runs/47045046048) on the same board pin. The CLI starts the pinned emulator and does not launch a browser.
