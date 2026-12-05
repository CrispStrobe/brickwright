# CRC-16 in the Code tab

The JavaScript and Python console workers ship CRC-16/CCITT-FALSE offline.
Their standard check for the nine ASCII digits is 10673 (0x29B1).

```js
console.log(crispLib.crc16([49, 50, 51, 52, 53, 54, 55, 56, 57]));
```

```python
from crisplib import crc16
print(crc16(b"123456789"))
```

Use the previous result as the second argument to continue a checksum. For a
single byte, call `crispLib.crc16Byte(state, octet)` or import
`crc16_byte(state, octet)` from the Python module. Inputs are bytes in the
range 0–255 and unsigned 16-bit states. Invalid arguments raise a language
error. Both workers instantiate the same freestanding C implementation on
the first byte update. Each worker owns its instance.

## Updating the embedded module

The source and generator are MIT-licensed and pinned to
[CrispLib 603ef058](https://github.com/CrispStrobe/CrispLib/tree/603ef05816651709923d7258cf01507083f92bf4).
Use the LLVM installation from Emscripten SDK 4.0.23 for an identical build.
Run the following from the Brickwright checkout with `CRISPLIB` set to
the pinned source directory and `WASM_CC` set to that SDK's Clang executable.

```sh
python3 "$CRISPLIB/tools/build-worker-sdk.py" overlay/scratch-gui/src/lib/crisplib-worker.js
cp overlay/scratch-gui/src/lib/crisplib-worker.js packages/scratch-gui/src/lib/crisplib-worker.js
```

The generated module includes the MIT notice. The production session, worker
builders, and browser fixture can be replayed with CrispLib's
`tools/test-brickwright.mjs --integrated`.
