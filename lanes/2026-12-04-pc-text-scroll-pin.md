# Adopt the PC text hardware scroll fix

- Owner: Codex Media Lab continuation
- Worktree: /private/tmp/bw-pc-scroll.hl2Dni/tree
- Base: d9ebc9b6a2e9fd39b531705453121c7305c0efde
- Scope: advance only the bw-board pin, dependency metadata, and the current-pin generated provenance, documents, workflow references, and adoption assertions.
- Status: DONE in candidate

The published [bw-board fix](https://github.com/CrispStrobe/bw-board/pull/834)
moves 386 CGA-compatible and VGA text scanout with the guest display start.
The app candidate pins 0daa6e54de3c6007f772acfdabf2e8addbaafcd4 in both dependency
scopes and refreshes the generated census, firmware provenance and notices.
ROM payloads and the assembled 8086 BIOS matched their existing bytes.

Local results: 276 source tests, 69 pin-history tests, 51 package and machine
route tests, and 54 targeted PC and CI tests passed. The BIOS provenance test
also passed against real supplier history with BW_BOARD_DIR set. Both engine
and Circuit UI npm payloads matched the pinned source byte for byte and
resolved one engine. The live board frame/ATA suite passed 41 checks, including
both hardware-scroll regressions, and skipped the optional Doom raster receipt.

The candidate now pins `df225e1fbd3853928d9e68c42551441a94e54733` in
both dependency scopes. This retains PC hardware scrolling and includes the
ESP8266 idle-clock correction and the CP/M drive snapshot and reopen API.
The [CP/M supplier change](https://github.com/CrispStrobe/bw-board/pull/836)
merged after its requested full checks passed. The Controller work uses
this pin through [Brickwright #2291](https://github.com/CrispStrobe/brickwright/pull/2291).
