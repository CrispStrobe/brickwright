# Pico Logo RP2040 Machines downloads

- Owner: Codex Media Lab continuation.
- Worktree: /private/tmp/bw-logo-release.xBv6lB/gui
- Base: f2b4bd74e144140a2d13cd6c93a44fc0dcc1cdb8
- Status: DONE in candidate
- Scope: add two pinned Pico Logo firmware rows to the RP2040 portion of the Machines download catalog, with their own source link and launch tests. No changes to the CHIP-8 or generic catalog controls under #2250. Media, linked-runtime notices, and downstream proof are sourced from Brickwright Media Lab.

The immutable [firmware publication](https://github.com/CrispStrobe/brickwright-media-lab/tree/bae864d590e2eced4c274396365dca9ef1a3c725/projects/pico-logo-rp2040)
provides both images, checksums and runtime notices. Both downloads matched the
rebuilt images. The headless catalog and launch path passed Hello and four
interactive Parcel transcripts. The local catalog suite passed all 51 tests.
The existing hosted firmware-library gate now exercises both Controller rows,
including four Parcel answers and full screen. Hosted qualification is pending.
