# Pass BASIC variables to a 6502 routine

For Z80 code, use the [IX argument table](Z80.md#calling-convention).
The record order and string descriptors below apply to the 6502 family.

Use the [source interpreter](INTERPRETER.md) or a compiled `nmos6502`
or `w65c02` program with `wasm32-wasi` or `wasm32-brickwright`.
The [parameters lesson](nmos6502/parameters.bas)
passes a number, an array and a string to one routine.

```basic
CALL code%,total%,scores%(),label$
```

The 6502 reads the low bytes of 18 and 24 from the array and writes
their sum into both `total%` and `scores%(2)`. It follows a second
pointer to change the question mark in `label$` into a colon. The three
lines of output are `Sum:`, `42` and `42`. Change the first score to
240 and the two results become 8 because this example uses eight-bit
addition. The register inputs described in the [guide](README.md)
are also available during a parameterized call.

Build with the same toolchain as the multiply lesson. Run these commands
from the repository root.

```sh
node bin/crispbasic.mjs compile examples/assembler/nmos6502/parameters.bas \
    --target wasm32-wasi --assembler nmos6502 -o parameters.wasm

node --input-type=module <<'JS'
import {readFile} from 'node:fs/promises';
import {runCompiledWasm} from './src/compiled-wasm.mjs';
const run = await runCompiledWasm(await readFile('parameters.wasm'), {
    assembler: 'nmos6502',
    onGuestCall({memory}) {
        const table = memory.slice(0x600, 0x601 + 3 * memory[0x600]);
        console.error(Buffer.from(table).toString('hex'));
    }
});
process.stdout.write(run.stdout);
process.stderr.write(run.stderr);
process.exitCode = run.exitCode;
JS
```

## Read the table in the debugger

Each CALL sets the count byte at `&600`. The first address occupies
`&601` and `&602`, low byte first. The type byte follows at `&603`.
Advance three bytes per argument. Copy the two address bytes into zero
page to use an instruction such as `LDA (&70),Y`.

| Lesson address | Bytes in hex | Meaning |
| --- | --- | --- |
| `&600` | `03` | Three arguments |
| `&601` | `00 07 04` | Signed integer at `&0700` |
| `&604` | `04 07 04` | First score at `&0704`. The other two start at `&0708` and `&070C`. |
| `&607` | `10 07 81` | String descriptor at `&0710` |
| `&710` | `14 07 FF 04` | Four bytes of text at `&0714` with capacity 255 |

Only the table location and record layout are fixed. Follow the pointers
in the table on every call. The callback above snapshots RAM after RTS,
before validation and copyback. A zero-argument CALL sets the count to
zero. USR leaves this workspace alone.

## Types and writeback

| Decimal type | Examples | Guest representation |
| --- | --- | --- |
| 0 | `?p%`, `p%?i%`, `flag&` | Unsigned byte |
| 4 | `!p%`, `p%!i%`, `total%`, `scores%(1)` | Signed 32-bit integer, least significant byte first |
| 5 | `x`, `values(0)` | Five-byte 6502 BASIC real |
| 128 | `$p%` | Bytes in guest RAM ending in carriage return, at most 255 bytes before the terminator |
| 129 | `label$`, `names$(2)` | Two-byte data address, one-byte capacity and one-byte length. The text may contain zero or carriage return. |

A type 5 cell stores the binary exponent plus 128, then a normalized
fraction in most-significant-byte order. The fraction has an implicit high
bit with the sign in its place. For instance 3.625 becomes `82 68 00 00 00`
and −3.625 becomes `82 E8 00 00 00`. A zero exponent reads as zero. The
compiler and interpreter round the magnitude to 32 significant bits with halfway cases
rounded up and rejects out-of-range nonzero exponents. If the guest leaves
the bytes intact, BASIC retains its original higher precision value.

## Profile limits

- Supply existing writable variables. Expressions, literals, structures
  and variables ending in `#` or `%%` are outside this profile.
- The profile extends the historical syntax with named byte variables
  and whole-array arguments. `scores%()` passes the same address as
  `scores%(0)`. The table carries the cell type. Pass bounds separately
  when the routine needs them. The last subscript varies fastest.
- Repeated variables, whole arrays and their elements share storage,
  including aliases in BASIC procedures. Passing one element mirrors the
  entire array to keep adjacent elements accessible. A string array has
  adjacent four-byte descriptors and separate text storage.
- The table fits 85 arguments. The transient area `&0700` through `&1FFF`
  holds 6,400 bytes in total. Each distinct string cell uses 259 bytes,
  including 255 bytes for its text. Code and DIM buffers still start at
  `&2000`. None of the argument addresses refer to WASM linear memory.
- Modify string contents and current length in place. Changing a string
  pointer, capacity, parameter count, address or type causes a BASIC
  error before any mirrored variable is updated. On successful return
  BASIC copies the mirrored values back and clears the used workspace.
- Direct `?`, `!` and `$` arguments refer to live RAM. Their writes persist
  independently of variable copyback. They may not overlap the processor
  stack (`&0100` through `&01FF`) or CALL workspace (`&0600` through
  `&1FFF`). Fixed strings need a terminator on entry and return.
- The [source interpreter guide](INTERPRETER.md#pass-a-real-number-by-reference)
  shows a sign change using a five-byte cell and a write watchpoint.

## Reference and qualification

The field order and type codes follow the [BBC Microcomputer System User
Guide, pp. 186–187](https://retroshowcase.gr/manuals/BBCMicro_manual.pdf#page=198)
and [Acorn Electron User Guide, chapter 29, Execution by CALL](https://www.acornelectron.co.uk/ugs/electron/acorn_computers/ug-english/chapter029_eng.html).
For the packed real, array cells and string information block see
[Mark Plumbley, BASIC ROM User Guide, fig. 2.4 and pp. 53–56](https://retrotechwiki.com/images/d/d8/BBC_Micro_BASIC_ROM_User_Guide.pdf#page=56).

Run `node --test tests/assembler.test.mjs tests/assembler-call.test.mjs`
with a WASM C toolchain. The [execution tests](../../tests/assembler-call.test.mjs)
compare guest bytes with independently specified vectors, exercise both
compiled profiles and workers, and check aliases, scope, boundary sizes and
corrupt descriptors.

The [Model B comparison](../../qualification/assembler-6502/README.md)
runs five original programs in a separate BBC Micro emulator, the source
interpreter and the compiled WASI host. Four programs matched across 515 invocations after
normalizing storage addresses and capacities. BASIC II used a capacity of
four for the four-character test string. This profile reserves 255. In a
fifth test, the BASIC expression `2^exponent%` gave different low bits
for 252 of 510 inputs before entering machine code. Exact scaling by
halving and doubling agreed across all 510. These results do not establish
general floating-point or allocation compatibility.
