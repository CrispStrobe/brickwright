# OpenSE BASIC 3.2.1 in Machines

Owner: Codex Media Lab continuation, branch feat/opense-basic-machines-dec6.
Checkout: /private/tmp/bw-opense-host.deNCid/app.
Base: 0fa0aa5d4. Status: DONE, candidate awaiting hosted qualification.

Scope: the OpenSE BASIC catalog row, pinned download, local ROM and optional TAP intake in
Machine Manager, the tracked component mirror, and focused tests. The
Steamboat Willie rows, Board pins, and the general machine runtime are separate.

Verification: 50 focused catalog and launch tests passed. The pinned app
Board booted the exact Debian ROM through the production machine runner.
Spectrum keyboard input printed 42, and the optional TAP ran in the same
session. The tracked Manager mirror matched and JSX parsed. Media proof:
[Media Lab #180](https://github.com/CrispStrobe/brickwright-media-lab/pull/180).

The hosted ROM and corresponding source are on Media Lab's
[commit-pinned media branch](https://github.com/CrispStrobe/brickwright-media-lab/tree/d748cf144b6c19a9817094d688b3c0f20e50f431/opense-basic).
The raw ROM returned a CORS header and matched the pinned SHA-256. A live
headless run fetched it through the Machines loader and passed it through
the production machine runner and the pinned Board's Spectrum target.
Keyboard input printed 42, then loaded, edited and reran the original TAP
lesson in the same Spectrum session. The 288×224 framebuffer rendered the
edited output. Tests cover the optional local override, bad checksum,
cancellation and restricted mode.
The expanded machine and Spectrum tests passed 107 checks. Three optional
hosted compiler checks were skipped.

Reconciled with main at 2d2599e62. Machines now rejects truncated TAP
blocks, invalid block lengths and bad checksums before handing the tape to
the emulator. The former loader accepted a truncated file in the new
regression. All 19 focused intake, Manager and media-handoff checks passed.
Both source-built tapes from Media Lab #182 passed through the production
Machines intake with the downloaded ROM, then ran through Spectrum
keyboard input on the pinned Board and produced the expected results.
