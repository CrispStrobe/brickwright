# Check 6502 CALL on a BBC Micro, the source interpreter and compiled WASI

Run the same five original BASIC listings on independent execution paths. The
reference process uses a fresh jsbeeb BBC Model B with 32 KiB, DFS 1.2
and the package's BASIC.ROM per listing. MachineSession.loadBasic uses
a Master tokenizer to prepare the source. Assembly, BASIC execution and
the subroutines run on the B-DFS1.2 machine. The source process evaluates
the identical text with the portable nmos6502 interpreter. The WASI process
compiles it for wasm32-wasi.

## Reproduce

Use a temporary directory containing qualify.mjs and the five BASIC
sources. The test used Node 24.22.3, jsbeeb 2.31.0 and WASI SDK 25.
Use an independently installed emulator with authorized reference assets.
Keep it outside the project and out of every product artifact.

```sh
# Start in the CrispBASIC checkout.
export CRISPBASIC_ROOT="$PWD"
scratch=$(mktemp -d)
cp qualification/assembler-6502/qualify.mjs qualification/assembler-6502/*.bas "$scratch/"
cd "$scratch"
export WASI_CC=/absolute/path/to/wasi-sdk/bin/clang
npm init -y
npm install --ignore-scripts --no-audit --no-fund --save-exact jsbeeb@2.31.0
node qualify.mjs rom
node qualify.mjs source
node qualify.mjs compare-source
node qualify.mjs wasm
node qualify.mjs
```

Each backend writes a separate JSON trace. `compare-source` compares
`source.json` against `rom.json` and writes `summary-source.json`. These
three runs need no C compiler. The final two commands build temporary
C and WASM files and produce [summary.json](summary.json) with source
digests, results and a sample of each program's argument data.

The reference BASIC.ROM SHA-256 was
`45bd55dc0f6f0f8f1fe9e2481de7def206565eec8f600ba3068b849ca4132079`.
The os.rom SHA-256 was
`2d9fea69017864f6962704481829f95fee08446c8c3a13826d5d4e44000ac9de`.
The b/DFS-1.2.rom SHA-256 was
`e745e34895225a6650b712c1dd0656cb0b0b15f072a8ae6d9ea8d1ac257eb3d6`.

## Results

| Source | Calls | Instructions per implementation | Observation |
| --- | ---: | ---: | --- |
| probe.bas | 1 | 53 | Nine arguments. Printed 42, 42, sum:, −3.625, 90 and aZc. |
| alias.bas | 1 | 28 | Duplicate integer and string element addresses. Printed 15, 14 and OX. |
| lifetime.bas | 3 | 14 | Shortened abcd to ab. A no-argument CALL saw 0 and USR preserved 77. |
| reals.bas | 510 | 4,590 | Both signs of 1.625 scaled by exact factors of two across all 255 nonzero stored exponents. All input and output cells matched. |
| power.bas | 510 | 4,590 | The power operator produced 252 different input cells. The sign change worked correctly for all 510 on each implementation. |

For these straight-line routines the emulator watch captures entry and
the instruction before return at the RTS address. Both portable paths supply
the return snapshot and the recorded old bytes of CPU writes reconstruct
the entry data. The check compares assembled routine bytes, instruction
counts and trimmed output lines. Across the first four programs the
argument types, lengths and contents match before and after execution for
all 515 invocations. The probe also checks matching aliases and four-byte
array strides. Absolute data addresses and string capacities differ.
In probe.bas the ROM allocated four bytes for the four-character string,
while the portable profile reserved 255.

The first probe confirms that the count at &600 is followed by address
low, address high and type, repeating in argument order. The types were
4, 4, 4, 4, 129, 5, 0, 4 and 128. The type 5 value changed from
`82 68 00 00 00` to `82 E8 00 00 00`. The capacity and length bytes
follow the two-byte data pointer in each movable string descriptor.

The fifth program isolates a difference before machine code starts.
For the first negative input with exponent −128, the ROM passed
`01 D0 00 00 29` and both portable paths passed `01 D0 00 00 00`.
Repeated halving and doubling in reals.bas avoids that difference.
The experiment does not establish identical floating-point arithmetic,
allocation behavior, whole-array syntax or malformed descriptor handling.
