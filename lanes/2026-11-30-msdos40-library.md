# MS-DOS 4.00 in Machines

Owner: Codex Media Lab continuation. Status: DONE in this candidate.
Base: `a507560bf3e0a3a19f4c2b30de7f71a2e46df739`.
Claim: `2e9dc64d2`. Implementation branch: `feat/msdos40-library`.

The two functional Machines entries use Media Lab's published PC/XT and AT
floppies at `c819ba42ecbcddf5fdd5be1f90bdd16c1439b3d4` and link their MIT
notice. The existing policy and checksum checks apply. Local media is optional
when downloads are available. The board pin stays at the current app pin.

All 36 machine-library launch tests passed. A Node guest proof fetched both
Production URLs, booted through Brickwright's runner, obtained Controller
video, ran DOS commands, captured the floppy and read the written file after
a fresh boot. No browser was launched. The broader fetch census still reports
the upstream branch's existing Cowgol Emscripten notice entry.
