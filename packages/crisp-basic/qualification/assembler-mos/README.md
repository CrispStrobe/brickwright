# BBC MOS service checks against a Model B

Nine original BASIC listings run on a fresh emulated 32 KiB BBC Micro
Model B with DFS 1.2. The same text runs through CrispBASIC's source
interpreter and its separate C-to-WebAssembly compiler. All nine matched
on both portable CPUs for each of the three execution paths. Each path
per CPU covers **152 service returns, 1,663 bytes of assembled code, 42
bytes of VDU output and 24 selected result bytes**.

| Listing | Calls | Code bytes | Result on the Model B and both portable CPUs |
| --- | ---: | ---: | --- |
| [display.bas](display.bas) | 16 | 157 | Read a space and then A at the Mode 7 cursor. OSASCI on CR and OSNEWL each emitted LF CR. OSWRCR emitted CR alone. |
| [mode.bas](mode.bas) | 9 | 58 | VDU 22 selected Mode 1. After VDU 31 the cursor was at (11,5). Moving back over Z returned X=90, Y=1. |
| [keyboard.bas](keyboard.bas) | 7 | 71 | OSBYTE 129 timed out with X unchanged, Y=255 and carry set. OSBYTE 129 followed by OSRDCH consumed N then o. |
| [escape.bas](escape.bas) | 25 | 252 | OSBYTE 15 flushed queued input. OSBYTE 124 cleared Escape and preserved a pending key. Acknowledging Escape with 126 discarded it. An inserted byte 27 remained data. |
| [buffer.bas](buffer.bas) | 64 | 641 | The 32nd insertion set carry. The first 31 keys came back in order and the next read timed out. |
| [line.bas](line.bas) | 6 | 81 | OSWORD 0 echoed A B DEL C LF CR, returned Y=2 and stored A C CR. |
| [limits.bas](limits.bas) | 17 | 217 | A full line caused a bell. Characters outside the permitted range echoed without entering the result. Ctrl-U deleted both previous characters. |
| [clocks.bas](clocks.bas) | 4 | 87 | OSWORD 2/1 and 4/3 each transferred all five bytes in little-endian order through separate blocks. |
| [memory.bas](memory.bas) | 4 | 99 | OSWORD 6/5 stored and read back 99 via &FFFF07FF and 85 via &000007FF. An ordinary LDA from &7FF also read 85. |

## Replay the recorded checks

Run these commands in the checkout. The source comparison needs only
Node. The optional compiled run uses WASI SDK clang 19.1.5 in the
recorded test and builds each listing in a temporary directory for
`wasm32-wasi` and `wasm32-brickwright`.

```sh
node qualification/assembler-mos/qualify.mjs
WASI_CC=/absolute/path/to/wasi-sdk/bin/clang node qualification/assembler-mos/qualify.mjs wasm
```

Each command checks both `nmos6502` and `w65c02` and exits nonzero on
the first difference. The W65C02 check uses the same NMOS-compatible
code and MOS contract. A Model B is the sole machine reference.

## How to read the trace

[model-b.json](model-b.json) records the SHA-256 of each LF-normalized
BASIC source. The hex fields hold its assembled subroutine (`code`),
raw OSWRCH stream during the routine (`vdu`) and selected results
starting at &710 (`data`). The latter is empty for listings that only
exercise services through registers and output.

Each entry in `calls` starts with a service name and contains the
following return values, in order. C denotes the carry bit.

| Service | Values |
| --- | --- |
| OSWRCH, OSWRCR, OSASCI, OSNEWL, OSBYTE 124 and 125 | A, X, Y |
| OSRDCH, OSBYTE 129, 134 and 135 | A, X, Y, C |
| OSBYTE 138 | A, X, C |
| OSBYTE 126 | A, X |
| OSBYTE 15, OSWORD 1 through 6 | A |
| OSWORD 0 | A, Y, C |

The emulator hook records each JSR's return at the next instruction
and checks that the stack pointer is restored. It also captures internal
calls to OSWRCH, including line editing and the two bytes of a newline.
The portable comparison checks the synthetic return's stack adjustment
and the bytes of each retired instruction. The listings have straight-line
machine code ending in a single RTS. In buffer.bas BASIC loops generate
the repeated instruction sequences during assembly.

The comparison excludes scratch registers such as the MOS buffer
position left in Y by OSBYTE 138. It checks immediate clock transfers,
without measuring elapsed-time accuracy, interrupt timing or hardware
latency. Screen observations cover the text cursor, character and mode.
Pixel layout, physical keyboard scanning and other MOS operations remain
outside this experiment.

## Repeat the independent capture

Use an isolated directory and authorized reference assets. The run
used Node 24.22.3 and jsbeeb 2.31.0. MachineSession uses a Master
tokenizer to load the text. The Model B then assembles the code and
executes the program. Only the original test listings and recorded
observations are needed for regular checks. Keep the emulator and ROMs
outside the project and distributable builds.

```sh
# Start in the checkout.
ref="$PWD/qualification/assembler-mos"
scratch=$(mktemp -d)
cp "$ref"/qualify.mjs "$ref"/*.bas "$scratch/"
cd "$scratch"
npm init -y
npm install --ignore-scripts --no-audit --no-fund --save-exact jsbeeb@2.31.0
node qualify.mjs rom
cmp "$ref/model-b.json" model-b.json
```

The reference files had the following SHA-256 digests.

| File | SHA-256 |
| --- | --- |
| BASIC.ROM | `45bd55dc0f6f0f8f1fe9e2481de7def206565eec8f600ba3068b849ca4132079` |
| os.rom | `2d9fea69017864f6962704481829f95fee08446c8c3a13826d5d4e44000ac9de` |
| b/DFS-1.2.rom | `e745e34895225a6650b712c1dd0656cb0b0b15f072a8ae6d9ea8d1ac257eb3d6` |
