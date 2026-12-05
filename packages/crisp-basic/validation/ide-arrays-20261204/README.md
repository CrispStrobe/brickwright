# Array aliasing: `PTR(a()) =`, `PTR(a())`, `^a()` and RETURN pointers

This step compiles the array forms that the W3 memory step and the W1b
struct-view step left refused:

- `PTR(a()) = p`, which re-points an array name (dlglib 488–573 and
  1161–1162);
- `PTR(a())` reads, including the null and LOCAL markers;
- `^a()`, the address of the array's pointer slot (stringlib 104 and 127,
  `FN_split`);
- a whole array given to a `RETURN` scalar parameter (dlglib
  `PROC_setlistboxarray(D%, I%, RETURN a%%, N%)`, called by SDLIDE with
  `style$()`), and how all of these interact with array formals.

The reference is pinned BBCSDL 6c302988 on the native route (hosted memory
profile 1, `native-bbcsdl` numbers). `^PROC`/`^FN`/`PTR(PROC)` were dropped
from this step: a separate step takes indirect calls.

## The reference's model

- An array name holds a pointer (bbexec.c `TPTRL`, bbeval.c `TPTRR`):
  0 means undimensioned, 1 is the LOCAL marker, anything else is the address
  of a descriptor. `arrlen()` (bbmain.c) reads the descriptor: one byte of
  dimension count, one uint32 extent per dimension, then the row-major data.
  `PTR(a()) = p` stores p into the slot and nothing else; `getvar()` must
  find the name first (error 26 otherwise), and a string value is error 6.
- `DIM` of a name whose slot is 0 (an `ILOAD`, so only the low word is
  tested) allocates a new descriptor in the heap at `pfree|3`. A slot of 1
  allocates on the stack (LOCAL DIM). Any other slot is a re-DIM: the
  descriptors must match byte for byte (error 10 otherwise).
- Heap arrays are never freed. A pointer stored somewhere (dlglib keeps them
  in its control records, `lb.cols%%`, `lb.array%%`, `lb.sel%%`) stays valid
  after the name that created the array has been restored by ENDPROC.
- Array formals save and restore the slot. A RETURN formal copies the slot
  back. `procfn()` loads a whole-array actual given to a RETURN *scalar*
  formal as ATYPE (the pointer, `%%` on 64-bit hosts), and copies the
  formal's value back into the slot at exit, re-pointing the caller's array.
  A LOCAL marker actual is error 14.
- `^a()` (`getput()`) creates the name and yields the slot's address.

## Contract

Compiled arrays keep their host storage (`cb_array` with shared, counted
storage, as array parameters already use). Raw memory gives an array an
*image*: its descriptor and element bytes in the heap (W3). This step adds:

- **Re-pointing** (`cb_raw_array_repoint`). The value is converted as
  `expri()` converts. Then:
  - 0 makes the name undimensioned (a present null binding); 1 makes it a
    LOCAL marker, so a following DIM is scoped to the executing routine as a
    LOCAL DIM is.
  - The descriptor address of an existing array image binds the name to
    that array's storage. Both names then see every element, a SWAP, a DIM
    check and a SUM exactly as two slots holding one pointer do.
  - Any other address must hold a descriptor inside the heap (dimension
    count 1–32, extents 1 to 2³¹−1, data within the reservation, no overlap
    with another image or pointer slot). The name gets new storage whose
    values are decoded from those bytes, registered as an image at that
    address. W3's coherence rules then hold in both directions: raw writes
    to the element bytes decode into the array, and element assignments are
    encoded before any raw access reads them. The descriptor bytes stay
    read-only while the image exists.
- **Bytes outlive storage.** When an array that has an image is freed (its
  last binding restored or re-pointed), every element is written to its
  bytes first, string elements through `allocs()`. A stored pointer
  re-pointed later adopts those bytes and gets the values back, which is
  what the reference's never-freed heap arrays give.
- **`PTR(a())`** is the descriptor address (creating the image), 0 for a
  present null name, 1 for a LOCAL marker, and error 26 for an unknown name.
- **`^a()`** gives the name an 8-byte (4 on 32-bit hosts) slot in the heap.
  Reads see the current pointer. Writes re-point the array, so
  `]^a%() = PTR(b%())` aliases. A write that leaves the low word zero makes
  the name undimensioned, which is how DIM reads stringlib's
  `!^a$() = 0`; the slot keeps the written bytes until the array changes.
- **RETURN scalar with a whole-array actual.** The caller passes the
  pointer in a `%%` cell (`%` on 32-bit hosts) and re-points the array from
  that cell after the call. A string formal is error 6; a LOCAL marker
  actual is error 14.
- **Fast path.** None of this is emitted unless a program uses one of these
  forms. `CB_ARRAY_REFERENCES` is switched on for them (shared storage is
  required to alias). The slot check in `cb_raw_prepare` costs one test of
  a zero count when no `^a()` exists. Programs without raw memory are
  unchanged.

### Routes

Only hosted memory profile 1 (native target, `native-bbcsdl` numbers) has
addresses. Every other route refuses these forms with
`unsupported-memory-profile`, as it refuses every W3 form, and a whole
array given to a RETURN scalar keeps `unsupported-array-argument` there.
Exactness off profile 1 would need the reference's addresses, which those
routes do not have: `PTR()` values are printed and compared by programs.

### Refused (run time, `unsupported-memory-access`, exit status 1)

- Re-pointing at another array's descriptor whose element type differs
  (the reference reinterprets the bytes; `RETURN a%()` with a `b$()` actual
  stays refused at compile time for the same reason).
- An address outside the heap, below `&10000`, overlapping another image
  (for example a scalar's `^x%`) or a pointer slot, or bytes that are not a
  descriptor (dimension count 0 or above 32, extent 0).
- Writing an array's descriptor bytes while it has an image (W3's rule).

At compile time `PTR(x) =` stays refused for scalars, strings (`PTR(a$) =`)
and elements.

### Declared differences

- **Re-pointing reads the descriptor when `PTR() =` runs.** The reference
  reads it at each access, so a program that fills in a descriptor after
  re-pointing at it gets a refusal (dimension count 0) instead of the
  later layout.
- **Use of a name after a partial slot write.** After `!^a$() = 0` the
  reference's slot holds a pointer with only its high word left; DIM treats
  it as empty, but any other use would read memory at that pointer. The
  compiled name is undimensioned, so such a use is error 14
  `Bad use of array`.
- **Addresses** differ as W3 declares (images are created when an address
  is first taken, not at DIM). Differences and equalities between addresses
  of one array are exact.
- **LOCAL DIM storage.** The reference frees a LOCAL-DIMmed array's stack
  bytes at return; a pointer kept to them dangles there. Compiled images
  are never reclaimed from the heap, so such a pointer still reads the last
  values.

## Verification

All on macOS arm64 (Darwin 25.2, Apple clang), 2026-12-04.

- **Reference probe** ([`oracles/array-probe.mjs`](oracles/array-probe.mjs)):
  33 cases against the native console reference (`.build/crispbasic-native`
  from the pinned BBCSDL, driven by `createNativeSession`); 31 compared and
  2 declared refusals.
  - Records: [`array-reference-crisp-darwin-arm64.json`](oracles/array-reference-crisp-darwin-arm64.json),
    [`array-compiled-crisp-host-darwin-arm64.json`](oracles/array-compiled-crisp-host-darwin-arm64.json)
    (UBSan),
    [`array-compiled-crisp-host-darwin-arm64-asan.json`](oracles/array-compiled-crisp-host-darwin-arm64-asan.json)
    (ASan+UBSan), [`array-comparison.json`](oracles/array-comparison.json).
  - Result: **31/31 compared cases match byte for byte in both builds**;
    both declared refusals refuse.
  - The cases cover two names over one array (integer, string, 2-D real),
    the null and LOCAL markers, unknown names (error 26), re-pointing to 0
    then DIM, same-shape and different-shape re-DIM (error 10), dlglib's
    488 idiom across two calls, `PROC_setlistboxarray`'s PRIVATE
    `t$()`/`s&()` with a struct view, `RETURN p%%` with a whole array (also
    from an FN, and changing the pointer), plain and RETURN array formals
    re-pointed in the body, a hand-built descriptor in a DIM block (1-D and
    2-D, both directions), data that outlives its LOCAL binding (numbers
    and strings), `^a()` reads, writes and stringlib's split idiom, SWAP of
    an aliased name, re-pointing in a loop, error 14 on a null name and on a
    LOCAL marker given to a RETURN scalar, error 20 for a RETURN `%` formal
    given a 64-bit pointer, error 6 for a string value and
    for a string RETURN formal, and dlglib 1161–1162 with W1b struct views.
- **Unit tests** (`tests/compiler-arrays-core.test.mjs`, added to
  `test:compiler`): compile shape, the fast path staying untouched,
  route refusals, and every probe record replayed (UBSan; ASan+UBSan for
  the cases that free, share and re-adopt storage).
- **Library linkage**: stringlib `FN_split` moved from the refused
  boundary cases to the BBCSDL-native linkage cases
  (`tests/compiler-library-linkage-cases.mjs`); it matches the reference.
- **Suites**: `npm run test:compiler` on da2740e: 3,243 tests, 3,209
  passed, 31 skipped, 3 failed. Two are the RP2040/cross-build tests that
  need an `arm-none-eabi` newlib this machine does not have (they fail the
  same way without this change). The third was
  `compiler-return-parameter-core`'s list of RETURN actuals that must be
  refused: `a%()` given to `RETURN x%` is now the reference's pointer
  actual on profile 1 (and gives error 20 there, as the reference does,
  probe `return-scalar-int32`), so the test now expects the refusal on
  wasm32-wasi; it passes 16/16. `compiler-library-linkage` passes 11/11
  with `FN_split` moved to the matched cases.
- **IDE audit** ([`ide-audit.json`](ide-audit.json), `node
  scripts/audit-ide.mjs --upstream .build/BBCSDL`): 74 attempts, 74
  refused, 0 C emitted. The first native refusals are unchanged: SDLIDE
  137:27 (`EVAL`) and TouchIDE 37:24 (`@ox%` assignment).
- **Inventory** (`node scripts/inventory-ide.mjs --upstream .build/BBCSDL
  --out <dir> --primary-only`), before ([`inventory-before`](inventory-before/tables.md),
  escape 9174433) and after ([`inventory`](inventory/tables.md)),
  native/native-bbcsdl:

  | Program | Before | After |
  |---|---:|---:|
  | SDLIDE (linked) | 147 (116) | 134 (108) |
  | TouchIDE (linked) | 33 (13) | 33 (13) |
  | dlglib | 93 | 83 |
  | stringlib | 3 | 1 |
  | sortlib | 8 | 8 |
  | script | 29 | 29 |
  | fnusing, utf8lib | 0 | 0 |

  Gone: all 10 dlglib `PTR() =` items (488, 505, 507 ×2, 536, 537, 554,
  573, 1161, 1162), SDLIDE's 5 `PROC_setlistboxarray(…, style$(), …)` calls
  (2233, 2234, 2257, 3114, 4716) and stringlib's 2 `^a$()` items (104,
  127). No refusal appeared that an earlier one had hidden. The wasm32-wasi
  counts are unchanged (they refuse every raw form).

## Open

- **Element-type reinterpretation** through a shared descriptor (`PTR(b&()) =
  PTR(a%())`, `RETURN a%()` with `b$()`), refused.
- **Structure arrays** (`PTR(s{()}) =`, `^s{()}`) and `PTR(a$) =` /
  `PTR(a$(i)) =` (re-pointing a string's bytes) are not in this step.
- **Arrays in renderer memory or foreign memory**: refused (an image must be
  in the reservation).
- **`^PROC`/`^FN`/`PTR(PROC)`** and indirect `PROC(p)`/`FN(p)` calls: a
  separate step.
- **Hosts not run**: x86-64 and 32-bit hosts (4-byte slots and cells are
  implemented, not run), Windows.
