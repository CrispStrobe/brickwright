# Run mixed source without a C toolchain

The source interpreter accepts editable BASIC with NMOS 6502, W65C02 or [Z80](Z80.md) assembly. It uses the
independent compiler's parser, then executes the resulting statements directly.
Assembly passes run each time execution reaches a block. Each run has private 64 KiB RAM.
Each 6502 CPU shares its encoder and execution engine with the corresponding
[compiled profile](README.md). Existing
BBCSDL and SDL web profiles retain their own restrictions.

For an editable program, use the worker session. In Node 22 or newer, run
this from the repository root.

```sh
node --input-type=module <<'JS'
import {readFile} from 'node:fs/promises';
import {createAssemblySession} from './src/assembler/session.mjs';

const source = await readFile('examples/assembler/nmos6502/multiply.bas', 'utf8');
const session = await createAssemblySession(source.replace('base%=7', 'base%=30'));
try {
    const pause = await session.resume('continue', {watches: [0x201f]});
    console.log(pause.lastStep.source.line, pause.memory[0x201f]); // 17 180
    const next = await session.resume('basic');
    console.log(next.event.line); // 23
    console.log((await session.resume()).text); // 180 44 0 192 64 0
} finally {
    session.stop();
}
JS
```

Each resume accepts a new set of physical BASIC line numbers (`lines`),
retired instruction addresses (`addresses`) and CPU write addresses
(`watches`). Use `step` for the next BASIC operation or CPU instruction,
`basic` for the next BASIC operation, and `continue` to run until a stop or
completion. Stops preserve the suspended expression and CPU. Restart with
a fresh session after editing.

## Select the Z80

Pass `{assembler: 'z80'}` to either API. The [Z80 guide](Z80.md) shows
how to follow EXX, inspect the two register banks and pass references via
IX. The compiled profiles and the 6502 CALL examples below use a different
calling convention.

## Select the W65C02

Use `createAssemblySession(source, {assembler: 'w65c02'})` or pass the
same option to `createAssemblyInterpreter`. The default is `nmos6502`.
Select the same processor for `scanAssembly` and `instructionHelp` so that
the editor and the worker agree. The processor stays fixed for a session.

[Bit flag](w65c02/flag.bas) uses two passes to resolve a forward `BBS3`.
The first expression denotes a zero-page address, the second an absolute
destination. The branch displacement is relative to the address following
the three-byte instruction. Both operands can refer to BASIC variables.
Source and compiled listings give each CMOS instruction its resolved opcode as
`id`. Data directives keep their negative IDs. Compiled NMOS instruction
IDs and WASM imports are unchanged.

The W65C02 assembler encodes 212 documented forms. The flat guest can
execute 209. It raises `BRK`, `WAI` or `STP` before retiring an instruction
that needs an interrupt handler, wakeup or reset. Undefined encodings
raise `OPCODE`. See [the supplier call contract](https://github.com/CrispStrobe/bw-board/blob/9a473f8ab64284a941e4e66bb673e198d47fdf6e/docs/NMOS6502-GUEST.md#w65c02-calls).

## Inspect a CALL parameter block

Run [parameters.bas](nmos6502/parameters.bas) in a new worker. The
routine adds 18 and 24, places the result in a scalar and in an array,
and changes the string `Sum?` to `Sum:`. Set a write watch on `&0700`
to pause while the new sum is still in the guest's temporary storage.

```js
import {readFile} from 'node:fs/promises';
import {createAssemblySession} from './src/assembler/session.mjs';

const source = await readFile('examples/assembler/nmos6502/parameters.bas', 'utf8');
const session = await createAssemblySession(source);
try {
    const inside = await session.resume('continue', {watches: [0x700]});
    console.log(inside.memory[0x700], inside.variables['total%']); // 42 0
    const back = await session.resume('basic');
    console.log(back.memory[0x700], back.variables['total%']); // 0 42
    console.log(back.arrays['scores%'].values); // [18, 24, 42]
    console.log(back.variables['label$']); // Sum:
    console.log((await session.resume()).text);
} finally {
    session.stop();
}
```

For the 6502 family, the [CALL guide](CALL.md) shows how to follow the three-byte records at
`&0601`. Named variables and arrays are copied into guest RAM for the
duration of the call. After `RTS`, the interpreter validates the entire
table and all string descriptors before copying back any values. It then
clears the occupied workspace. Direct guest-memory arguments always
refer to live RAM. Direct arguments must stay outside the processor
stack and argument workspace.

## BASIC subset

- Numeric scalars, including unsuffixed names, use checked signed 32-bit
  integers. Uppercase `A%` through `Z%` default to zero. Byte variables
  ending in `&` retain the low eight bits. String scalars hold up to
  255 Latin-1 bytes.
- Declare integer, byte or string arrays with `DIM a%(1,2),b&(3),s$(1)`.
  Bounds start at zero and include the upper index. The last subscript
  changes fastest. Use `a%()=7` to fill the array, or `a%()=2,3,5` to
  initialize its first three cells. `DIM(a%())` returns the rank and
  `DIM(a%(),2)` the second upper bound. The interpreter limits all arrays
  together to 8,192 cells per run.
- Expressions include hexadecimal literals, comparisons, integer addition,
  subtraction, multiplication, `DIV`, `MOD`, `AND`, `OR`, `EOR`, `NOT`, shifts
  by 0 through 31, string concatenation, `TRUE`, `FALSE`, `ABS`, `SGN`, `LEN`,
  `ASC` and `CHR$`.
- Use `FOR` with optional `STEP`, `REPEAT`, `WHILE`, ordinary inline and block
  `IF`, and `END`. A multiline `DEF PROC` after `END` can take scalar value
  parameters and emit code. Calls restore those bindings on return. Procedure
  depth is limited to 32.
- `PRINT` supports strings, decimal and hexadecimal numbers, separators, `SPC`
  and one-argument `TAB`. Default numeric width is ten. Console lines end in
  CRLF. For `INPUT`, supply one signed decimal integer per statement through
  the session's `input` option, for example `{input: '7\n'}`.
- Use guest `DIM`, byte `?`, signed little-endian word `!` and CR-terminated
  string `$`, the assembler directives, register `CALL` and packed `USR`
  described in the [programming model](README.md#programming-model).
- `CALL` accepts up to 85 arguments. Pass a scalar, array element or whole
  array with suffix `%`, `&` or `$`, or use a direct `?`, `!` or `$` reference.
  Z80 accepts array cells only for array arguments.
  Repeated arguments share storage. Even one element reserves its full
  array in the 6,400-byte workspace. Use a compiled profile for five-byte
  real parameters, including unsuffixed names.
- Other constructs, including floating point, functions defined in BASIC,
  file and device access, are outside this profile. The parser reports syntax
  errors up front. An unsupported statement or expression stops the interpreter
  when reached.

## Limits and verification

Source, supplied input and output each have a 64 KiB limit. The defaults for
`maxInstructions` per guest call and `maxStatements` per run are 100,000 each.
Both accept integers from 1 to 1,000,000. Loop checks count toward the BASIC
budget even for empty bodies. The worker also limits cumulative instructions
to one million and applies a timeout to each resume.

The lower-level [interpreter](../../src/assembler/interpreter.mjs) returns
a synchronous `events` iterator and `snapshot()`. A BASIC event identifies
the next operation. A CPU event includes the instruction just retired, its
source if the bytes still match, register states and writes. Each snapshot
copies scalar `variables`, `arrays` with inclusive `bounds` and flat
`values`, RAM and transcript. Consumers of this direct API are
responsible for scheduling and cancellation.

```sh
node --test tests/assembler-w65c02.test.mjs tests/assembler-z80.test.mjs tests/assembler-interpreter.test.mjs tests/assembler-session.test.mjs tests/assembler-arguments.test.mjs
npm run test:assembler:wasm
```

The second command requires a WASM toolchain. The [parity tests](../../tests/assembler-wasm.test.mjs)
compare the entire transcript, interleaved assembly rows and CPU steps,
and all 65,536 RAM bytes at every guest return. The multiplication sweep
covers 253 input pairs and 1,518 returns. Additional fixtures check all 151
opcode encodings, offset assembly, procedure emission, changed machine code,
structured arguments with aliased arrays and a debug build. The execution
paths share a parser and CPU, so encoder and CPU correctness still need
their own tests.
