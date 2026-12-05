# CrispLib in the Code tab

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

## Lower bound on signed 16-bit data

Pass a sorted array of integers from −32768 to 32767. The result gives
the zero-based insertion position and whether the key occurs. A repeated
key returns its first index. The optional search provider is loaded on
the first search. The worker copies up to 32767 elements per call.

```js
console.log(crispLib.lowerBoundI16([-9, -2, -2, 7], -2));
// {position: 1, found: true}
```

```python
from crisplib import lower_bound_i16
print(lower_bound_i16([-9, -2, -2, 7], 3))  # (3, False)
```

JavaScript accepts an Array or Int16Array. Python accepts a list or tuple.
Large sequences and out-of-range, fractional or boolean elements raise
a language error. The caller supplies the elements in nondecreasing order.

## Sort a signed 16-bit range in place

Use zero-based bounds. The first index is included and the limit is
excluded. The call validates the bounds and all elements before sorting.
The maximum length is 32,767. Empty ranges and singletons are valid.
Both workers load the 617-byte freestanding C sort on the first call.

```js
const readings = [90, 4, -2, 4, 1, -90];
crispLib.sortI16(readings, 1, 5);
console.log(readings); // [90, -2, 1, 4, 4, -90]
```

```python
from crisplib import sort_i16
readings = [90, 4, -2, 4, 1, -90]
sort_i16(readings, 1, 5)
print(readings)  # [90, -2, 1, 4, 4, -90]
```

JavaScript accepts an ordinary dense Array with data elements or an
Int16Array. Selected array slots must be writable for ranges of at least
two elements. Python takes a mutable list. Each call updates the original
container and returns JavaScript `undefined` or Python `None`.

## Decode a packed BCD byte

Use `crispLib.bcdDecode(value)` in JavaScript or import `bcd_decode` from
`crisplib` in Python. Each nibble holds a decimal digit. For example, the
clock-register bytes `0x23` and `0x59` decode to 23 hours and 59 minutes.

```js
const minutes = crispLib.bcdDecode(0x23) * 60 + crispLib.bcdDecode(0x59);
console.log(minutes); // 1439
```

```python
from crisplib import bcd_decode
print(bcd_decode(0x23) * 60 + bcd_decode(0x59))  # 1439
```

An integer outside 0–255 or a byte with a nibble above 9 returns `-1`.
Both languages raise a type error for booleans, strings and fractional values.

## Updating the embedded module

The source and generator are MIT-licensed and pinned to
[CrispLib 2bdbe435](https://github.com/CrispStrobe/CrispLib/tree/2bdbe4353e5dfaf697e3d3a36177d404c5c840b8).
Use the LLVM installation from Emscripten SDK 4.0.23 for an identical build.
Run the following from the Brickwright checkout with `CRISPLIB` set to
the pinned source directory and `WASM_CC` set to that SDK's Clang executable.

```sh
python3 "$CRISPLIB/tools/build-worker-sdk.py" overlay/scratch-gui/src/lib/crisplib-worker.js
cp overlay/scratch-gui/src/lib/crisplib-worker.js packages/scratch-gui/src/lib/crisplib-worker.js
```

The generated module includes the CrispLib and jsmn MIT notices and the inih BSD-3-Clause notice. The production session, worker
builders, and browser fixture can be replayed with CrispLib's
`tools/test-brickwright.mjs --integrated`.
