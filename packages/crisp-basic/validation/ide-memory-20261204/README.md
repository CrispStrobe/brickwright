# Indirection, address-of and raw memory: hosted memory profile 1 (W3)

Inventory work item W3 (roadmap P20-C2) covers the raw-memory forms that
SDLIDE.bbc, touchide.bbc and their INSTALLed libraries use. These are the
indirection operators `?` `!` `|` `]` `$` `$$` (unary, infix, as store
targets and in `LOCAL`), address-of `^var` and `^a(i)`, `PTR(a$)` and
`PTR(a())`, `DIM v n` blocks and `DIM v LOCAL n`. W3 is the base for W1b
(VDU structures), W4 (SYS pointer arguments) and dlglib.

Reference: CrispBASIC's native console host built from pinned BBCSDL
`6c302988` (`.build/crispbasic-native`), driven by `createNativeSession`.
The rules below cite the pinned sources: bbmain.c `getvar`/`allocs`, bbeval.c
`loadn`/`loads`/`PTR`/`^`, and bbexec.c `storen`/`stores`/`DIM`/`THIMEML`.
The runtime is original C99 in `src/compiler/raw-memory.mjs`; no interpreter
code is incorporated.

## Contract

### Routes

The full raw-memory runtime uses the native target with
`native-bbcsdl` numbers (hosted memory profile 1, see
[ide-himem-20261204](../ide-himem-20261204/README.md)). The WASM targets
admit the [bounded memory profile below](#wasm-memory-profile). Other raw
forms on those routes still receive `unsupported-memory-profile`, for
example `DIM of a memory block needs hosted memory profile 1; wasm32-wasi
has no reserved native address range`. The feature word is `indirection`,
`address-of ^`, `PTR()` or `DIM blocks`.

### Address space

- **Reservation.** The profile-1 reservation becomes readable and writable.
  POSIX uses `mprotect` on the whole range; Windows commits on demand. With
  the console-host constants (`CB_MEMORY_PAGE_OFFSET=&11300`) the receipts
  match the reference's `!340` (vpage), `]332` and `PAGE - !340`.
- **Base and offsets.** `zero` is the reservation base on 64-bit hosts and 0
  on 32-bit hosts. Heap pointers (string descriptors, `!340`, `!348`, `!352`,
  `!356`) are 32-bit offsets from `zero`, as in the reference.
- **Workspace below PAGE.** This is the interpreter's workspace; the string
  accumulator (`]332`, `&10000` bytes) sits at the base. Its contents are
  refused. The exception is `LOCAL $$Accs%%`, which saves and restores the
  accumulator as a unit, so the IDE's idiom works.
- **Program image.** `[PAGE, LOMEM)` stands for the program image, which
  compiled programs do not have, and is refused. `LOMEM = PAGE + 3` is the
  reference's LOMEM for an empty program, so no DIM block can sit at PAGE.
- **Heap.** It grows up from LOMEM: DIM blocks, then images (below) and
  string bytes. `DIM v n` follows bbexec.c exactly:
  - n = `expri()+1` as an int; a negative n gives error 10.
  - The block starts at pfree with no alignment and is zero-filled.
  - Error 11 `DIM space` when `pfree + n + 512 > esp`.
  - A byte or string target gives error 10.
  - An int32 target gives error 20 when the address needs 64 bits, as on
    macOS.
- **DIM LOCAL.** Blocks take `(n+1+7) & -8` bytes down from the stack top and
  are released at ENDPROC/ENDFN or on error unwind.
  - Error 12 `Not in a FN or PROC` (or inside a loop): the source scopes are
    checked at compile time where possible, and at run time otherwise.
  - Running out of space is fatal error 0 `No room`.
  - `DIM p LOCAL -1` is legal and allocates nothing.
- **Static block.** Addresses below `&400` (unary) or below `&10000` (infix)
  map to a host block laid out like the reference's `stavar`.
  - `@%` and `A%`..`Z%` are bound to the compiled variables, so `!8 = 42`
    sets `B%`.
  - Modelled read-only fields: `]332` (accs), `!340` vpage, `!348` lomem,
    `!352` pfree, `!356` himem and `?419` liston. liston may be written only
    with its current value.
  - Every other interpreter field is refused by name, for example
    `static block offset 436 is the interpreter's keyptr, the *KEY expansion
    pointer`.
  - A unary address from `&400` to `&FFFF` gives error 8 `Address out of
    range`, as in the reference.
- **Foreign memory.** Memory outside the reservation and the static block is
  refused unless a native-call provider registered it (see the SYS API
  below).

Runtime refusals print `BASIC line N: unsupported-memory-access: <reason>
(address &X)` on stderr and exit with status 1. They are not BASIC errors and
cannot be trapped, because the reference would read or write memory that the
compiled program does not have.

### What `^var` yields

Compiled variables stay in host storage (`cb_var`) and remain the single
source of truth. Taking an address gives the variable or array an **image**
in the heap, laid out as the reference lays it out. `^x`, `PTR(a$)`, `^a(i)`
and `PTR(a())` all create images.

- **Per-type layout.** Byte order and widths follow the reference for the
  target.
  - `%` and `&`: 4 bytes and 1 byte.
  - `%%`: 8 bytes.
  - `#`: an IEEE double.
  - Variant: 10 bytes.
    - AArch64: a double plus a type word, 1 for a real and 0 for an int64.
      A real zero is tagged 1.
    - x86: the 80-bit long double.
  - `$`: an 8-byte descriptor `{uint32 offset, int32 length}`.
- **Arrays.** An array image is the reference's descriptor (`?PTR(a())` =
  dims, then uint32 extents) at `pfree|3`, followed by row-major elements.
- **Address stability.** The image lives as long as the storage. Scalars keep
  their address for the whole run; LOCAL saves values, not addresses, as the
  reference does. An array's image is released when the array is freed. A
  string's bytes are placed with the reference's `allocs()` rules (size class
  `32-clz(len)`, reuse within the class, free lists, extension at the heap
  top).
- **Coherence.** Before any raw access, the elements it touches are
  re-encoded if their value changed since they were last encoded. After a raw
  write, the touched elements are decoded back into the variables, including
  every string whose descriptor names written bytes (1 KB page watch).
  Element bytes written raw stay exact until the program assigns the
  variable again.
- **Pending descriptors.** The IDE's `p%%!0 = 0 : p%%!4 = 0` leaves a
  descriptor that names the accumulator for a moment. Such an element becomes
  *pending*. It refuses only if the program reads it before assigning it.

**Which programs can see the difference.** Programs that keep values in
variables and use addresses for transfers (descriptor shifts, `PTR()` loops
over string bytes, `$^b&(0)`, `!^x%`) behave exactly as in the reference.
That covers every W3 use in the IDEs and libraries. The difference shows in
the following cases:

| Observable | Reference | Compiled | Probe |
|---|---|---|---|
| Absolute addresses and the spacing between DIM blocks | Variables are created in the heap between blocks (26 bytes for `DIM x%% 10 : DIM y%% 10`) | Only images occupy the heap (11) | `heap-spacing` |
| `PTR(a$)` equality after the string changes size class | The old block is not at the heap top, because later variables sit above it, so the string moves | A string with no image neighbours above it is at the top and grows in place | `ptr-reuse-other-class`, `ptr-shrink-class`, `ptr-grow-at-top` |
| Reading `[PAGE, LOMEM)`, the accumulator contents, `!436`/`!428` and the other interpreter fields | Interpreter bytes | Refused at run time | `program-image`, `accumulator-contents`, `keyptr-field` |
| `PRINT b%%]8` | `]` ends the statement after printing the address | Same parse; only the printed address differs | `infix-qword` |
| Free-list nodes | In the heap | In host memory (unobservable unless the heap is dumped) | – |
| Strings of 64 KB and more | `tmps` swap | Not modelled | – |

A program could only be miscompiled silently by depending on absolute
addresses or heap order. Both are refused or declared above; nothing is
approximated.

### Operators

- **Indirection.** Unary `?a !a |a ]a $a $$a` take one item, as `itemi()`
  does. Infix `v?n v!n` must follow a numeric variable directly (no space),
  as `getvar()` reads it. `]` has no infix form (the reference's `]` ends a
  statement), so `b%%]8` keeps the reference's meaning.
- **Integer conversion.** Addresses and stored integers truncate reals (the
  `itemi`/`expri` rule). They give error 20 only outside the int64 range, and
  a string gives error 6.
- **Stores.**
  - `?` and `!` give error 20 outside int32; `?` keeps the low byte.
  - `|` is the 40-bit float (`*FLOAT 40`, liston&3 = 0), ported exactly,
    including error 20 above the exponent range.
  - `]` with a real outside int64 saturates on arm64 and gives error 20 on
    x86. The reference's `long long t = v.f` saturates through `fcvtzs`, and
    its own range check is folded away there (`qword-store`).
  - `$` writes a CR terminator and `$$` a NUL terminator.
  - Compound `op=` reads, applies the operator and stores back.
- **Loads.**
  - `$` reads up to a CR (error 19 beyond `&FFFFFF`); `$$` reads up to a NUL.
  - `!` sign-extends; `]` reads an int64.
- **PTR.**
  - `PTR(a$)` = zero + descriptor offset.
  - `PTR(a())` = the descriptor address; for an undimensioned array it gives
    error 26.
  - `PTR(n%)` gives error 6.
- **LOCAL.** `LOCAL ?a, !a, $a, $$a, v!n` save the bytes and restore them at
  ENDPROC/ENDFN or on unwind, as the reference's LOCAL of an indirection
  does.

### Refused at compile time (`unsupported-raw-memory`)

- `^PROC`/`^FN` and `PTR(PROC...)`: no callable addresses.
- `^s{}`, `PTR(s{})`, `PTR(s{}) =`, `DIM(s{})`: structures are not
  raw-backed.
- `PTR(a()) =`: re-pointing an array at raw memory.
- `PTR(x) =` statements in general.
- `^` of system variables.
- `DIM p LOCAL` outside a PROC/FN.

## SYS / native-call API (for W4)

The runtime functions below are defined whenever a program uses raw memory
(`CB_HAS_RAW_MEMORY`). A SYS implementation calls them around a native call.
BASIC addresses are `int64_t` values as BASIC holds them.

```c
/* Make [address, address+length) current and return its host pointer.
 * Resolves and checks the range (refusing as raw accesses do) and
 * re-encodes any image element in it. writable != 0 for out-parameters. */
static void *cb_raw_native_begin(int64_t address, size_t length, int writable);
/* After the call: written != 0 decodes every element and string the callee
 * may have changed. */
static void cb_raw_native_end(int64_t address, size_t length, int written);
/* Admit memory the callee returned (SDL_GetClipboardText, SDL_RWops ...) so
 * BASIC can read it with ?, !, $$; release it before freeing. Overlap with
 * the reservation, low addresses or another registration is refused. */
static void cb_raw_foreign_register(const void *pointer, size_t length, int writable);
static void cb_raw_foreign_release(const void *pointer);
/* For callees with unknown extent: encode every image before the call and
 * decode every image afterwards. */
static void cb_raw_sync_out(void);
static void cb_raw_sync_in(void);
/* Addresses BASIC would pass: */
static int64_t cb_raw_address_of(cb_var *variable);                         /* ^x */
static int64_t cb_raw_address_of_element(const cb_array *a, cb_var *item);  /* ^a(i) */
static int64_t cb_raw_ptr_string(cb_var *variable);                         /* PTR(a$) */
static int64_t cb_raw_ptr_string_element(const cb_array *a, cb_var *item); /* PTR(a$(i)) */
static int64_t cb_raw_ptr_array(const cb_array *a);                         /* PTR(a()) */
static int64_t cb_raw_static_address(int index);                            /* ^@%, ^A%..^Z% */
```

Typical uses:

- A `SYS "f", ^x%` out-parameter is `cb_raw_native_begin(addr, 4, 1)`, then
  the call, then `cb_raw_native_end(addr, 4, 1)`.
- A DIM block passed as a buffer goes through the same begin/end pair with
  its length.
- A `$$` result returned by the callee is registered with
  `cb_raw_foreign_register`.

`cb_raw_init()` must have run, which any raw form or PAGE/HIMEM use ensures.
A SYS program that uses none of them does not need the API.

## Receipts

The December 4 receipts are from macOS arm64 (Darwin 25.2, Apple clang), 2026-12-04.

- **Reference vs compiled probe.** [`oracles/memory-probe.mjs`](oracles/memory-probe.mjs)
  has 58 cases: 50 compared and 8 declared divergences.
  - Recorded: [`reference-crisp-darwin-arm64.json`](oracles/reference-crisp-darwin-arm64.json),
    [`compiled-crisp-host-darwin-arm64.json`](oracles/compiled-crisp-host-darwin-arm64.json)
    (UBSan),
    [`compiled-crisp-host-darwin-arm64-asan.json`](oracles/compiled-crisp-host-darwin-arm64-asan.json)
    (ASan+UBSan) and [`comparison.json`](oracles/comparison.json).
  - Result: **50/50 compared cases match in both builds**; the 8 divergences
    are recorded side by side.
  - Compiled side: `-std=c99 -pedantic-errors -O1
    -fno-sanitize-recover=all` with the console-host constants.
  - The cases cover:
    - variable byte images;
    - write-through;
    - the static block and fields, and the dlglib `D%+PAGE-!340` idiom;
    - error 8, 6, 10, 11, 12, 19, 20 and 26 paths;
    - 40-bit floats;
    - store ranges and compound assignment;
    - `PTR()` lower/upper/UTF-8 loops from stringlib and utf8lib;
    - copy semantics;
    - the IDEs' descriptor shifts (SDLIDE 1401-1410, 1449-1456, 1744-1753;
      TouchIDE 492-498, 514-520);
    - array layout and `$^b&(0)`;
    - LOCAL indirection and DIM LOCAL;
    - HIMEM after DIM.
- **Unit tests.** `tests/compiler-raw-memory-core.test.mjs`, in
  `test:compiler`, contains:
  - route refusals and compile-time refusals;
  - 36 probe cases replayed against the recorded reference, with
    descriptor/PTR cases also under ASan;
  - byte-image fixtures and runtime refusals;
  - the SYS API presence.

  Host-dependent cases (`variant-images`, `qword-store`) replay only on a
  host with its own reference record.
- **Audit.** `node scripts/audit-ide.mjs --upstream .build/BBCSDL` gives
  [`ide-audit.json`](ide-audit.json): 74 attempts, 74 refused, 0 C emitted.
  - The first refusal is unchanged by W3: SDLIDE 41:1 `SYS` on the native
    route, TouchIDE 9:4 `SYS`.
  - W3 removes refusals behind those first ones (see the inventory).
- **Inventory.** `node scripts/inventory-ide.mjs --upstream .build/BBCSDL --out
  <dir> --primary-only`, native/native-bbcsdl route, compared with
  [ide-inventory-20261204](../ide-inventory-20261204/README.md). Each count
  is SDLIDE / TouchIDE / libraries.

  | W3 group | Before | After |
  |---|---:|---:|
  | Indirection operator | 64 / 80 / 87 (231) | 0 / 0 / 2 (2) |
  | Address-of `^` / `PTR()` | 18 / 15 / 53 (86) | 0 / 0 / 0 (0) |
  | Raw memory / raw layout | 4 / 0 / 14 (18) | 4 / 0 / 24 (28) |
  | LOCAL of a system variable or indirection | 4 / 4 / 3 (11) | 3 / 4 / 2 (9) |

  The remaining counts are not W3 indirection.
  - **Indirection (2).** Both are sortlib line 7,
    `]^P% = p%% : [OPT 0:nop:] : *HEX 32`, which is the inline assembler.
    The inventory files its `]` under indirection.
  - **Raw memory (28).** These are raw-backed structures. Earlier refusals in
    the same statements hid 10 of them before.
    - SDLIDE: `ahead{}` addresses at 4664/4668/4677/4700.
    - dlglib: `PTR(d{}) =` re-pointing ×12, `DIM(s{})` ×11 and `^s{}`/`PTR(s{})`.
  - **LOCAL (9).**
    - LOCAL of system variables (`@vdu%!64`, `@vdu.l.x%`, `@char.x%`), which
      belong to W1a/W1b.
    - sortlib's `LOCAL DATA`.
    - SDLIDE 1671 `INPUT #F%, $^b&(0)`, which is not a LOCAL; the inventory
      files it there.

## What remains open

- **Raw-backed structures** (W1b, dlglib):
  - `^s{}`, `PTR(s{})`, `PTR(d{}) =`, `DIM(s{})`, `RETURN d{}`.
  - Structures need an image model with re-pointing; arrays need `PTR(a()) =`.
- **`^PROC` / `PTR(PROC)`** and indirect `FN(ptr)`: callable addresses.
- **Accumulator contents.** SDLIDE 4201 reads `$(Accs%%+4)` after
  `EVAL` to get the tokenised text. EVAL is refused (C4), and reading the
  accumulator is refused at run time; the two need to be designed together.
- **`INPUT #F%, $^b&(0)`** (SDLIDE 1671): an indirection as an INPUT# target.
- **keyptr/keybdq** (`!436`, `]428`) and the other interpreter fields: refused
  by name. The `*KEY` and keyboard-queue machinery would need host support.
- **System-variable addresses** (`^@vdu%`, `@vdu%!n`): W1a/W1b.
- **Hosts not run.** Windows (commit on demand is implemented, not run)
  and 32-bit hosts (`zero` = 0, 4-byte pointers; implemented, not run).
  Linux x86-64 numeric images have a separate reference record below.
- **`DIM p LOCAL` outside a PROC/FN** is refused at compile time. The
  reference gives error 12 at run time.
- **Strings of 64 KB and more** do not model the reference's `tmps` swap.

## Linux x86-64 numeric images (2026-12-05)

The pinned Linux x86-64 console and the macOS arm64 console produce different
numeric bytes for the same BASIC source. In BBCSDL `6c302988`,
`include/BBC.h` defines the x86 variant's real field as an extended
`long double` and the ARM field as a `double`. The type-10 cases in
`src/bbeval.c` (`loadn`) and `src/bbexec.c` (`storen`) copy ten bytes.
For a typed `#` variable, `storen` converts the expression to binary64.
For a `%%` store, it checks the integer conversion against the truncated real.

| BASIC observation | Linux x86-64 | macOS arm64 |
| --- | --- | --- |
| Low 32 bits of `d# = -1E-300` | `C2F8F359` | `C2F8F358` |
| Bytes 4–7 of `r(1) = 2.5`, followed by byte 8 | `A0000000 00` | `40040000 01` |
| First trapped integer overflow in `qword-store` | Line 6 | Line 7 |
| Line 4 of `write-through` on the reference | `NAN` | `1.5` |

That line places a nonzero x87 exponent next to a clear explicit integer bit.
A compiled Linux x86-64 program preserves those bytes in scalar and array
images. BASIC may inspect them, copy them, finish the value in either byte
order, or overwrite it by assignment. Reading the unfinished cell numerically
produces an explicit `unsupported-memory-access` refusal. The regression
requires the reference's full output including `NAN` and checks the compiled
output, refusal text and line. Printing or calculating with such a value
remains open.

Recreate the [numeric receipt](oracles/reference-numeric-crisp-linux-x64.json)
on Linux x86-64 with `node validation/ide-memory-20261204/oracles/memory-probe.mjs reference --numeric`
after building the pinned native console. The reference executable used here
had SHA-256 `6b677b4682056b06834e9e6b6b7ef9c821f4059b76780583203f85e05d8ad436`.
Run `node --test tests/compiler-raw-memory-core.test.mjs` to replay it.

## WASM memory profile

Both WASM targets use logical BASIC addresses for `PAGE`, `HIMEM` and
the addressable fields below in programs compiled without a guest
assembler. The profile keeps the ordinary WASM linear
memory budget. `HIMEM` starts 32 MiB above `PAGE`, aligns down to four
bytes, and accepts `PAGE + 512` through `&3000000`. That range uses the
compiled program's empty BASIC heap, with the C program and variables
stored separately. Raising `HIMEM` above an installed library's base
discards its linked definitions through the existing library runtime.

| Address | Access |
| --- | --- |
| `^@%`, `^A%` through `^Z%` | Aligned `!` reads and writes to the actual compiled static bindings |
| `PTR(@dir$)` through the end of its 256-byte slot | `$` reads a CR-terminated string and `$... =` writes bytes followed by CR |
| `^@dir$` | `!` reads the slot address |
| `^@dir$ + 4` | `!` reads and writes the directory descriptor's length, from 0 to 255 |

The SDL web host supplies the initial directory text when the program
first addresses its slot. After that, direct reads and `EVAL("@dir$")`
use the local descriptor. Unsupported addresses receive an explicit
runtime error. The directory slot detects a missing CR and rejects writes
that would extend past the slot. Word stores apply checked signed 32-bit
conversion.

Headless Chromium 151 on macOS ARM64 compared both compiled routes with
the pinned SDL web interpreter. The output matched byte for byte through
the 16 MiB aligned ceiling, reset of `A%` through `Z%`, a compound word
store, the separate bytes and length updates to `@dir$`, and the 32 MiB
ceiling. Direct WASM executions checked 11 limit and error cases on each
target, including fatal ceiling violations, out-of-range word stores,
unaligned addresses and directory slot overflow.

## WASM SDL allocation

`SYS("SDL_malloc")` and `SYS("SDL_free")` return distinct numeric handles.
Indirect `SYS` accepts one numeric argument and an optional `TO` integer
variable. Both forms share the program-owned byte heap used for clipboard
buffers. An invalid handle raises BASIC error 8 before the argument runs.
`DIM(s{})` reports the packed byte size of its format, including inline
arrays and nested structures. A `LOCAL` structure without a format raises
error 56 when queried.

Headless Chromium 151 on macOS ARM64 ran the pinned SDL web interpreter.
Its fixture allocated a 17-byte edit record through an `FN` wrapper,
wrote and read `node`, and freed the record through a second wrapper.
The same fixture checked the 41-byte size of a mixed format and the
12-byte size of its nested format. Both compiled WASM targets returned
the same values in direct execution. The compiled tests also check that
the named and indirect calls share a heap, freed blocks reject reads,
and an invalid handle leaves an argument's side effects unexecuted.

## WASM numeric structure views

Both WASM targets support `s{}` and `PTR(s{})` for the data address of
a numeric structure and `PTR(s{}) = address` for rebinding its format.
Taking an address materializes its bytes in program-owned storage below
`HIMEM`. The materialized storage lives until the program exits. A view
can also point at an address within a live `SDL_malloc` block. Bind and
access check the byte span, and views of overlapping bytes see each other's
updates. Nested numeric members and inline numeric arrays use the packed
layout. Formats with string members require a separate descriptor
implementation before they can be bound to nonzero addresses.

Assigning address zero keeps the format and causes member access to
raise error 56. Binding a format past the end of a block or accessing
bytes after `SDL_free` raises error 8. The tests cover the editor's
`RETURN` structure parameter, list reversal, a nested alias at an
interior address, a failed rebind, and released blocks.

A separate headless Chromium 151 run used SDLIDE's matrix walk and list
reversal from lines 4590–4669 with preloaded line hashes. The pinned SDL
interpreter and both compiled routes produced the same three edits. The
compiled routes sent keyboard polls and drew the results through the
revision 17 SDL web renderer.

## WASM string-array descriptors

`^lines$(index)` addresses an eight-byte descriptor `slot`. Both WASM
targets accept an adjacent `p%%!offset` or unary `!(p%%+offset)`. The first
word transfers the string payload directly between descriptor slots, or
clears the payload when assigned zero. The second word holds the visible
length. Word assignments run in source order, so the two words can be
copied on separate BASIC records.

The descriptor address follows its array storage through parameter binding
and `SWAP`. It expires when the last binding releases that storage. Taking
a new array address allocates a different logical range. Direct numeric
reads of the payload word are outside this profile. A length longer than
the current payload raises error 8 when the string is read. An ordinary
string assignment replaces the payload and length together.

Both compiled targets match a headless pinned SDL web interpreter fixture
for forward deletion, backward insertion, embedded NUL data and a
multidimensional array passed to a procedure. The WASM tests also replay
the three recorded descriptor shifts and check that stale addresses raise
error 8 after `LOCAL` storage goes out of scope.

The unchanged-source audit with browser file I/O first refuses SDLIDE's
native print command at 1567:1 and TouchIDE's `PTR(PROCinit)` at 919:13.
Both native emitted C outputs retain their previous SHA-256 hashes.

## WASM string byte views

`PTR(f$(index))` and `PTR(a$)` give logical addresses tied to the stored
string values. Byte and word reads use those views without exposing WASM or
renderer pointers. The compiled runtime can share a view between bindings
that share the same string storage. It invalidates the address when that
storage is released.

The headless pinned interpreter and both compiled targets agree on the
record’s line-number word, a high-bit byte, a signed word and repeated
address-of on the same element. Additional WASM tests cover a zero-padded
word and rejection of a released view.

For renumbering, `pointer%%?offset = byte%` can update a position within
the current string. The pinned SDL web interpreter and both compiled
targets preserve an ordinary assignment made before or after taking
`PTR`. The compiled tests also check that a write at the end of the string
raises BASIC error 8 and leaves its contents intact.

The Undo fixture compares mixed numeric and string records with the SDL
web interpreter. It checks bytes 0, 128 and 255, the carriage-return
terminator and surrounding elements after an `INPUT#` into
`$^out&(index)`. Both compiled targets also test bounded reads without
a terminator and reject a record that cannot fit.

Both locked-source audits emitted two native C files identical to the
previous audit. SDLIDE's first WASM refusal moved from `HIMEM` at 17:1 to
`SDL_SetWindowTitle` at 49:1. TouchIDE's file-enabled WASM audit moved
from `^A%` at 353:11 to `CHAIN` at 358:24. Its WASI recovery inventory
fell from 128 to 111 diagnostics, and SDLIDE's fell from 314 to 269,
including linked library code.
[Browser CHAIN reference](../ide-chain-20261204/README.md#browser-handoff-reference)

### WASM EVAL accumulator

`!332` reads the logical accumulator pointer at `&20000`. Literal
`]332` reads the accumulator and line-buffer pointers as the low and high
words. The buffer address is 65,536 bytes above the accumulator and
its contents remain outside the compiled memory profile.

An inline `IF EVAL(...) v$ = $(address)` or the matching first statement
of a block IF can read the accumulator snapshot produced by a successful
numeric evaluation. The read requires a pure address expression, a position
inside the snapshot, and a CR terminator inside those bytes. Ordinary
directory-slot reads still use the local descriptor.

The headless SDL memory fixture compares both compiled targets with
BBCSDL. It checks the pointer relationship, two forms of the guarded
read, and the exact result bytes. With browser file I/O enabled, the
unchanged SDLIDE audit advances from 152:45 to the palette read at
461:74. TouchIDE still reaches its string-array address at 492:7.

### WASM palette and VDU status

The headless SDL palette case compares both compiled targets with the
pinned interpreter. It checks the raw words after a VDU colour change,
the compound store's single evaluation of the offset, and the exact
canvas pixels before and after restoring entry zero. The same fixture
compares the graphics and text colour indices. The F2 case reads the
legacy expansion byte while a key definition is still delivering characters
and after it finishes.

The unchanged SDLIDE audit passes the palette statements at 461 and 478
and the VDU read at 927. Its next refusal is `LOCAL $$Accs%%` at 1090:27
on both WASM targets. TouchIDE's string-array address at 492:7 is unchanged.

### WASM LOCAL accumulator

`LOCAL $$address` in a procedure or function accepts the accumulator base
read via `!332`. It saves the readable `EVAL` snapshot, clears it for the
callee and restores it on a normal return. BBCSDL's `$$` terminates at the
first NUL. The compiled profile restores only snapshots whose bytes are
intact through the CR used by the guarded read. Error unwinding discards
abandoned saves. A different address raises BASIC error 8.

The scripted WASM test delivers a timer between the outer `EVAL` condition
and its guarded assignment. The timer and a nested procedure each evaluate
different text under their own `LOCAL $$`. Both execution routes read back
the three expected tokenised strings and resume the outer statement.
The headless SDL memory case also compares a routine using `LOCAL $$`
against the pinned interpreter.

The unchanged SDLIDE audit passes `LOCAL $$Accs%%` at 1090:27 and first
refuses `SDL_CaptureMouse` at 1270:14 on both WASM targets.
