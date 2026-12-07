# Open local Pascal-M on the KIM-1 direct-SPI machine

Owner: Media Lab integration, branch `feat/kim-pascal-machines-dec5`.
Worktree: `/private/tmp/bw-kim-pascal-ui.x3iJ5S/app`.
Base: `3ecf17795`. Status: done in the candidate. Hosted qualification pending.

Own the KIM-1 CP/M-65 local archive admission, its Machines action and
terminal startup, the associated KIM strings and focused tests, and the
tracked Machine Manager mirror. Use the existing SPI machine and Controller
terminal with the publisher archive or a generated local compact ZIP.

Machines accepts the pinned publisher SPI ZIP or the local compact Pascal-M
recipe from Media Lab #142. Controller compiles and runs the publisher's
HELLO.PAS and can save the working disk. A local headless run used
bw-board `b63701e58f47b949503a0779eb8453bab3262c91`, produced the expected
output, exported the raw image and ran the compiled object after reopening.
All 13 focused source and media tests passed. The JSX parsed and matched the
tracked mirror. The browser case was added to the existing Machines verifier.

The follow-up on `feat/kim-pascal-hosted-dec5` adds a download-and-run action
to the same Machines route. It awaits Media Lab #142 and Brickwright #2330.
The draft pins the licensed bundle's revision, size and digest. A live
headless run fetched it through the production loader with the browser CORS
header, compiled and ran HELLO.PAS, and ran its saved object after a cold
reopen. An explicit local choice worked offline. All 16 focused tests passed.
