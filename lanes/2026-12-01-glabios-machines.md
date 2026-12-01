# GLaBIOS XT and MS-DOS in Machines

Owner: Codex Media Lab continuation. Status: IMPLEMENTED CANDIDATE.
Base: fd4f053f2e0d0795519ef1cfd515c023e9c93596. Isolated worktree: /tmp/bw-app-glabios-machines.SeKjWw.
Implementation branch: feat/glabios-machines.

Scope: the functional 8086 Machines row, pinned remote GLaBIOS and DOS media,
the optional XT BIOS slot in machine activation and the Controller boot handoff.
Qualify refusal for wrong ROM or disk bytes and actual keyboard and video through
the shared runner. Dependencies are Media Lab #102 and the landed bw-board #826.
Coordinate the shipping board pin with the xv6 adoption that owns that pin.

The rendered Machines dialog downloaded the pinned DOS manifest, floppy and
BIOS from their raw HTTPS endpoints. The production runner reached DOS
through clean POST, accepted commands and exported the guest-written file.
The entry respects the remote machine images setting. Focused controls
cover missing, corrupt and wrong-sized BIOS inputs and the Debug Panel
event handoff. The source mirror carries matching changes.

The shipping board and Media Lab publication still need their combined
qualification. The local run used the landed bw-board source directly.
