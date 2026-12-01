# Brickwright execution qualification, 1 December 2026

The supplier snapshot contains 653 branch heads across five repositories. Its
open PRs include bw-board #818 and #820, ACK #63, #68, #79 and #80, CrispBASIC
#28 and #29, and Cowgol #26–#31. The circuit package is `bw-circuit-ui`. It had
no open PRs at the snapshot.

| Supplier | Artifact or source used in Brickwright | Execution result |
| --- | --- | --- |
| bw-board | #818 at `ebeadbb39dd1bdf518aa560e4d251a37a8fa459d` | Installed payload matched all 13,875 expected package files. A real Musashi ROM booted and transmitted a byte after each of two resets. |
| bw-circuit-ui | `a1f737d362e90371f43415544d0c44de6038e01c` | Installed payload matched all 1,490 expected package files and resolved the same board engine as Brickwright. |
| ACK | #63 at `445e667d9b64f3eed144818a7217542dcf7f5f1b` | All 128 payload files matched their manifest. PC/XT, Linux 68K and 386 DPMI passed C, Pascal, Modula-2 and BASIC. Eight enabled STC part/language cases passed on the actual 8051 emulator. |
| CrispBASIC | #29 at `d2af4d294496a5ed083b7bbf5690d61543eae0f7`, including #28 | The interpreter and compiler packages verified. All 362 source tests and 14 Chromium interaction checks passed. Offline CP/M ran from Brickwright Code. The standalone macOS ARM64 SDL harness passed nine cases in the direct runtime and in two relocated bundle launches per case. |
| Cowgol | Existing Brickwright offline CP/M package at `79fae512b5c81133bad9243e3e72d100e1135bbf` | Both CP/M options compiled in a dedicated browser worker and printed expected guest output from Code. |

The browser checks used a fresh Brickwright web test build with the installed
supplier packages. They exercised the visible Code actions and checked program
output. The DPMI checks used the actual 386 emulator with the pinned FreeDOS and
CWSDPMI media. Standalone SDL testing covers the vendor runtime. A native
Brickwright SDL view has a separate integration requirement.

## Additional execution and remaining gaps

- The ACK #68 package at `62316bfe1d94d8b66335065f7fa6ff3f8b17460c` passed
  Fortran on Brickwright CP/M and Linux 68K. Occam printed the expected output
  on Linux 68K. Algol 68 compiled and faulted on an unmapped address during
  68K execution. The upstream EM24 Fortran file case compiled at both
  optimization levels and printed `STOP 1 statement executed` instead of its
  expected success text. The upstream branch advanced after this package was
  built. [ACK qualification run](https://github.com/CrispStrobe/ack/actions/runs/46563602359)
- ACK #63 compact Pascal for STC15W408AS and STC89C52RC compiled and produced an
  incorrect byte in both firmware execution checks. The corresponding Run
  profiles remain disabled pending a working serial path.
- Brickwright's bundled ACK compiler produced PDP-11 programs that ran in the
  published Open SIMH V7 harness for C, Pascal and Modula-2. The BASIC negative
  case returned 132. V7 media delivery and Code runtime selection remain open.
  [Open SIMH bundle](https://github.com/CrispStrobe/simh/tree/88815e0a9658974c76a9c02d2d250f74f4120736/dist/pdp11)
- Cowgol #29's portable compiler passed nine generated-C profile cases in Node
  and a dedicated worker. Eight generated programs executed natively with
  exact output and the missing-callback case failed linking as expected. The
  current main-branch application host ran both Wasm targets and matched the
  independent WASI oracle. These tests use standalone supplier APIs. The
  owned-8080 replacement in Cowgol #31 and its Brickwright package adoption
  remain pending. [Cowgol #29](https://github.com/CrispStrobe/cowgol/pull/29) ·
  [Cowgol #31](https://github.com/CrispStrobe/cowgol/pull/31)
- bw-board #820 adds an experimental xv6 disk round-trip qualification. Its
  guest-media run is separate from the 68000 board and 386 DPMI checks above.
  The rest of the ACK target catalog still needs a matching Brickwright loader,
  runtime and execution proof before it can count as a Run path.

[Brickwright integration PR](https://github.com/CrispStrobe/brickwright/pull/1974)
