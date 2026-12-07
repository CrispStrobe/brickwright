# CrispLib CRC and signed-16 search on the joined compiler

On Linux x86-64, both opt-in modules pass the supplier’s own programs, expected outputs and missing-provider checks. The compiler checkout used for the original replay was `af63a438c4044827ed0f525c4d191b1e2390e1d9`. Its Git tree `e3ca7354a12dc34fb6ea48e169a1763515b31e6e` exactly matches [the public integration checkpoint](https://github.com/CrispStrobe/crispbasic/commit/ce85784be49af525a2295563e36aa61e61e69fac). The tested `src/compiler` tree is `1801732f66510ecf4ad4d0dd473a0f1e0b5eb65d`. The subsequent CLI changes improve option diagnostics and leave that compiler tree unchanged.

| Execution route | CRC-16/CCITT-FALSE | Signed-16 lower bound |
| --- | --- | --- |
| Clang 19.1.7, rich C99 and compact C89 | Both profiles passed the BASIC example and all seven shared vectors. Rich C99 also passed trapped type errors and argument-order checks. | Both profiles passed the nine-case example, twelve shared vectors and five capacity cases. |
| Emscripten 4.0.23 standalone Wasm in Node/WASI v24.22.3 | Example and seven vectors | All three suites |
| ACK EM22 and EM44 on the EM interpreter | Both passed | All three suites on both machines |
| ACK Linux i386 in QEMU 10.0.13, CP/M 8080 in cpmemu | Both passed | All three suites on both machines |
| Linux x86-64 BBCSDL interpreter, native SYS adapters | Example, seven vectors and trapped-error program | All three suites |
| Chromium 151.0.7922.34, stock interpreter in a Worker | Example, seven vectors and trapped-error program | All three suites |

The first five rows account for **34 executable output comparisons**. The Chromium row adds **five Worker comparisons** through the supplier’s standalone BASIC implementation. The C99 and C89 builds use `-pedantic-errors` and link the real SDK translation units. The search example runs with CP/M’s original 512-byte stack. The larger shared-vector and capacity search programs use the supplier's 4096-byte per-program startup. These are emulator executions.

The 36 additional Linux ASan/UBSan runs feed an owned string into both CRC arguments, both midpoint arguments and each of the four search-step positions. A ninth probe nests the two reporters in a string expression. Every probe ran under both rich numeric profiles with one and 25 caught failures. Each result had one live allocation and zero pending call records at both counts, error 6 at BASIC line 60, and the expected count of earlier argument side effects. The ownership harness uses GCC 14.2.0, explicit allocation counters and `detect_leaks=0`.

As a separate check, Chrome and Node imported the public `browser.mjs` entry and emitted byte-identical C for the same source and filename on `native`, `compact-host`, `em22`, `em44`, `wasm32-wasi` and `wasm32-brickwright`. Linking *both* modules in the rich and compact host builds printed `63457,-2`:

```basic
PRINT ;FNclcrc16(65535,FNclsearchmid(0,100));",";FNclsearchstep(0,3,-32768,0):END
```

## Reproduction

Use an unmodified [CrispLib SDK at 942ab904](https://github.com/CrispStrobe/CrispLib/tree/942ab904cd0d10dc0ec537fba107e38b28bbd953). From this CrispBASIC checkout, set `SDK` to its absolute path. The adapter invokes the BBC BASIC fixtures in the supplier’s `tools/test-basic-logo.py` and `tools/test-search-basic-logo.py` directly on this checkout. It skips only the SDK’s historical step that clones and patches an older compiler.

```sh
git clone https://github.com/CrispStrobe/CrispLib "$SDK"
git -C "$SDK" checkout --detach 942ab904cd0d10dc0ec537fba107e38b28bbd953
V=validation/crisplib-consumer-20261205
python3 "$V/replay.py" "$SDK"
CC=gcc node "$V/ownership.mjs" "$SDK"
```

To repeat the entire execution matrix, set the paths below to your installed tools. `BASIC_NATIVE` is the Clang-built Linux BBCSDL executable. `BASIC_WASM` contains the stock interpreter’s `crispbasic.mjs` and `crispbasic.wasm`. Install Python Playwright for the browser replay. The `--clang-dispatch` option selects the native SYS adapter calling convention used for this run.

```sh
python3 "$V/replay.py" "$SDK" --cc clang --basic-native "$BASIC_NATIVE" --clang-dispatch \
  --emcc "$EMCC" --ack-sdk "$ACKDIR" --ack-boot "$CPM_BOOT" \
  --i386-runner "$QEMU_I386" --cpm-runner "$CPMEMU" \
  --basic-wasm "$BASIC_WASM" --chromium "$CHROMIUM"
```

| Replay input | Immutable identity |
| --- | --- |
| CrispLib SDK Git tree | `498ef367f71db49e50d9d2643d3111e801d962e5` |
| ACK SDK Git commit | `734ac2999c30323dda7d699130ee4fa4abbd3ff5` |
| ACK Linux x86-64 SDK archive SHA-256 | `1f3e0901753d0369ea7d49a612a2481bbcf364022eb8ea7c944433eebb9cac1a` |
| ACK CP/M startup source SHA-256 | `0da23993c34b526d7f9877652b0d30520f7cffc20ad0d7e98b97b12d89398178` |
| Native interpreter SHA-256 | `eb76a36d31c852a089a3edb30e4e549293fae84c860cf8b3ab41567b6e447ba9` |
| Stock interpreter Wasm / JS glue SHA-256 | `0a6a56cde38da0287d677aaa2f0beddc7c6cd938a5a56b34683b88f6e7e81031` / `66bc29cf09a830d0b2731243d3345c4ee10a4030a6c0167ae0581b27cace5f92` |

## Two providers in one Spectrum ROM

The real CLI emitted compact C for `zx-spectrum-rom` with both opt-ins. SDCC 4.2.0 #13081 compiled the SDK’s `c/core/crc16.c` and `c/core/search.c` as separate Z80 objects. The normal ROM builder linked them with the generated application and checked its reset vector, Intel HEX address range, RAM usage and 16 KiB image. The resulting SHA-256 was `073e53bdae4ad088de5a454d8cf56c510e3785ae91ded572daadc8ccc5d55e48`.

The Z80 in [bw-board at b63701e5](https://github.com/CrispStrobe/bw-board/tree/b63701e58f47b949503a0779eb8453bab3262c91) booted the image from reset, wrote `10673 11 30 -1` to Spectrum video RAM and halted. The first value is the standard CRC of `123456789`. The SDK’s search routine returned index 1 / found 1 for a duplicated −3, then insertion index 3 / found 0 for an absent key. A seed of 65536 returned −1, exercising the signed32 BASIC to 16-bit target boundary. The replay compares eight ULA scanlines per result character against fixed glyphs.

```sh
SDCC=sdcc node "$V/spectrum.mjs" "$SDK" "$BW_BOARD"
```

## CRC, signed search and signed sort in one Spectrum ROM

At [CrispBASIC checkpoint `7d0eea8`](https://github.com/CrispStrobe/crispbasic/commit/7d0eea84a552304b7e711b925b8332baacbcf595), the Spectrum CLI emitted one compact program using all three opt-ins. SDCC 4.2.0 #13081 built three separate Z80 objects from the [CrispLib source used by PR #95](https://github.com/CrispStrobe/CrispLib/tree/08c26a51778de3a2a2a24c6f5822eb4b8474a530). The regular Spectrum ROM builder linked and verified a 16,384-byte image, SHA-256 `6f88f51a72c3ec05d90443e28b6f810d70e05dbd1376fe9f8be2f9a84859723b`.

The pinned Z80 booted from reset and halted after printing these three rows:

```text
10673 0
-32768 -3 -3 32767
11 30
```

The first row contains the CRC of the ASCII bytes for `123456789` and the successful sort status. The second row is the signed ascending order of the input `32767, -3, -32768, -3`. In the third row, the first pair gives index 1 and found flag 1 for the duplicate −3. The second pair gives insertion index 3 and found flag 0 for 20. The replay constructs its expected screen from these fixed results and glyphs, then compares all 6,144 bitmap bytes and all 768 attributes. The earlier two-provider replay also reproduced its original ROM hash and output using its own pinned SDK.

With the same pinned emulator checkout as above and a separate SDK checkout for sort:

```sh
git -C "$SORT_SDK" checkout --detach 08c26a51778de3a2a2a24c6f5822eb4b8474a530
SDCC=sdcc node "$V/spectrum.mjs" "$SORT_SDK" "$BW_BOARD" --sort
```
