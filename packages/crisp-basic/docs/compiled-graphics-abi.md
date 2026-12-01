# Compiled graphics request ABI

The independent C99 compiler supports interactive graphics on `wasm32-wasi`
and `wasm32-brickwright`. The application remains generated machine code; its
host handles graphics, keyboard/mouse state, waits and sound. The shared SDL
host uses the existing pinned BBCSDL implementation for those services.

Programs that use an interactive feature declare metadata `graphicsHostABI: 1`
and may import `crispbasic_graphics.request`. Ordinary console and VDU-only
programs do not acquire a graphics import. Other compiler targets report a
mapped `unsupported-graphics-target` diagnostic for this syntax. Their console,
VDU, replay and device contracts remain as described in the target catalog.

## ABI version 1

The import has this exact WebAssembly signature:

```c
int32_t request(int32_t operation, const int32_t *args, int32_t arg_count,
                int32_t *results, int32_t result_count);
```

All five parameters and the returned status are `i32`. Argument and result
arrays contain signed little-endian 32-bit integers in the application's
exported memory. A zero status indicates success. A nonzero status produces
a compiled runtime error at the current source location; a host exception
remains a host execution error. An absent provider is an explicit host error.

Every request flushes preceding C stdout before entering the host. A display
provider must preserve that order through its decoder and service a query only
after the earlier VDU commands. `POINT` and `TINT` therefore observe the same
ordered state as the preceding drawing statements. A custom provider supplies
its own documented device behavior.

| Operation | BASIC form | Arguments | Results |
| --- | --- | --- | --- |
| 1 | `POINT(x,y)` | x, y | nearest palette index; host's out-of-range value |
| 2 | `TINT(x,y)` | x, y | pinned BBCSDL packed RGB value; host's out-of-range value |
| 3 | `INKEY n`, `INKEY$(n)` | signed timeout in centiseconds, or negative key query | key/state result; -1 is no character/true key state |
| 4 | `GET`, `GET$` | none | keyboard byte |
| 5 | `MOUSE x,y,b` | none | x, y, buttons |
| 6 | `WAIT n`, `WAIT` | centiseconds; omitted argument becomes -1 | none |
| 7 | `SOUND c,a,p,d` | channel, amplitude, pitch, duration | none |
| 8 | `ENVELOPE` | fourteen values in BASIC source order | none |
| 9 | `SOUND OFF` | none | none |
| 10 | `MOUSE ON n`, `MOUSE ON` | cursor type; default 0 | none |
| 11 | `MOUSE OFF` | none | none |
| 12 | `MOUSE TO x,y` | x, y | none |

Request arities are exact. A host should validate the operation, both array
ranges and both counts before reading or writing application memory. Arrays
are bounded by fourteen arguments and three result values in this ABI version.

## Language details

Arguments evaluate and convert once, left to right, before any request is
made. A bad early value prevents later argument expressions and the host
operation. `SOUND` narrows channel to signed 16 bits, amplitude to signed
8 bits, and pitch/duration to unsigned 8 bits. Each `ENVELOPE` argument narrows
to signed 8 bits. The host receives those canonical values as signed `i32`.

`GET$` returns a one-byte string, including NUL and bytes above 127.
`INKEY$` returns an empty string exactly when the integer result is -1;
otherwise it returns the low byte. The statement `MOUSE x,y,b` samples once
before resolving its first destination, then assigns numeric variables or
array elements in order. An earlier assignment can therefore affect the
index of a later destination.

`TIME` and `TIME=` retain the existing compiled host monotonic-clock behavior.
`WAIT` uses the graphics host so the browser main thread can continue processing
events and presenting frames. User source should not infer precise scheduling
latency from centisecond arguments.

This increment does not add `GET(x,y)`, `GET$(x,y)`, file `GET$#`,
`WIDTH(string$)`, or a fourth `MOUSE` destination. Those forms remain explicit
compiler refusals. Ordinary `INPUT` keeps its existing finite-input contract;
keyboard requests use the graphics provider's input path.

## Qualification

`tests/compiler-graphics-core.test.mjs` verifies target boundaries, parser
forms, metadata and expression type discovery. `tests/compiler-graphics.test.mjs`
builds real modules for both WASM targets and checks exact request sequences,
NUL/high-byte output, empty key strings, argument failures, source errors,
MOUSE assignment order and the absence of unnecessary imports. It compares
the public direct and asynchronous worker hosts with Node's independent WASI
implementation, reading real stdout at request time to check C stdio flushes.
Actual SDL display, input and audio execution is qualified separately.
