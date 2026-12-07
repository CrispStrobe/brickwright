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

## Replay a sequence from an integer seed

The Code-tab workers expose the first Wichmann–Hill component as a small,
deterministic generator for examples and simulations. Choose a seed from
1 to 30,268 and pass each result to the next call. Reusing the starting seed
reproduces the sequence. Each caller keeps its own state.

```js
let state = 1;
state = crispLib.prngNext(state); // 171
console.log(crispLib.prngNext(state)); // 29241
```

```python
from crisplib import prng_next
state = prng_next(1)  # 171
print(prng_next(state))  # 29241
```

Out-of-range integers return zero, including inputs wider than Wasm i32.
Fractional values and booleans raise `TypeError`. JavaScript accepts integer
`Number` values, and Python accepts `int`. Valid calls use an independent
279-byte freestanding Wasm module with no imports or initial memory pages.

## Decode hexadecimal text into an existing buffer

Each pair of ASCII digits represents one byte. Both upper- and lowercase
A–F are accepted. Supply a string of up to 65,534 characters and a
destination with space for half as many bytes. The return value counts the
bytes written. Empty input returns zero. The suffix of the destination
keeps its previous contents.

```js
const out = new Uint8Array([7, 7, 7, 7]);
const written = crispLib.hexDecodeInto("00ff80", out);
// written === 3, out contains [0, 255, 128, 7]
```

```python
from crisplib import hex_decode_into
out = [7, 7, 7, 7]
written = hex_decode_into("00ff80", out)
# written == 3, out == [0, 255, 128, 7]
```

Input must contain an even number of hexadecimal digits. A prefix,
whitespace, or any other character raises JavaScript `SyntaxError`.
A short output buffer or an input beyond the worker limit raises
`RangeError`. Python raises `ValueError` for each of these cases.
Both workers raise `TypeError` for incompatible container types and
preserve the caller's output on failure.

## Count tokens and read their source spans

`crispLib.jsonTokens(text, capacity)` and `crisplib.json_tokens(text, capacity)`
count tokens in a string of up to 127 ASCII characters. Supply from zero to
12 token slots. An object, array, key, string or primitive uses one slot.
Empty input yields zero. The tokenizer follows the upstream jsmn strict-mode
rules. For example, it accepts multiple roots and a trailing array comma,
and a top-level number needs a trailing delimiter. Use a JSON validator
when the application needs full JSON grammar checking.

Use `jsonTokenField(text, index, field)` in JavaScript or
`json_token_field(text, index, field)` in Python to inspect a token.
Each call parses with 12 slots. Tokens start at index zero in source order.
Field 0 gives the kind (object 1, array 2, string 3, primitive 4), fields
1 and 2 give the start and exclusive end offsets, and field 3 gives the
direct child count. A string span excludes its quotes and retains escapes.

```js
const text = '{"names":["Ada"]}';
const count = crispLib.jsonTokens(text, 4); // 4
const start = crispLib.jsonTokenField(text, 3, 1);
const end = crispLib.jsonTokenField(text, 3, 2);
console.log(text.slice(start, end)); // Ada
```

```python
from crisplib import json_tokens, json_token_field
text = '{"names":["Ada"]}'
assert json_tokens(text, 4) == 4
start = json_token_field(text, 3, 1)
end = json_token_field(text, 3, 2)
print(text[start:end])  # Ada
```

Both APIs return −1 for invalid syntax or an unsupported character,
−2 for incomplete input, −3 when the token slots fill, and −4 for a
length, capacity, token index or field outside the profile. Incorrect
argument types raise `TypeError`. Input may contain printable ASCII,
tab, carriage return and line feed.

## Read a value from an INI document

```js
const config = "[display]\ncolor=blue\n";
console.log(crispLib.iniLookup(config, "display", "color", 4)); // blue
```

```python
from crisplib import ini_lookup
assert ini_lookup("[display]\ncolor=blue\n", "display", "color", 3) == -3
```

An empty section string selects global keys. The optional fourth argument gives the maximum value length in bytes (default 127). A successful call returns a string, including the empty string for an empty value. Errors return −1 for malformed input, −2 for an absent key, −3 for insufficient capacity and −4 for a length or capacity outside the profile. Names are case-sensitive. The first matching assignment wins, and parsing continues to validate the whole document. Section, key, two LF separators and the ASCII document together may occupy 127 bytes. Each query name may occupy 31 bytes.

## Multiply signed Q8.8 values

Pass two integers from −32768 to 32767. They represent fixed-point values in units of 1/256. For example, 384 represents 1.5 and −128 represents −0.5. The result uses the same scale. Products round to the nearest raw integer with halfway cases rounded away from zero. Overflow returns 32767 or −32768 according to the sign of the product.

```js
console.log(crispLib.q8MulSat(384, -128)); // -192 represents -0.75
console.log(crispLib.q8MulSat(-1, 128));   // -1 after rounding a negative half step
```

```python
from crisplib import q8_mul_sat
assert q8_mul_sat(384, -128) == -192
assert q8_mul_sat(-32768, -256) == 32767
```

JavaScript checks both operands before Wasm integer conversion. Values outside the signed 16-bit range raise `RangeError`, and noninteger inputs raise `TypeError`. Python requires `int`, rejects booleans and floats with `TypeError`, and raises `ValueError` for out-of-range integers.

## Decode a Base64 payload

Each worker accepts the standard Base64 alphabet, with `=` padding for a final one- or two-byte group. The unused bits in the last digit must be zero. For example, `Zg==` decodes to the single byte 102. The decoder rejects `Zh==`, embedded whitespace, missing or extra padding, and the URL-safe characters `-` and `_`.

```js
const payload = new Uint8Array(3);
const n = crispLib.base64DecodeInto("AID/", payload); // 3 bytes: 0, 128, 255
console.log(crispLib.crc16(payload.subarray(0, n)));  // 51700
```

```python
from crisplib import base64_decode_into, crc16
payload = [0] * 3
n = base64_decode_into("AID/", payload)
print(crc16(payload[:n]))  # 51700
```

The limit is 65,532 input characters and 49,149 decoded bytes. Empty input returns zero. The function writes only the decoded prefix. Malformed input raises JavaScript `SyntaxError`. Exceeding the input limit or passing a short destination raises `RangeError`. Python reports these cases with `ValueError`. Incompatible argument types raise `TypeError` in both languages. On failure the caller's entire destination retains its original contents.

## Encode bytes as Base64

The JavaScript console takes a `Uint8Array`, including a view into a larger array. Python takes `bytes`, a list or a tuple of integers from 0 to 255. Each call returns a string in the standard Base64 alphabet. One trailing byte produces two padding characters, and two trailing bytes produce one. Empty input returns an empty string.

```js
const text = crispLib.base64Encode(Uint8Array.of(0, 255)); // "AP8="
const bytes = new Uint8Array(2);
console.log(crispLib.base64DecodeInto(text, bytes), bytes[1]); // 2 255
```

```python
from crisplib import base64_encode, base64_decode_into
text = base64_encode(bytes([0, 255]))
output = [0, 0]
assert text == "AP8=" and base64_decode_into(text, output) == 2
assert output == [0, 255]
```

The worker accepts up to 49,149 source bytes, which produce 65,532 characters. It copies the input to the encoder's private Wasm memory and preserves the caller's data. Excess input raises `RangeError` in JavaScript and `ValueError` in Python. Python rejects noninteger elements (including booleans) with `TypeError` and out-of-range integers with `ValueError`.

## Calculate CRC-8/SMBUS

Start with state zero. Pass each byte and the previous result to the byte
step, with the state as the first argument. The result for the ASCII bytes
of `123456789` is 244 (0xF4). Feeding that byte into the same state gives
the zero residue.

```js
const packet = new Uint8Array([49, 50, 51, 52, 53, 54, 55, 56, 57]);
const checksum = packet.reduce(crispLib.crc8Update, 0);
console.log(checksum); // 244
```

```python
from crisplib import crc8_update
state = 0
for byte in [49, 50, 51, 52, 53, 54, 55, 56, 57]:
    state = crc8_update(state, byte)
print(state)  # 244
```

The provider uses polynomial 0x07, processes the high bit first and applies
a final XOR of zero. Both arguments must be integers. A state or octet outside
0–255 returns −1, including large integers. Booleans, strings and fractional
values raise `TypeError`.

## Greatest common divisor

Use `crispLib.gcd(a, b)` in JavaScript or import `gcd` in Python. Both
operands range from 0 to 32,767. A zero operand returns the other operand,
and two zeros return zero. An integer outside the range returns −1.
Booleans, strings and fractional operands raise a type error.

```js
console.log(crispLib.gcd(84, 30)); // 6
```

```python
from crisplib import gcd
print(gcd(0, 32767))  # 32767
```

## Gregorian month length and date validation

The Stage console can calculate month lengths and validate dates offline. Years run from 1 to
9999 and January is month 1. The Gregorian leap-year rule applies throughout
the range, including dates before its historical introduction.

```js
console.log(crispLib.daysInMonth(1900, 2)); // 28
console.log(crispLib.daysInMonth(2000, 2)); // 29
console.log(crispLib.dateValid(2000, 2, 29)); // 1
console.log(crispLib.dateValid(1900, 2, 29)); // 0
```

```python
from crisplib import date_valid, days_in_month
print(date_valid(2024, 4, 30))  # 1
print(date_valid(2024, 4, 31))  # 0
print(days_in_month(2024, 4))   # 30
print(days_in_month(2024, 13))  # 0
```

Date validation returns the integer 1 for a day that exists in the given month.
Out-of-range integers return zero. Booleans, strings and other non-integers
raise `TypeError`. JavaScript accepts integer `Number` values and Python
accepts `int` values. Each worker first instantiates the shared C provider
when a valid calendar call needs it. The embedded SDK was built with
Emscripten 4.0.23's Clang and
[CrispLib's worker builder](https://github.com/CrispStrobe/CrispLib/blob/3fa1ec9b6d5bdee8f05d743d336aaaf55225555b/tools/build-worker-sdk.py).

## Encode bytes as lowercase hexadecimal

In the Code tab, select JavaScript or Python and run the example on Stage.
Both examples print `0080ff`. Each byte produces two characters, including
a leading zero for values below 16. An empty input produces an empty string.

```js
const octets = Uint8Array.of(0, 128, 255);
console.log(crispLib.hexEncode(octets));
```

```python
from crisplib import hex_encode
print(hex_encode(bytes([0, 128, 255])))
```

JavaScript takes a `Uint8Array`, including a view. Python takes `bytes`, a
list or a tuple of octets. The worker copies up to 32,767 bytes and returns
up to 65,534 characters. Excess length raises JavaScript `RangeError` or
Python `ValueError`. Python raises `ValueError` for integers outside 0–255
and `TypeError` for noninteger elements, including booleans. The existing
`hexDecodeInto` and `hex_decode_into` calls can decode the output back
into the original bytes.

## Count the set bits in a 16-bit word

Supply the high byte followed by the low byte. Each must be an integer in the range 0–255. A valid result is between 0 and 16 inclusive. Passing an integer outside the byte range returns `-1`, including values too large to fit a WebAssembly integer. Both languages raise `TypeError` for incompatible types, including booleans.

```js
const crc = crispLib.crc16(Array.from("123456789", c => c.charCodeAt(0)));
console.log(crispLib.popcount16(crc >> 8, crc & 255)); // 7
```

```python
from crisplib import crc16, popcount16
crc = crc16(b"123456789")
assert popcount16(crc >> 8, crc & 255) == 7
```

## Integer square root

In the Stage console, `isqrt` returns the largest integer whose square is at most the input. Inputs range from 0 to 32,767. The examples cross the last perfect square in that range and print `180 181 -1`.

```js
const root = crispLib.isqrt;
console.log(root(32760), root(32761), root(32768));
```

```python
from crisplib import isqrt
print(isqrt(32760), isqrt(32761), isqrt(32768))
```

Out-of-range integers return `-1`. JavaScript accepts integer `Number` values and Python accepts `int` values. Booleans, fractions and strings raise `TypeError`. Both workers load the same embedded C89 WebAssembly provider on their first valid call.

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

## Calculate how many blocks a payload needs

`crispLib.ceilDiv(numerator, denominator)` in JavaScript and
`crisplib.ceil_div(numerator, denominator)` in Python round an integer
quotient up. A final partial block counts as one. An empty payload needs
zero blocks.

```js
const blocks = crispLib.ceilDiv(32767, 128);
console.log(blocks, crispLib.ceilDiv(blocks, 16)); // 256 blocks in 16 batches
```

```python
from crisplib import ceil_div
blocks = ceil_div(32767, 128)
print(blocks, ceil_div(blocks, 16))  # 256 blocks in 16 batches
```

Supply a numerator from 0 to 32,767 and a denominator from 1 to 32,767.
An out-of-range integer, including a zero denominator, returns −1. Booleans,
strings and fractional values raise `TypeError` in both languages.

## Use a button, LED or DC motor in Circuit

Choose **Debounce a button and drive an LED** or **Drive, coast and brake a
DC motor** in Code Examples. Each lesson opens its matching circuit and
selects **Connect Circuit**. Run the Pico lesson and press its button.
The LED follows after three consecutive samples at 10 ms intervals. The
Uno zoetrope lesson drives the motor forward, coasts, drives in reverse,
then brakes before disabling the bridge. **Change DC motor speed with PWM**
uses the same Uno circuit and compares 5 ms and 15 ms enable pulses in a
20 ms period. This runs as software GPIO timing in Circuit.

The editable listings contain the CrispLib MIT BASIC helpers. The button
lesson uses GP3 and GP15. The motor lesson uses D9 (enable), D4 and D5
(direction). `PROCclmotor` lowers enable before writing either direction
pin. See [Third-Party Notices](../THIRD-PARTY-NOTICES.md#crisplib-gpio-examples)
and the [CrispLib GPIO API](https://github.com/CrispStrobe/CrispLib/blob/main/docs/gpio.md).

## Use all five circuit libraries

In Code Examples, look for **CrispLib button and GPIO**, **CrispLib LED PWM**,
**CrispLib L293D motor**, **CrispLib PCF8574 expander**, or
**CrispLib HD44780 display**. Select the language variant, then choose
**Run in Circuit**. The saved Uno circuit opens with editable source.
The I²C example has two devices on the same pair of wires. The port
expander is strapped at 0x20 and the LCD backpack is strapped at 0x27.

The explicit action uses the local CrispBASIC interpreter or the ACK EM44
Circuit host. It shares the Circuit clock with the existing simulator
and releases its pins when it finishes or when you choose **Stop**.
Turn on Circuit power before running if you want to inspect the resulting
display under power after the program exits. The qualified PWM is timed
software GPIO. The two I²C drivers use single-byte transactions with
external pull-ups. [Circuit ABI and wiring](https://github.com/CrispStrobe/CrispLib/blob/main/docs/circuit-peripherals.md)
· [Simulator qualification](CRISPLIB-CIRCUIT-QUALIFICATION.md)

## Use an RTC, DAC, EEPROM, LED matrix or ADC

Choose the **CrispLib DS3231 real-time clock**, **CrispLib MCP4725 DAC**,
**CrispLib AT24C02 EEPROM**, **CrispLib MAX7219 LED matrix**, or
**CrispLib MCP3008 ADC** lesson. Select a language variant and use
**Run in Circuit**. These lessons cover combined I²C reads with repeated
START and two- or three-byte SPI mode 0 transfers.

The RTC lesson advances a simulated leap-day rollover. The DAC changes
the voltage on a loaded output. The EEPROM demonstrates a write-protected
second device on the same I²C bus. The matrix writes eight rows, and the
ADC reads voltages from wired dividers and supply rails.
[Wiring, device scope and replay](CRISPLIB-CIRCUIT-QUALIFICATION.md#second-five-library-batch)

## Updating the embedded module

The portable implementation and generator are pinned to
[CrispLib 4bb18ae3](https://github.com/CrispStrobe/CrispLib/tree/4bb18ae3247c1c65f763c850ac0f03bd1901f485).
This revision combines the existing worker SDK with the packed BCD and ceiling-division providers.
The reconciliation replays the pinned generator's assembly using the original
18 compiled Wasm images; the 16 shared images are identical in both parent SDKs.
A clean Emscripten rebuild and browser replay are still required for qualification.
Use the LLVM installation from Emscripten SDK 4.0.23 for an identical build.
Run the following from the Brickwright checkout with `CRISPLIB` set to
the pinned source directory and `WASM_CC` set to that SDK's Clang executable.

```sh
python3 "$CRISPLIB/tools/build-worker-sdk.py" overlay/scratch-gui/src/lib/crisplib-worker.js
cp overlay/scratch-gui/src/lib/crisplib-worker.js packages/scratch-gui/src/lib/crisplib-worker.js
```

The generated module includes the CrispLib and jsmn MIT notices and the original inih BSD-3-Clause notice. The production session, worker
builders, and browser fixture can be replayed with CrispLib's
`tools/test-brickwright.mjs --integrated`.
