# Launch Relay Room on the FreeDOS XT from Machines

Owner: Codex Media Lab continuation. Status: DONE candidate.
Base: a9b0b99e6dfb2db9959122a0c50347895366aef8. Isolated worktree: /tmp/bw-app-relay-room.Dchlv5.
Implementation branch: feat/relay-room-machines.

Scope: the Relay Room Machines row, its local Frotz ZIP and optional local
lesson override, the pinned Media Lab lesson download, and focused UI and
runtime verification. Reuse the shipped XT boot and Controller video path.

Claim #2038 landed first. The exact Media Lab ZIP includes the editable
source, story and both notices. The distributor's Frotz ZIP is supplied
locally. All 72 focused and fetch-pinning tests passed. The two existing
MINIX and Corsham census omissions use the same rows as the shared pin.

Rendered Machines checks on the current main base fetched only the FreeDOS
and lesson URLs in the automatic case. The restricted case used three local
files. The two disks contained identical file contents and startup commands.
Both corrupted ZIPs were refused. DOS Frotz saved the puzzle and a fresh XT
restored it from the exported Quetzal file. The focused Machines tests also
passed. Media Lab #106 and #107 merged.

The catalog now pins Media Lab #115, which records the exact DOS Frotz
publisher archive and source provenance. The lesson ZIP has the same SHA-256.
