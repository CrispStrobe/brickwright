# GLaBIOS XT and MS-DOS in Machines

Owner: Codex Media Lab continuation. Status: IN PROGRESS.
Base: fd4f053f2e0d0795519ef1cfd515c023e9c93596. Isolated worktree: /tmp/bw-app-glabios-machines.SeKjWw.
Implementation branch: feat/glabios-machines.

Scope: the functional 8086 Machines row, pinned remote GLaBIOS and DOS media,
the optional XT BIOS slot in machine activation and the Controller boot handoff.
Qualify refusal for wrong ROM or disk bytes and actual keyboard and video through
the shared runner. Dependencies are Media Lab #102 and the landed bw-board #826.
Coordinate the shipping board pin with the xv6 adoption that owns that pin.
