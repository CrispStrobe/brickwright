# BBC MOS services for the portable 6502

The [Electron profile](ELECTRON.md) extends these services with mapped video, held keys and ULA registers.

Choose **NMOS 6502** or **W65C02**. Both the editable source interpreter
and the independent WASM compiler connect seven BBC MOS entry points
to the program's private memory and console. No ROM image is required.

## Try it in the offline lab

1. Open [MOS · Cursor](nmos6502/mos.bas). Set **Watch write** to
   `0070` and choose **Run**. The program has placed Hello at column 5,
   row 2, moved back and read the H under the cursor. X is 72 (hex 48)
   and Y is the mode number, 7. Step to see Y stored at &71.
2. Continue. **VDU bytes** shows the two cursor commands and the final
   LF CR. **Text screen** shows the result. Change Hello to World and
   run again to read 87. Keep the string length at five or also change
   the loop bound.
3. Open [MOS · Read a line](nmos6502/line.bas). Type a name in Input
   and end it with Return. Watch `0710`. At the OSWORD stop, Y contains
   the length, &710 holds the first character and a CR follows the last.
   Continue to see BASIC read the same bytes with `$&710`.

A minimal direct call also works without a DIM allocation.

```basic
10 A%=65:CALL &FFEE
20 CALL &FFE7
30 A%=134:pos%=USR(&FFF4)
40 PRINT (pos% DIV 256) AND 255
```

## Entry points

| Address | Name | Contract in this profile |
| --- | --- | --- |
| &FFE0 | OSRDCH | Read one key into A. X and Y survive. Carry indicates Escape. |
| &FFE3 | OSASCI | Write A, expanding CR into LF CR. Retain A, X and Y. |
| &FFE7 | OSNEWL | Write LF CR and return A=13. Retain X and Y. |
| &FFEC | OSWRCR | Write CR and return A=13. Retain X and Y. |
| &FFEE | OSWRCH | Emit the exact byte in A. Retain A, X and Y. |
| &FFF1 | OSWORD | A selects a function. X and Y address a five-byte block, low byte first. |
| &FFF4 | OSBYTE | A selects a function with X and Y as arguments. |

OS calls clear decimal mode and preserve interrupt masking. Depend only
on the documented result registers and status flags. Use balanced
`JSR`, a tail `JMP`, `CALL` or `USR`. A service appears as its own trace
row with no instruction bytes. Its synthetic RTS costs one instruction
and six cycles. The invoking JSR or JMP has its normal cost. No cycles
are estimated for ROM execution. All guest limits and write watches
remain in effect, including for the writes from OSWORD.

### OSBYTE

| A | Inputs | Result |
| --- | --- | --- |
| 15 | X=0 or 1 | Empty the software keyboard queue. |
| 124, 125, 126 | — | Clear, set or acknowledge Escape. Acknowledgment returns X=255 for pending Escape and empties the queue in that case. Otherwise X=0. |
| 129 | X+256×Y centiseconds, Y below 128 | Key in X, Y=0, carry clear. On timeout Y=255 and carry set. On Escape Y=27 and carry set. |
| 134 | — | Cursor column in X and row in Y, counting from zero. |
| 135 | — | Character at the cursor in X and text mode in Y. |
| 138 | X=0, Y=byte | Append to the 31-byte queue. Carry signals a full queue. An inserted 27 is literal data. |

Input is a finite Latin-1 stimulus, shared with BASIC INPUT. Software
keys have priority over future input. A flush affects the software queue.
CR, LF and CRLF in the input field each supply one Return to MOS. A typed
Escape sets the escape condition. OSRDCH and OSWORD 0 report `mos-input`
if further input is required. OSBYTE 129 advances virtual time immediately
when no key is ready. Negative INKEY scans and physical key state are
outside this profile.

### OSWORD

| A | Five-byte block | Result |
| --- | --- | --- |
| 0 | Buffer low, high, maximum length, minimum code, maximum code | Echo and edit a line. DEL removes one byte, Ctrl-U clears the line. Return stores CR after the data. Y counts data bytes. Carry signals Escape. |
| 1, 2 | Unsigned little-endian centiseconds | Read or set elapsed time. |
| 3, 4 | Unsigned little-endian centiseconds | Read or set the independent interval timer. |
| 5, 6 | Four-byte address followed by data | Read a guest RAM byte into the fifth byte or write it back. High word must be &0000 or &FFFF. |

Reserve space for the maximum line **plus one** for CR. The block
and line buffer must be disjoint. Blocks, buffers and OSWORD memory
access must stay within 64 KiB and avoid page one. Invalid blocks
raise `mos-block`. Unsupported functions raise `mos-unsupported`.
Unmapped jumps still fault. No service can run a host command.

Both clocks start at zero, wrap at 40 bits and advance one centisecond
per 20,000 guest cycles plus explicit OSBYTE timeouts. BASIC execution
time, real time, interrupts and screen refresh do not drive them.

### Text and limits

The raw Latin-1 stream includes ordinary BASIC output. The lab displays
the text cells and offers the byte stream in hex. The source snapshot
and direct WASM result expose `screen` after a service. It includes
`mode`, `width`, `height`, `x`, `y`, a copy of row-major `cells`, the
number of pending parameter bytes and the service count. The display
starts in mode 7 at (0,0). It interprets VDU 6, 8–13, 21, 22, 30, 31
and 127, and skips parameter bytes of other commands. Text cells are
independent of the DIM arena. Graphics, colour, text windows, teletext
attributes, hardware scrolling, direct video RAM, sound and interrupts
require additional machine support.

[Model B comparisons and commands](../../qualification/assembler-mos/README.md)
cover the named fixtures. For the historical interface see the
[BBC Microcomputer User Guide](https://www.bbcmicrobot.com/docs/BBC_User_Guide.pdf),
especially printed pages 430–434 and 457–461.
