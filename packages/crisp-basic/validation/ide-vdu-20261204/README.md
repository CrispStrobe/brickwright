# VDU system structures, renderer memory and struct views (inventory W1b)

This step covers three groups of forms:

- the VDU system variables `@vdu%`, `@vdu{}`, `@char{}` and `@size{}`
  (member reads, assignment, LOCAL, struct copy from `@vdu{}` at SDLIDE
  4882, `DIM(@vdu{})` and `^@vdu.member`);
- whole structures passed to `SYS` (`pal{}`, `rc{}`, `ev{}`);
- the raw-backed structure forms the W3 memory step left open. These are a
  structure used as a value, `PTR(s{})`, `PTR(s{}) =`, `DIM(s{})` and
  `RETURN s{}` parameters (dlglib's `PROC_setptr`, SDLIDE's compare).

The contract is in the
[graphics ABI](../../docs/compiled-graphics-abi.md#renderer-memory-revision-5-operations-5053).
The reference is pinned BBCSDL 6c302988 on the native route (hosted memory
profile 1, `native-bbcsdl` numbers).

## Design

- **Where the bytes are.** On the native SDL route, the VDU variables, the
  palette and every block that `SDL_malloc` returns live in the renderer
  process, the pinned interpreter that owns the window. Any address that is
  not the program's own is treated as renderer memory:
  - the profile-1 reservation;
  - the static block;
  - a registered foreign region.

  Each access to renderer memory is one ordered request (revision 5,
  operations 50–53) after the output that precedes it. Nothing is mirrored.
  The only cached values are the two addresses that operation 50 reports,
  `@vdu%` and `@hpal%`. A store reaches the renderer before the next drawing
  request, which is when the reference's store would be visible to it.
- **Layout.** The layout is the pinned 64-bit one (`src/bbdata_arm_64.s`,
  `bin/wasm/bbcsdl.h`):
  - `@vdu%` points at vduvar.
  - `@vdu{}` is the 88 bytes from `_hrect` (vduvar−8) to `_sndqw`. Its
    members are in `vdufmt` order, where `hr%%` follows `hf%%` even though it
    sits at offset 0.
  - `@size{}` and `@char{}` are at vduvar+208 and +216.
  - Member lookup is `scanll()`'s, so `@vdu.hf%` names `hf%%`.

  The layout is in `src/compiler/vdu-variables.mjs`.
- **Provider policy** (`src/renderer-memory.mjs`). An access is admitted
  only inside a region the renderer reported or allocated:
  - the VDU block `[vdu−8, vdu+256)`;
  - the 1,024-byte palette;
  - `SDL_malloc` blocks, at the requested size, until `SDL_free`;
  - `SDL_GetClipboardText`'s text, read-only, `strlen+1` bytes, measured with
    operation 53.

  A region that overlaps the program's own ranges (sent with operation 50)
  is refused.
- **SYS structure arguments.** BBCSDL passes the structure's data address.
  The compiled program does the following:
  1. allocates a block in the renderer with `SDL_malloc`, so the policy
     admits it;
  2. writes the structure's bytes there;
  3. passes the block's address;
  4. reads the bytes back into the structure after the call;
  5. frees the block.
- **Struct views.** A structure becomes *bound* once its data has an
  address:
  - an existing structure, the first time it is used as a value or in
    `PTR(s{})`; it then gets heap bytes and its current values are written
    to them;
  - a re-pointed structure, through `PTR(s{}) = p`, which produces a new
    structure with the same format bound at `p`.

  From then on the bytes are the structure.
  - **Reads.** Every member access reads its bytes. This follows `loadn` and
    `loads`; a string member follows its descriptor.
  - **Write-back.** A changed member is written back (`storen`, `stores`
    with `allocs()`) before any of these: the next member access, any raw
    access, a `SYS` call, or the next statement.
  - **Overlapping formats.** Formats laid over the same bytes agree, so
    dlglib's `ctl{}` and `lb{}` share one block.
  - **Renderer memory.** Views of renderer memory work the same way through
    operations 51 and 52. That covers SDLIDE's linked list of
    `SDL_malloc`'d `edit{}` records.
  - **Nested structures.** A nested `a.b{}` used as a value is its offset
    in the parent, because `getvar` returns the format entry. This is why
    `lb{}+lb.sb{}` works.
  - **`RETURN s{}`.** On exit the formal's structure is copied back to the
    caller's slot, as `unret` does.

## Declared differences

- **Thread timing.** BBCSDL runs VDU output on its GUI thread. A reference
  read of a VDU variable straight after `PRINT` can see a value that has not
  been stored yet. Before operations 50–53 the dispatcher syncs that thread
  (`SYS "getcsr"`), so compiled reads always see the settled state, which is
  what the reference reads after `POS` or `VPOS`. All probes sync before
  they read.
- **Heap addresses.** A structure that was never used as a value has no
  heap bytes in the compiled program; DIM gives them in the reference. Its
  address is assigned when first taken. Differences between addresses
  within one structure are exact.
- **Refusals.** These forms are refused:
  - a string member of a structure whose data is in renderer memory (its
    descriptor would name the renderer's heap);
  - `^s{}` (the compiled program has no descriptor);
  - `PTR()` of a member or of a structure-array element;
  - a structure inside an expression passed to `SYS`.

## Verification

- **Console struct views** (`oracles/struct-probe.mjs`): 10 cases against
  the native console reference matched 10/10, under both UBSan and
  ASan+UBSan. The cases are dlglib's overlay of `ctl{}` and `lb{}` with
  strings, SDLIDE's linked-list reversal, nested offsets, copying into a
  view, `PTR() =` with no PROC, a LOCAL view, a null view, and `DIM()` of a
  LOCAL with no format (error 56). The records are
  `oracles/struct-*.json`; `tests/compiler-vdu-core.test.mjs` replays them.
- **Native SDL renderer** (`tests/native-sdl-vdu.test.mjs`). These outputs
  equal the reference's byte for byte (`scripts/run-sdl-native.mjs` with
  `CRISP_BASIC_VDU_STDOUT=1`):
  - `DIM()`, palette reads and writes through `SYS "SDL_memcpy", pal{}`,
    with `@hpal%` …;
  - `rc{}` from `@vdu.hr%` after `VDU 24`;
  - `^@vdu.member` offsets;
  - a four-record `SDL_malloc` linked list walked, reversed and freed through
    struct views.

  The provider refuses accesses outside a region and after `SDL_free`. An
  earlier probe also matched the synced reference for `@char`, `@size`,
  `@vdu%!n`, `OR=` on `@vdu.m.c&`, LOCAL `@char.x%`, `DIM s{}=@vdu{}`,
  struct copy in both directions, and `!@hpal%`.
- **Unit tests** (`tests/compiler-vdu-core.test.mjs`): operation counts,
  the layout resolver, the region policy (open, reads and writes at region
  edges, read-only clipboard text, `SDL_free`, overlap refusal), compile
  shape and refusals.

- **Suites on the rebased head** (onto `work/ide-escape-20261204` 89a030a):
  `test:compiler` is green except two RP2040 and cross-build tests. Those
  need an `arm-none-eabi` newlib that this machine does not have, and they
  fail the same way without this change. Three `native-sdl-graphics` tests
  failed when the whole suite ran in parallel, because each compares
  temporary-directory listings and the parallel run left extra ones behind.
  Run serially, `native-sdl-graphics`, `native-sdl-vdu` and `native-sdl-sys`
  pass 16/16. `struct-core` expectations were updated: a struct value and
  `DIM(s{})` now compile under profile 1, and every other profile refuses
  them with `unsupported-memory-profile`.
- **Not run:** the browser suite. Operations 50–53 and `SYS` exist only on
  the native pipe, and the browser pack does not offer them.
- **IDE audit** (`ide-audit.json`): the first native refusals are SDLIDE
  137 (`EVAL`) and TouchIDE 34 (`INSTALL` library loading). TouchIDE 13
  (`SYS "SDL_PushEvent", ev{}`) is no longer a refusal: the structure goes
  through the renderer, with operation 52 carrying the bytes in and
  operation 51 carrying them back. No new operation-22 sub-operation is
  needed.

## Inventory (`--primary-only`, native/native-bbcsdl)

| Program | Base 8276408 | After |
|---|---:|---:|
| SDLIDE | 644 | 356 |
| TouchIDE | 239 | 48 |
| dlglib | 393 | 129 |
| script | 58 | 35 |
| sortlib | 14 | 8 |
| stringlib | 3 | 3 |

The base column includes items other merged steps fixed. Every
`@vdu`/`@char`/`@size`, SYS-structure, structure-value, `PTR(s{})`,
`PTR(s{}) =`, `DIM(s{})` and `RETURN s{}` item is gone.

## Open

- **`PTR(a()) =`**: dlglib 488–573 and 1161–1162, 10 items. Re-pointing an
  array needs arrays that alias raw memory. Compiled arrays are passed by
  value and copied back, so they cannot share storage, and this is still
  refused.
- **Other items, not part of W1b:**
  - `^PROC`/`^FN` (18 in dlglib) and `PTR(PROC)` (TouchIDE 919);
  - `^` of a whole array (stringlib);
  - `ON SYS`;
  - the SDL_ttf names in `script`;
  - `SYS "system"`;
  - SDLIDE's `]428` keyboard-queue injection (4820–4824).
