# OpenSE BASIC 3.2.1 in Machines

Owner: Codex Media Lab continuation, branch feat/opense-basic-machines-dec6.
Checkout: /private/tmp/bw-opense-intake.cd9Ttc/app.
Base: 0fa0aa5d4. Status: DONE, candidate awaiting hosted qualification.

Scope: the OpenSE BASIC catalog row, local ROM and optional TAP intake in
Machine Manager, the tracked component mirror, and focused tests. The
Steamboat Willie rows, Board pins, and the general machine runtime are separate.

Verification: 50 focused catalog and launch tests passed. The pinned app
Board booted the exact Debian ROM through the production machine runner.
Spectrum keyboard input printed 42, and the optional TAP ran in the same
session. The tracked Manager mirror matched and JSX parsed. Media proof:
[Media Lab #180](https://github.com/CrispStrobe/brickwright-media-lab/pull/180).
