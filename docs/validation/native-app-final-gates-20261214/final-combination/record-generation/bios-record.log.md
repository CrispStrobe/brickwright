# BIOS source-history observation — 2026-12-14

This successful canonical BIOS record invocation exited 0 against selected Board `af38f0f266724f9b13e557e9f12afa7bafdeb387`. It identifies `a7921f68fb21aeebd2a8cc8bee2b57b51d5ea77e` as the original ancestor that last changed `rom/bios.asm`, with no intervening edits to that source before the selected Board pin. That source-history identity is a historical producer observation, not a replacement consumer pin. The output also records that the ROM was not touched. Both identities remain visible in the exact captured output below.

## Capture and publication identities

- Original captured file: `bios-record.log`.
- Original payload: 961 bytes; SHA-256 `ed88b3bcea0a139c637d51934c8a42183c09591b1b404098b45bf4d8ecfdc079`.
- Former path-normalized attachment: `docs/validation/native-app-final-gates-20261214/final-combination/record-generation/bios-record.log`; 760 bytes; SHA-256 `ccaa0839e238d0862a4e700d229b1a83c7994b4bc481ca71e42a67c19bd1d1b2`.

The fenced payload below is the original observation byte for byte, including its original paths, identities, status and trailing newline. The earlier published attachment replaced machine paths only; its separate hash is retained for traceability. The wrapper has its own `publishedSha256` in `docs/receipts/2026-12-14-native-final-record-generation.json`; that value does not replace the original measurement hash.

This dated narrative uses the existing `docs/**.md` prose role. No supplier guard, admission or frozen file was changed. The raw output is quoted historical evidence, not a current executable or generated supplier input.

## Unchanged original payload

````text
8086 BIOS provenance
  rom        /home/agent/brickwright-work-17864bbddc93/overlay/scratch-gui/static/roms/i8086-bios.bin
  sha256     996e0a1d14a9a96747b42dc0b1035544f596586a4f6e7ac77ea888a507412f4c
  assembler  /home/agent/brickwright-work-17864bbddc93/node_modules/bw-board/src/i8086-asm.js
  bw-board   /tmp/brickwright-17864-board-b-generator-source @ af38f0f
  pin        af38f0f (vendor-pins.json)
  searching 12 commits that touched rom/bios.asm — 12 ancestors of the pin first, then 0 off it
  source     a7921f68fb21aeebd2a8cc8bee2b57b51d5ea77e  (2026-12-05 Translate Alt-letter shortcuts in the XT BIOS)
  ancestor of the pin? yes
  bios.asm commits between it and the pin: 0

Manifest and vendored source written: /home/agent/brickwright-work-17864bbddc93/overlay/scratch-gui/static/roms/i8086-bios.provenance.json
Vendored source: /home/agent/brickwright-work-17864bbddc93/overlay/scratch-gui/static/roms/i8086-bios.asm
The ROM was not touched.
````
