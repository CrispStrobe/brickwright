# Compiling BBC BASIC with CrispBASIC

`crispbasic compile` translates a defined, structured BBC BASIC subset into a
C translation unit and invokes a real C toolchain. Generated
programs contain C statements, C functions, and a small support runtime.
Both WASM targets accept tokenized `.bbc` input through the CLI. Code
generation uses the decoded listing. Programs that read their own definition
records also carry the original bytes as read-only data.

The established C99 profile is described below. Small systems also have an
explicit checked-integer C89 profile. The [compilation target guide](COMPILATION-TARGETS.md)
lists all 36 targets, toolchains, formats, numeric profiles and boundaries.
Both code generators belong to CrispBASIC and share its parser; compilation
does not pass through another language compiler.

Use [`bundle`](BUNDLING.md) when the program needs the interpreter's broader
language surface. Compilation and interpreter bundling are separate routes.

## Commands

From a checkout:

```sh
node bin/crispbasic.mjs compile examples/structured.bas -o ./structured
./structured

# Inspect or integrate the generated translation unit without a toolchain.
node bin/crispbasic.mjs compile examples/structured.bas --emit-c -o ./structured.c
gcc -std=c99 -O2 structured.c -lm -o structured

# Board toolchains produce normal firmware artifacts.
node bin/crispbasic.mjs compile examples/compiler/pins.bas --target pico \
  --pico-sdk /path/to/pico-sdk -o ./pins.uf2
node bin/crispbasic.mjs compile examples/compiler/pins.bas --target arduino-uno \
  -o ./pins.hex
```

The native command writes the generated `.c` beside the executable. Pico keeps
UF2, ELF and BIN artifacts; Uno keeps Intel HEX and ELF. `--json` returns source
diagnostics, artifact paths and build evidence. `--cc` selects an executable
without shell interpolation. `--build-dir` retains the toolchain project for
inspection. `compile --help` lists all options.

Pico uses an existing pico-sdk checkout and its GCC toolchain. Its SDK-facing
project uses C11 because current SDK headers require it; the generated language
and support runtime use C99. Uno uses AVR GCC/avr-libc with 64-bit `double`
support (`-mdouble=64 -mlong-double=64`) and GCC's libf7 arithmetic and math
symbols; GCC 14.2 is the qualified AVR toolchain. Older toolchains that provide only
32-bit floating point or omit that runtime are refused with a toolchain diagnostic. The generated C
also contains C99-compatible floating-format and `sizeof(double)` checks,
so compiling `--emit-c` output with incompatible defaults cannot
silently reduce its precision. The Uno link checks flash and static RAM usage
and reserves 512 bytes for stack; that
reservation is not proof that an arbitrary recursive or allocation-heavy
program fits the board.

### Standalone WebAssembly error handlers

For `wasm32-wasi` and `wasm32-brickwright`, Emscripten builds of generated
programs using BASIC error trapping select native Wasm exceptions and
`SUPPORT_LONGJMP=wasm`. This keeps `ON ERROR` and `ON ERROR LOCAL` transfers
inside the standalone module, without JavaScript `invoke_*` imports.
Nontrapping builds retain their existing flags and import contract.

WASI SDK 25 also runs the trapping programs with LLVM's Wasm SJLJ
lowering, WebAssembly exception handling and `libsetjmp`. The builder
selects these only for generated programs that use trapping. A standalone
clang installation needs the corresponding WASI headers and libraries.

`npm run verify:compiled-wasm` and `npm run test:compiled-wasm:browser` require
local and global handlers on both targets. The [application verification
matrix](COMPILED-WASM.md) includes direct and worker execution. The
smaller nontrapping set remains available separately. A local WASI SDK
build and the pinned Emscripten jobs qualify their respective toolchains.

## Source debugging

`compileSource(source, {target: 'native', debug: true})` adds the version-1
source debug protocol to C99 output. Use the public
`@crispstrobe/crispbasic/compiled-native/debug` session host to run the compiled
executable with physical or BASIC-line breakpoints, step/next/step-out and
read-only scalar snapshots. The protocol preserves full integer precision by returning
numeric snapshot values as decimal strings. The option must be a boolean;
omitted or false `debug` preserves ordinary generated C.
Physical lines remain the default; `session.setBreakpoints([200],
{lineKind: 'basic'})` selects a BASIC source number. The CLI equivalent is
`crispbasic debug program.bas --line-kind basic --break 200`.

The initial host requires POSIX descriptors. Compact/C89, cross-target and
combined native graphics/debug configurations are explicitly refused.
Managed native file I/O retains its separate `allowFileIO: true` opt-in and
can be used with debugging; cooperative termination flushes its pending file
records. The [debug protocol guide](docs/debug-protocol.md) specifies source
mapping, call-depth, transport limits, cancellation and remaining capabilities.

## Supported language

Source uses the same Latin-1 preparation and physical-line mapping as the
interpreter frontend. Optional BASIC line numbers must be consistent and
increasing. Keywords retain BBC BASIC's uppercase spelling; names retain their
case. Decimal exponent syntax uses uppercase `E`.

Reserved words are recognized even for unsupported features, so names such as
`CLS` and `OPENOUT` cannot accidentally compile as ordinary variables. BBC word
boundaries are retained: `CLSx`, `RND2` and `ENDvalue` are valid variable names;
`LEFT$` is a string variable when it is not immediately followed by `(`.

| Area | Compiled syntax and behavior |
| --- | --- |
| Variables | Default numeric variables, double variables ending in `#`, 32-bit integer variables ending in `%`, 8-bit unsigned byte variables ending in `&`, and strings ending in `$`. Identifiers may contain letters, digits, `_`, and `` ` `` (starting with a letter, `_`, or `` ` ``). `%%` 64-bit integer variables are accepted on the native profiles and on the binary64 native, `wasm32-wasi` and `wasm32-brickwright` routes; binary64 board routes refuse them. |
| Expressions | Arithmetic, signed `DIV`/`MOD`, exponentiation, comparisons (`=`, `==`, `<>`, `><`, `<`, `>`, `<=`, `=<`, `>=`, `=>`), `AND`/`OR`/`EOR`/`NOT`, and shifts (`<<`, `>>`, `>>>`). Comparisons and shifts share BBCSDL's non-chaining relational precedence level below `+`/`-`, and string expressions terminate before non-concatenation arithmetic operators (so `PRINT "a"-1` prints two items). Operands are evaluated in source order. True is `-1`; false is `0`. |
| Assignment | `=`, `+=`, `-=`, `*=`, `/=`, `^=`, `AND=`, `DIV=`, `EOR=`, `MOD=`, `OR=` (for strings, `=` and `+=`) and optional `LET`. Scalar assignment targets are created initialized to zero/empty before RHS evaluation (`getput` semantics). Numeric conversion and overflow checks follow the target interpreter rather than relying on C signed overflow. |
| Arrays | `DIM` with inclusive upper bounds and one or more dimensions; numeric, integer, byte and string elements; computed subscripts; runtime dimension and bounds checks. Whole-array scalar fills, comma-separated initializer lists, C99 copies/arithmetic/compound assignments, rank/upper-bound queries, numeric/string `SUM`, string-byte `SUMLEN` and C99 numeric `MOD` norms are supported within the grammar below. Repeating DIM with the same shape retains existing elements. Bounds and indices use checked integer conversion and signed-32 narrowing; each index is checked before evaluating later indices. |
| Procedures/functions | `DEF PROCname(...)`, `PROCname(...)`, `ENDPROC`, `DEF FNname(...)`, single-line `= expression` results, inline statement bodies, multiline functions, recursion, scalar value and `RETURN` parameters, and named whole-array reference and `RETURN` parameters (`PROC`/`FN` names may also start with a digit or `` ` ``). Zero-argument calls may omit parentheses. |
| Local scope | Scalar `LOCAL` and `LOCAL array%()` followed by `DIM`. Parameters and locals have BBC BASIC's dynamic scope, with saved bindings restored on return. Parameter bindings are captured before argument side effects. A scalar formal or `LOCAL` that did not exist before the call is created first, so after return it reads as `0` or `""` rather than raising `No such variable`; arrays return to an undimensioned name and structures to an undeclared one. A LOCAL array allocation belongs to the executing `DIM` frame, including when a nested function dimensions an inherited LOCAL name. |
| Conditionals | Single-line `IF ... [THEN] ... [ELSE ...]` (matching BBCSDL physical-line `ELSE` chaining and empty `:` clauses), bare `IF expression` at the end of its physical record, block `IF ... THEN` / `ELSE` / `ENDIF`, and `CASE ... OF` with comma-separated `WHEN` values (after a match, the rest of that list is still evaluated for its effects and errors, but not compared), optional `OTHERWISE`, and `ENDCASE`. `IF`, `WHILE` and `UNTIL` convert numeric conditions via checked integer conversion (`expri()`). |
| Computed procedure dispatch | `ON index PROCfirst(...),PROCsecond(...) [ELSE statements]` on C99 targets. The signed-32 selector is one-based; only the selected call captures bindings and evaluates arguments. An out-of-range selector takes the physical-line `ELSE`, or raises error 40 (`ON range`) if none immediately follows the call list. |
| Loops | `FOR ... TO ... STEP ... NEXT`, `WHILE ... ENDWHILE`, `REPEAT ... UNTIL`, and `EXIT FOR [var]`/`WHILE`/`REPEAT`. A `NEXT` list can close matching nested loops. `FOR` captures typed bounds and step on entry, preserves post-test entry behavior, and compares the incremented value before storage conversion. |
| Output | `PRINT`, `SPC primary` / `SPC(...)`, `TAB(x)` / `TAB(x,y)`, semicolon/comma separators, apostrophe newlines and hexadecimal `~`. Numeric fields, CRLF, Latin-1 and embedded NUL string bytes are preserved. `@%` starts at `&90A` and controls field width, general/exponential/fixed precision, decimal commas and the high-byte `STR$` opt-in. A nested `PRINT` inside a function retains its caller's field width; `LOCAL @%` restores the control on return. |
| Structures | Scalar/string members, including the digit-leading member names described below; nested structures and array members, prototype and inline structure arrays, whole-structure copy and `SWAP`, structure and whole structure-array reference parameters, `LOCAL` bindings, and whole structure-array rank/bound queries on C99 targets. Raw addresses/layout are refused. |
| Input | `INPUT` and `INPUT LINE` with multiple literal prompt segments, apostrophe newlines, comma/semicolon-separated destinations and numeric/string fields. Quoted fields support doubled quotes. |
| Data | Line-initial `DATA`, typed `READ`, bare `RESTORE` and absolute line expressions. String reads preserve unquoted spaces, quoted commas and empty items. Numeric reads evaluate ASCII expressions and variables when read, through generated C and the qualified numeric runtime. Exhaustion, missing lines and numeric errors retain source-line diagnostics. |
| Strings | `ASC`, `CHR$`, `LEN`, `LEFT$`, `RIGHT$`, `MID$`, `STRING$`, `INSTR`, `STR$`, hexadecimal `STR$~`, and `VAL`. Strings carry an explicit byte length. |
| Maths | `ABS`, `ACS`, `ASN`, `ATN`, `COS`, `DEG`, `EXP`, `INT`, `LN`, `LOG`, `PI`, `RAD`, `SGN`, `SIN`, `SQR`, `TAN`, and `RND`. Seeded random sequences can be compared deterministically. |
| Time/termination | Read/write numeric `TIME` in centiseconds; read-only `TIME$` on native C99 targets with the host's local wall clock; `END`, `QUIT` and explicit `ERROR`. Unhandled runtime errors terminate with a line diagnostic. |
| Interactive graphics (both WASM targets) | `POINT`/`TINT`, `GET`/`GET$`, `INKEY`/`INKEY$`, `MOUSE`, `WAIT`, `SOUND` and `ENVELOPE` through an explicit typed graphics host; exact forms and target boundaries below. |
| Portable pins | `PROCpinMode`, `PROCdigitalWrite`, `PROCdigitalToggle`, `FNdigitalRead`, `PROCdelay` and `FNmillis`. |


`WIDTH` controls logical line wrapping for text output; `WIDTH` and `COUNT`
can be read as numeric values. Raw `VDU`, `MODE`, `CLS`, `CLG`, `OFF`, `COLOUR`
(`COLOR`), `GCOL`,
`ORIGIN`, `MOVE [BY]`, `DRAW [BY]`, `FILL [BY]`, `PLOT [BY]`, `LINE`,
`CIRCLE [FILL]`, `ELLIPSE [FILL]` and `RECTANGLE [FILL|SWAP] [... TO ...]` emit
their BBCSDL byte sequences without text wrapping or advancing `COUNT`; `MODE`
and `CLS` reset `COUNT`. These commands do not add an independent graphical
renderer to generated programs. The [shared SDL interface](GRAPHICS.md)
renders captured or live output through the same full SDL host used by
interpreter bundles. Both WASM compiler targets additionally support ordered
interactive requests through that host.
`GCOL` accepts one or two arguments. `COLOUR n` selects the text colour;
`COLOUR n,p` maps a logical palette entry; `COLOUR n,r,g,b` defines an RGB
palette entry. `COLOR` accepts the same three forms. Arguments are evaluated
and converted once, in source order, before any command bytes are emitted;
each byte retains its low eight bits. A failed later argument emits no partial
colour command. The compact integer profile continues to refuse these graphics
commands. Empty `VDU`
is a source error; BBCSDL's optional commas and trailing comma, semicolon and
vertical-bar forms remain accepted.

On `wasm32-wasi` and `wasm32-brickwright`, `POINT(x,y)`, `TINT(x,y)`, `GET`,
`GET$`, `INKEY n`, `INKEY$(n)`, `MOUSE x,y,b`, `MOUSE ON [n]`, `MOUSE OFF`,
`MOUSE TO x,y`, `WAIT [n]`, `SOUND c,a,p,d`, `SOUND OFF`, and fourteen-argument
`ENVELOPE` use the [compiled graphics ABI](docs/compiled-graphics-abi.md).
`POS`, `VPOS`, screen `GET(x,y)` / `GET$(x,y)` and `WIDTH(string$)` use its
revision-2 query operations. Native C99 accepts the same forms only with the
boolean option `{allowNativeGraphics: true}` or CLI `--allow-native-graphics`.
That option is refused for WASM, cross targets and the compact integer profile;
it does not alter the graphics capabilities already available on WASM.
Each request flushes previous output and receives its result before execution
continues. `MOUSE` samples before assigning its destinations sequentially.
Without a compatible target and explicit host, this syntax is diagnosed as
`unsupported-graphics-target`. Native applications require a separate
Linux, macOS or Windows pipe host; directly launching an opted-in graphics executable
without one fails at its first graphics request. The
[native SDL runner](GRAPHICS.md#live-native-compiled-applications) connects
that executable to the pinned renderer, with ordered binary output and queries.
Graphics host availability does not change ordinary `INPUT` or file contracts.

Within `PRINT`, a comma restores the numeric field width and retains the final
newline, while a final semicolon suppresses it. `SPC primary` prints a positive
signed-32 count of spaces; zero and negative counts print nothing. Parentheses
allow a complete expression, while `SPC n+1` prints `n` spaces and then the
separate numeric item `+1`. `SPC` retains BBC's non-delimited keyword rule, so
`SPCn%` has the same meaning as `SPC n%`.

`TAB(x)` pads from the current `COUNT`, starting a new line if the unsigned-32
target column is lower. The padding difference is then interpreted as signed-32
and emitted once; `WIDTH` wrapping does not restart the padding calculation.
`TAB(x,y)` converts both arguments in source order before emitting raw
`VDU 31,x,y` bytes. Those bytes bypass `COUNT` and `WIDTH`, including coordinate
bytes that happen to be carriage return or another printable character.
`COUNT` uses 32-bit storage on every C99 target, including AVR. Both tabulation
forms and spacing also work in the compact C89 profile within its existing
checked signed-integer expression subset.

Trailing `SPC` and `TAB` items **retain** the final CRLF unless followed by a
semicolon. Hexadecimal mode introduced by `~` lasts across adjacent expressions,
spacing, tabulation and apostrophe newlines, permits string items, and is reset
by a semicolon or comma. Spacing and tabulation retain the active numeric field
width. Bare `TAB` without an adjacent `(` remains a scalar variable. `SPC` and
`TAB(...)` are formatting items, not general expression functions; their use
outside `PRINT`, including `SPC` and `TAB(...)` in `INPUT` prompts,
receives a mapped refusal. `STR$~` retains its separate numeric conversion
rules. These forms are covered by native and WASM differential tests.

`INPUT` can interleave literal prompts, apostrophe newlines and destinations:
`INPUT "Width";w%," Height";h%`. A literal or newline suppresses the question
mark until a comma or semicolon immediately after that item enables it again.
A comma or semicolon after a destination preserves the current question mode:
`INPUT "X"a%;b%` reads both values without inserting `? `, while
`INPUT "X";a%;b%` enables it for each fresh input line. Comma-delimited fields
already buffered from one input line remain available across later prompts;
emitting another prompt does not discard them or force a new read.
`INPUT LINE` uses the same prompt rules and requires string destinations.
At least one destination is required. Prompt expressions, `SPC`, `TAB(...)`,
and a trailing destination separator remain outside the implemented grammar.

Byte variables and array elements ending in `&` first use the target's checked
signed-32 assignment conversion, then retain the low eight bits. Values outside
that checked range do not silently wrap. `SWAP` requires matching variable
types; it does not convert between a byte, integer, default number, double or
string. Scalar, individual array-element and whole-array swaps are supported.
Whole-array swaps exchange the bounds and elements, including arrays with
different shapes. Whole-array operands that are declared `LOCAL` or used as
array parameters anywhere in the source are explicitly refused: exchanging
those bindings can let stack-lifetime arrays escape their allocating
reference-interpreter frame.
Scalar and individual-element swaps inside procedures retain their support.

Whole-array initialization uses `array() = value` to fill every element with
one evaluated scalar, or `array() = first, second, ...` to replace a prefix.
Unspecified elements in a list retain their values. This includes numeric,
integer, byte, string and multidimensional arrays, and arrays declared `LOCAL`.
The compact C89 profile supports the same forms for its static signed32 arrays.

Parentheses evaluate a complete scalar expression before storing its result
in the destination element type. A user FN call at the start of an array
operand must be parenthesized; BBCSDL's initial variable lookup otherwise
does not recognize that call. Later comma-separated values use ordinary
scalar expressions. For example:

```basic
DIM values%(2)
values%() = 9
values%() = 1, values%(0) + 1, values%(1) + 1
REM The elements are now 1, 10, 10.
values%() = (2.5 * 2.5)
REM Each integer element is now 6.
```

C99 also supports copies (`a() = b()`), arithmetic expressions containing
named whole arrays and scalar operands, and compound assignment (`a() += b()`,
`a() *= 2`, and the numeric compound operators in the table). Numeric source
and destination element types may differ. Source arrays must have the same
total element count as the destination, but may have different ranks or
bounds. Strings support copies, `+` concatenation and `+=`; copying between
numeric and string arrays is a runtime type error. Compact C89 retains scalar
fills and scalar lists; whole-array copies, arithmetic, dot products and
compound assignment require C99.

C99 matrix dot products use `out() = left().right()` and may also be the
right-hand side of a compound assignment. Both operands must be named numeric
arrays of the same element type, with one or two dimensions and matching
inner dimensions. A one-dimensional left operand acts as a row vector; a
one-dimensional right operand acts as a column vector. The destination must
have the product's total element count, but its rank, bounds and numeric
element type may differ. Results follow storage order, with the last subscript
varying fastest, and each completed dot sum is converted to the destination
type using the usual checked numeric stores. Thus a vector dot product may
write into `DIM out(0)`, `DIM out(0,0)` or another single-element array.
Wrong element counts, string arrays, mismatched operand types and operands
with more than two dimensions are runtime type errors. A dot product must
start the array expression; chained, nested or later dot products remain
explicitly refused.

Array operations run from left to right, storing each intermediate result in
the destination element type. Scalar operands use the normal scalar
precedence above their preceding array operator. This makes `b() + 2 * 3`
add six to each element, while `b() + c() * 3` adds the arrays and then
multiplies the staged elements by three. The first scalar operand may contain
powers; parentheses are required to make an entire scalar expression one
operand. For an integer destination, `values%() = 2.5 * 2.5` first stores two,
then multiplies by 2.5 and stores five. `values%() = (2.5 * 2.5)` stores six.
Byte and legacy-real destinations likewise apply their usual storage
conversion after each operation. A leading minus before a named array is
supported. A parenthesized whole array, unary plus before an array, and an
array inside an ordinary scalar subexpression are refused.

The target descriptor is captured before the RHS. RHS operands and every
fitting list value are evaluated and converted in order before any destination
element is written. Self-aliasing is therefore safe. A scalar operand is
evaluated once, and any function side effects affect later operand reads.
Compound assignment applies the staged RHS to the destination's values at
the final commit, including changes made by RHS functions. Shared storage
references retain the original destination even if a function swaps global
array bindings.

An expression may be followed by a comma-separated scalar list; the list
replaces successive staged elements starting at index one, and only that
prefix is committed. For example, with three elements initially set to nine,
`a%() = b%(), 8` copies `b%(0)`, writes eight, and retains the final nine.
A conversion error stops before later expressions. An overlong list commits
the fitting prefix, then reports the excess comma's physical line without
evaluating that extra expression. C99 staging uses checked heap storage;
compact C89 uses scalar temporaries and retains its no-heap contract. These
temporaries contribute to a program's memory needs in addition to its declared
array storage.

### Computed procedure selection

```basic
choice%=2
ON choice% PROCshow("red"),PROCshow("blue") ELSE PRINT "outside list"
END
DEF PROCshow(word$)
PRINT word$
ENDPROC
```

This prints `blue`. The selector is evaluated and converted once before any
procedure arguments are evaluated. Every entry uses a full `PROCname`; all
names and argument counts are checked statically, including unselected entries.
Calls with arguments require adjacent, nonempty parentheses; zero-argument
calls omit parentheses. Named array references and scalar `RETURN` parameters
keep the same capture, dynamic-scope and ownership rules as ordinary calls.
Unselected argument functions, array accesses and parameter captures never run.

The fallback follows BBC BASIC's physical-line rules. A selected call skips an
immediate `ELSE` and its remaining line; an out-of-range index enters it. An
inline `IF` and an `ON` on the same line share the next physical `ELSE`, and an
`IF` inside the fallback can advance to a subsequent `ELSE`. A colon ends the
call list: a selected call continues after that colon, while an out-of-range
index raises error 40 even if an `ELSE` appears later on that line.

This is generated C99 control flow, with no runtime parser or function-pointer
lookup. All 21 C99 targets support it; compact C89 retains its explicit
procedure boundary. Computed jumps and scoped errors have their own rules.
See [scoped error trapping](#scoped-error-trapping). `ON CLOSE`, `ON TIME`,
`ON MOVE`, `ON MOUSE` and `ON SYS` require a graphics host, on either WASM
application target or native C99 with graphics enabled. See the
[event handler contract](validation/ide-events-20261204/README.md#language-contract).

### Array queries and reductions

`DIM(array())` returns the number of dimensions. `DIM(array(), axis)` returns
the declared inclusive upper bound of an axis, numbered from one. The comma
must immediately follow the array's closing `()`; whitespace may follow the
comma. An upper bound is not an element count: `DIM a%(2,3)` has two dimensions
and twelve elements, with upper bounds two and three. Queries accept numeric,
byte and string arrays, including arrays declared `LOCAL`.

```basic
DIM values%(2), words$(1)
values%() = 3, 2, 1
words$() = "BBC", " BASIC"
PRINT ;DIM(values%());",";DIM(values%(),1)
REM Prints 1,2: rank one, upper bound two.
PRINT ;SUM values%()
REM Prints 6.
PRINT SUM words$()
REM Prints BBC BASIC.
PRINT ;SUMLEN words$()
REM Prints 9 bytes.
```

An axis is evaluated once, after resolving and checking the array. It uses
the target's existing integer-expression conversion followed by low-32-bit
narrowing. After narrowing, zero and axes greater than the rank are runtime
errors. A function used as the axis may change a global array binding with
`SWAP`; the query still observes the originally resolved array's shape.
Optional outer parentheses enclose the complete query, including its axis.

`SUM array()` adds numeric elements in storage order, with the last subscript
varying fastest. C99 uses the same integer tags, overflow promotion and
floating-point profile as scalar addition: native x87 arithmetic normalizes
an exponent-zero running result to positive zero after each addition.
Binary64 reductions preserve their subnormal values.
The compact C89 profile retains its checked signed32 arithmetic: an overflowing
intermediate sum is an error.

For string arrays, `SUM` concatenates the elements in that same order and
returns an independently owned string. `SUMLEN` (also written `SUM LEN`)
returns the total byte length without constructing that string. Embedded NUL
and Latin-1 bytes count normally. Numeric `SUMLEN` is a type error. String
reductions require C99; the compact profile retains its existing exclusion of
dynamic string arrays.

`MOD array()` or `MOD(array())` returns the Euclidean norm: the square root
of the sum of squared numeric elements in storage order. It retains the
profile's scalar integer overflow promotion and floating-point arithmetic.
String arrays are a runtime type error. The norm requires a C99 real-number
profile; compact C89 reports an explicit precision diagnostic.

These queries and reductions require a whole, named array operand. Array
expressions and slices within a reduction remain outside this subset.
String reduction totals above `INT32_MAX` receive an explicit
runtime diagnostic; this avoids the reference implementation's unqualified
signed-length overflow. String concatenation additionally checks the target's
address-space and allocation limits before copying any bytes.

### Persistent private bindings

`PRIVATE` accepts comma-separated scalar names and whole arrays (`PRIVATE
count%, text$, values%()`) inside a C99 `DEF PROC` or `DEF FN` body. Each
individual declaration site keeps its own zero/empty initial state across
calls while preserving the caller's same-named variables. A private array
uses `PRIVATE values%()` followed by `DIM values%(...)`; its allocation and
contents persist across calls, including when a nested procedure performs the
`DIM`. The named scalar and array with the same spelling remain distinct.

PRIVATE state has dynamic scope. Nested helpers see the active binding, and
recursive execution of the same PRIVATE statement skips that declaration
entirely, so it shares the active value instead of reinitializing or replacing
it. A different PRIVATE statement has separate persistent state. On return,
body LOCALs restore first, all private results are staged and copied back in
reverse order, and then the original caller bindings are restored. This also
applies to early `ENDPROC` and function results, duplicate numeric/array private names, and
PRIVATE declarations that shadow scalar RETURN formals. String and array
references remain owned throughout these operations.

An error that discards a PRIVATE declaration's control records leaves that
declaration active. Later calls therefore share its current binding, as a
recursive call would. A PRIVATE declaration before a retained local handler
checkpoint still saves its state and restores its caller on normal return.
See [scoped error trapping](#scoped-error-trapping) for the checkpoint rule.

Entry captures the caller bindings, then stages scalar strings in reverse
declaration order before installing any persistent values. A repeated
nonempty caller string, such as `PRIVATE text$,text$`, raises `Incorrect
arguments` (31) when the earlier occurrence encounters the already-cleared
binding. Empty and undefined caller strings remain valid duplicates. Numeric
and whole-array bindings are unchanged during this string-staging phase.
A trapped entry failure retains the partial cleared-string state and active
declaration; it does not install cached values or restore abandoned snapshots.
The [six-route execution record](https://github.com/CrispStrobe/crispbasic/blob/754c38edf618bb18e51674ab2edde5167883368d/validation/debug-release-followthrough-20261202/duplicate-private-baseline.json)
preserves the nonempty duplicate-string counterexample and both interpreter results.

As in the pinned interpreter, declaring PRIVATE directly in an active FOR,
WHILE or REPEAT frame produces a source-line runtime error. A nested procedure
called from a loop has its own call frame and may declare PRIVATE. Selected
CASE branches permit PRIVATE. The declaration is forbidden outside a function
or procedure. Array-element declarations and inline array dimensions are
explicit compiler refusals; PRIVATE does not perform DIM itself. Whole-array
SWAP and reentrant string-slice expressions retain the same conservative
lifetime boundaries as LOCAL bindings. Compact targets retain their existing
user PROC/FN refusal, and binary64 retains its wide-integer-storage boundary.

### Definition placement

A complete single-line function definition (`DEF FNname(...) = expression`)
may precede executable code or appear between top-level statements. The `DEF`
keyword must begin its physical source line (indentation is allowed), and the
result expression must end that line. BBC BASIC skips the `DEF` record during
ordinary execution; the function remains available to both earlier and later
calls. A colon and further statements after a reachable single-line definition
are explicitly refused rather than executed as main-program code.

Multiline `DEF PROC` and `DEF FN` definitions must follow an unconditional
top-level `END`, `QUIT`, or `ERROR code, message`. A conditional termination
does not establish this boundary. Reachable multiline definitions retain the
`definition-fallthrough` diagnostic: BBC BASIC would skip only the header and
execute the following body outside its call frame. Definitions embedded after
another statement on the same line receive `definition-placement`, because
BBC BASIC's definition search cannot discover them. `STOP` retains its existing
explicit refusal. Compact targets continue to refuse all user `PROC`/`FN`
definitions.

### Array-reference procedure and function parameters

C99 procedures and functions accept named array references using empty,
adjacent `name()` parentheses in both the formal parameter and the call.
Parameters can mix scalars and arrays; a scalar and an array with the same
spelling remain distinct bindings. The element types must match exactly:
default numeric, `#`, `%`, `&`, `$`, and `%%` are separate types. Binary64
board routes retain their refusal of `%%` storage.

```basic
DIM numbers%(1), words$(1)
numbers%()=3,4
words$()="a","bc"
PROCupdate(numbers%(),words$())
PRINT ;FNtotal(numbers%());":";SUM words$()
END
DEF PROCupdate(values%(),text$())
values%(0)+=5
text$(1)+="!"
ENDPROC
DEF FNtotal(values%())=SUM values%()
```

This prints `12:abc!`. An array argument shares element storage with its
caller, including its dimensions and bounds; passing it does not copy its
elements. Two formals receiving the same array see each other's writes.
Element assignment, element `SWAP`, whole-array fills, initializer lists and expressions,
`DIM` queries, `SUM`, and `SUMLEN` work through those aliases. Multidimensional
and LOCAL arrays may be forwarded through nested and recursive calls.

All formal bindings are saved before evaluating any actual argument. Actuals
are then evaluated from left to right, checking each array name and exact
type before proceeding. The resolved array identity is retained if a later
argument changes a caller binding. Only after every argument has been staged
are the formal names bound, in reverse parameter order. Returning restores
the saved names; writes to the shared elements remain visible to callers.

An existing name and a dimensioned array are distinct states. A previously
unseen actual name fails at its argument position. Formal discovery creates
its names before argument evaluation, so a same-name actual may exist with a
null array binding. An undimensioned LOCAL array can also be passed to an
unused formal. Accessing its elements or shape still fails until it is
dimensioned. `DIM` through an undimensioned formal changes that formal binding
only; it does not dimension the caller's binding. Repeating an existing array's
same-shape `DIM` preserves its elements.

A LOCAL array is released when the frame executing its first `DIM` returns.
That frame may differ from the frame declaring `LOCAL`: a nested FN that
dimensions an inherited LOCAL name restores the undimensioned LOCAL marker
on return. Nested calls may borrow the array while that allocating frame is
active. Returned scalar string values retain their own ownership and survive
the array's release. Generated C uses checked references to shared storage
for saved bindings and staged array arguments, so recursive aliases and
argument-time allocation neither double-free storage nor lose its last owner.
Programs without array parameters, PRIVATE bindings, RETURN parameters or whole-array expressions keep their existing array allocation layout. Whole-array expression staging uses the same checked storage references.

Array actuals must be plain named whole arrays. Array-valued expressions,
slices, an extra parenthesized wrapper, scalar/element actuals for array
formals, whole-array `SWAP` involving any formal-array
name, and duplicate formals in the same scalar/array namespace are explicitly
outside this subset. On hosted memory profile 1, a whole array may also be
given to a `RETURN` scalar parameter (its descriptor pointer, as the
reference passes it), and `PTR(a()) =` and `^a()` re-point arrays; see
[validation/ide-arrays-20261204](validation/ide-arrays-20261204/README.md).
Compact C89 retains its existing exclusion of all user
`PROC`/`FN` definitions; it does not claim array-reference parameter support.

### Digit-leading structure members and lookup boundaries

The implementation in [PR #80](https://github.com/CrispStrobe/crispbasic/pull/80)
adds digit-leading member names to the existing C99 structure value model.
Its complete current-head hosted qualification remains pending. These members
are addressable values, not anonymous padding:

```basic
DIM pal{0%(15)}
pal.0%(5)=17
PRINT ;pal.0%(0);":";pal.0%(5);":";pal.0%(15)
```

The fixed reference output is `0:17:0` followed by CRLF. Original member
spelling is preserved: `0%` and `00%` are different names, as are `1E2`,
`100` and `1e2`. Digit-leading text such as `1abc%` and string members such
as `0009$` are admitted within the existing keyword boundaries. Ordinary
scalar names still cannot begin with a digit; decimal/exponent expressions
retain their usual meanings outside member-name positions.

The admitted forms compose with nested structures, scalar and array members,
strings, structure arrays, copies, prototypes, reference parameters, and
dimensioned LOCAL/PRIVATE scopes. Routes that admit `%%` variables
also admit numeric member names with that suffix. Binary64 board routes
explicitly refuse those forms with `target-precision`; they do not
silently round wide integers. Compact targets continue to refuse structures.

References containing numeric members require adjacent names, dots and
structure delimiters, including any alphabetic prefix of the path. Write
`a.sub.0%(i%)`, not `a .sub.0%(i%)` or `a.sub.0% (i%)`. Spaces inside a
subscript expression retain their ordinary meaning. A numeric member name
and its declaration's opening `(` or `{` must also be adjacent. Splitting
a member name, type suffix, or path delimiter across continuation records is
not admitted. Nested member reference chains must use unsuffixed intermediate
names, whether alphabetic or digit-leading: `a.name%.x%` and `a.0%.1%` are
explicitly refused, as is the numeric declaration `DIM a{0%{x%}}`. An outer
structure declaration also requires an unsuffixed name adjacent to `{`;
structure-array declarations require adjacent `{(`. Use `DIM a{(1) x%}`,
not `DIM a%{x%}`, `DIM a {x%}` or `DIM a{ (1) x%}`.

Lookup distinguishes scalar, array and substructure members with the same
spelling. A missing member or wrong member category raises `No such variable`
(26). An absent structure, a null PRIVATE binding, and an earlier ordinary
null binding restored after a call have that same lookup error. An active
undimensioned `LOCAL a{}` has a separate boundary: member/value use terminates
with the source-line runtime diagnostic `unsupported-structure-binding` and
exit status 1; `ON ERROR` cannot turn it into successful execution. Dimension
it before use in the same active call frame. If a helper dimensions that LOCAL
binding, the generated runtime restores the null marker when the helper returns;
later use explicitly refuses instead of keeping an invalid allocation alive.
A direct prototype use, `DIM b{}=a{}`, retains the stable
`Bad DIM statement` (10) error for that undimensioned LOCAL binding.

No member-name extension adds structure addresses, contiguous raw layout,
`DIM(a{})` layout queries, `@` system names, native SYS calls or indirection.
The [fixed numeric member anchors](tests/compiler-struct-numeric-cases.mjs)
and [IDE compiler roadmap](docs/ide-compiler-roadmap.md) preserve the behavior
and the remaining whole-IDE acceptance work. Numeric DATA expression limits
are described separately below; `READ a.0%` destinations remain supported.

The [candidate unchanged-IDE audit](validation/ide-compiler-layout-20261203/ide-audit-candidate.json)
records 74 refusals and zero emitted C across the same two originals and 37
routes. At that numeric-member checkpoint SDLIDE first reaches a continued IF
at physical 1866:67; TouchIDE reaches continued ON at 397:64. The later
[block-condition continuation](validation/ide-block-if-20261203/README.md)
preserves 74 refusals but moves SDLIDE's first diagnostic to the inline
continued IF at 1880:67; TouchIDE remains unchanged. The old SDLIDE member-name
diagnostic at 4882:52 is removed. The next
[inline-condition slice](validation/ide-inline-if-20261204/README.md) advances
SDLIDE to chained inline IFs at 4270:67; TouchIDE retains 397:64. All 74 routes
still refuse, with zero emitted C. This source audit establishes neither linked
IDE execution nor completion of the candidate's hosted qualification gate.
The [two-record guard audit](validation/ide-chained-if-20261204/ide-audit.json)
removes the 4270:67 refusal and reaches SDLIDE's first OS command at 14:1.

### Structure arrays and reference parameters

C99 targets accept inline declarations such as `DIM points{(2) x%, tag$}` and
prototype declarations such as `DIM points{(2)} = Point{}`. Bounds are inclusive;
the last subscript varies fastest in multidimensional arrays. Individual
members use `points{(i%)}.x%` and `points{(i%)}.tag$`. String members retain owned
storage across copying, local scope and array release.

Repeating a compatible scalar or structure-array `DIM` keeps the existing
object, member values and reference aliases. Bounds and member expressions
are evaluated before compatibility is checked. Different field metadata,
array ranks or bounds, or incompatible prototype identities raise `Bad DIM
statement` (10) without replacing the previous object. Equal member layouts
alone do not make separately declared prototypes interchangeable. A scalar
created from a prototype permits a matching inline redeclaration; a
prototype-based structure array does not. Nested prototypes retain their own
format identities. Failed construction releases temporary structures while
preserving the state exposed to a caught-error handler.

User-defined FN calls during member-layout construction are refused with a
source-mapped `CompileError` (`unsupported-structure-layout-call`): this covers member-array bounds and nested
prototype-array index expressions, including calls inside larger expressions.
The pinned native and WASM interpreters can corrupt their layout state in
these cases, so the compiler does not substitute its own successful result.
Ordinary variables and supported builtins remain valid in member bounds.
FN calls in outer structure-array dimensions and root prototype-array
selection remain supported and independently compared with both references.
For an unsupported member-layout call, evaluate the function before `DIM`
and use its scalar result as the bound or prototype index.

A whole structure-array parameter is written `items{()}` in both a `PROC`/`FN`
definition and its call. The actual must be a named, dimensioned structure
array. It shares the resolved array's elements, so writes through the formal
remain visible through other aliases. Scalar structure references (`item{}`)
and whole structure-array references (`items{()}`) are separate bindings.

```basic
DIM points{(2) x%, tag$}
PROCfill(points{()})
PRINT ;DIM(points{()});":";DIM(points{()},1)
PRINT ;points{(2)}.x%;":";points{(2)}.tag$
END
DEF PROCfill(items{()})
LOCAL i%
FOR i%=0 TO DIM(items{()},1)
  items{(i%)}.x%=i%*10
  items{(i%)}.tag$="p"+STR$(i%)
NEXT
ENDPROC
```

This prints `1:2` and `20:p2`. `DIM(items{()})` returns rank and
`DIM(items{()},axis)` returns an inclusive upper bound. The axis comma must
immediately follow `}`; whitespace after the comma is allowed. The compiler
resolves the binding before evaluating the axis and preserves that array's
shape across any axis-function side effects. An unknown binding raises
`No such variable`; a known undimensioned binding raises `Bad use of array`.
Invalid axes preserve the reference's integer conversion and `Bad subscript`
error behavior.

`LOCAL items{()}` saves the caller's binding and creates an undimensioned local
binding. A subsequent `DIM` can allocate a different shape; returning restores
the saved binding. Calls evaluate actuals from left to right and bind formals
in reverse order. When error trapping is present, all nonempty user-defined
parameter lists retain their saved bindings and evaluated actuals in the pending
call cleanup until binding completes. This includes ordinary scalars, arrays,
RETURN destinations and structures. A trapped failure during argument evaluation or binding
releases staged ownership while retaining the side effects and partial
bindings that BBCSDL exposes. Successfully bound calls restore saved formal
bindings on normal return. A trapped error discards saves beyond its handler
checkpoint while retaining the current bindings; see
[scoped error trapping](#scoped-error-trapping).

`PRIVATE items{()}`, `RETURN items{()}`, whole structure-array expressions and
an empty subscript used as a member base are explicitly refused. `DIM(item{})`
raw layout queries and pointer/indirection operations remain outside the
compiler boundary. Compact C89 refuses structures with a source diagnostic;
support on C99 targets does not imply that every array size fits each MCU.

### Whole-array RETURN parameters

C99 `PROC` and `FN` definitions accept `RETURN array%()` formals with named
whole-array actuals of exactly the same element type. An ordinary array
parameter shares element storage but only changes its own descriptor when
`DIM` creates a new array. A RETURN array also copies its final descriptor
back, allowing a procedure or function to create a previously undimensioned
caller array:

```basic
PROCmake(values%())
PRINT ;values%(0)
END
DEF PROCmake(RETURN result%())
DIM result%(0)
result%(0)=7
ENDPROC
```

The caller descriptor and its current storage are captured before evaluating
later arguments. An unseen caller name is created with a null binding. A bare,
undimensioned LOCAL array marker raises `Bad use of array` before later
argument effects; a dimensioned LOCAL array is valid. Body LOCAL and PRIVATE
bindings restore before results are collected. All returned scalars and array
descriptors are staged before reverse-order copyback, so crossed names,
duplicate actuals and recursive forwarding preserve their BBC BASIC behavior.
Same-named formal snapshots cannot overwrite a returned caller descriptor.
Array storage uses checked shared references, and returned string values keep
their own ownership across descriptor restoration and release.

Only plain adjacent `name()` actuals are accepted. Mismatched element types
receive `unsupported-return-array-type`: BBC BASIC can reinterpret their raw
layout through this syntax, which is outside the typed compiled contract.
Scalar actuals, array elements, extra parenthesized wrappers, slices, and
array-valued expressions remain refused as whole-array RETURN destinations.
The existing scoped whole-array SWAP and compact PROC/FN boundaries still apply.

### Scalar RETURN parameters

C99 procedures and functions accept `RETURN` before a scalar formal name.
The corresponding actual must be an unparenthesized scalar variable or a
single array element. Numeric storage types may differ; string and numeric
arguments must remain in their respective families.

```basic
n%=3
s$="go"
PROCupdate(n%,s$)
PRINT ;n%;":";s$
END
DEF PROCupdate(RETURN number%,RETURN text$)
number%+=5
text$+="!"
ENDPROC
```

This prints `8:go!`. Each argument's destination and input value are captured
from left to right before binding the formal names. A previously undefined
scalar actual is created with its usual zero or empty-string value. Array
subscripts are evaluated once, with the usual early bounds checks; a later
argument's `SWAP` does not redirect an already captured element destination.

Changes to a formal are copied back on normal return. First, body `LOCAL`
bindings are restored; then all returning values are retained before any
destination is written. Destinations are updated in reverse parameter order.
If two RETURN arguments name the same destination, the first parameter's
value is therefore the final value. Same-name and crossed caller/formal names
preserve copy-back instead of overwriting it with their saved bindings.
Nested and recursive calls retain these dynamic-scope rules.

Numeric conversion into the formal happens when binding the arguments, and
conversion into the caller's storage happens at return. An overflow during
copy-back reports the physical `ENDPROC` or FN-result line and stops later
copy-back operations. A string/numeric argument mismatch stops during argument
evaluation, before later side effects. FN result values and staged strings
retain their ownership through local restoration and copy-back.

A function's result expression still runs under its own active error handler.
Once that expression completes and body LOCAL bindings restore, the callee's
handlers expire before copy-back. A copy-back conversion error therefore
reaches the caller's handler. Completed reverse-order destination writes and
the current formal values remain observable, while saved formal bindings,
untransferred RETURN values and an abandoned FN result release their ownership.
Normal return transfers all results and restores the saved caller bindings.

In trapping programs, earlier binary operands and multi-argument builtin
values retain explicit pending ownership until the operation consumes them.
A later failing FN or conversion releases those values before error transfer;
a nested LOCAL handler that recovers preserves the outer expression's values.
Aliases retain and release their individual references. Existing result-type
analysis avoids binary staging only when both operands are proven numeric.
Potentially owning single-argument builtin values and ordinary assignment
results use that chain until consumption as well. Compound stores protect both
operands; rejected unary values are released by the consuming runtime helper.
The existing SQR cleanup and non-owning numeric inspectors keep their own
contracts, preserving staged calls and RETURN copyback. `COLOUR` and `COLOR`
release a rejected string argument when BASIC catches the type error. A handler
can still read the original string variable. Earlier arguments keep their
side effects, later arguments are skipped, and the command emits its VDU
bytes only after every argument has converted successfully.

Whole-array actuals in scalar RETURN positions, expression or parenthesized
actuals, `TIME` destinations, and duplicate formal names remain explicit refusals. Argument functions that
write a scalar string formal's name are also refused for a call containing
RETURN parameters: the reference's saved string descriptors have
pointer-sensitive behavior that this increment does not qualify. Ordinary
calls without RETURN retain their existing acceptance. Compact C89 continues
to refuse user PROC/FN definitions.

### Scoped error trapping

C99 programs support `ON ERROR`, `ON ERROR LOCAL`, `ON ERROR OFF`,
`LOCAL ERROR`, `RESTORE ERROR`, `ERR`, `ERL`, `REPORT` and `REPORT$`.
The handler receives the BASIC error number, source record and diagnostic.
Compact C89 targets refuse error trapping explicitly.

`ERL` follows the record being evaluated, including continuation lookahead.
A failure before a continuation retains its earlier BASIC number; an operation
whose operand parsing has crossed the join reports the later record. Errors
inside a called function retain the callee's record, while conversion after a
successful return uses the closing caller record. A numeric `READ` failure
while evaluating a DATA item reports that DATA record. Successful reads restore
the READ cursor before the next operation. Physical diagnostics and BASIC
error-line values use the same source position; debugger statement stops retain
their existing locations.

The full error identity checks include these cases:

| Failure | `ERR` | `REPORT$` |
| --- | ---: | --- |
| Negative `SQR` argument | 21 | `Negative root` |
| Negative array dimension bound | 10 | `Bad DIM statement` |
| Too many array initializers | 16 | `Syntax error` |
| Invalid `DIM` query axis | 15 | `Bad subscript` |
| String array bound, query axis or element subscript | 6 | `Type mismatch` |
| Re-DIM with a different ordinary-array shape | 10 | `Bad DIM statement` |
| Too few element subscripts | 5 | `Missing ,` |
| Too many element subscripts | 27 | `Missing )` |
| Scalar element read or DIM query of a never-created array, including numeric DATA reads | 26 | `No such variable` |
| Empty numeric DATA or a malformed primary reached during numeric READ | 16 | `Syntax error` |

Negative zero remains a valid `SQR` argument. Bounds and query axes retain
their existing integer conversions and evaluation order. Excess initializer
expressions are not evaluated; values within the destination capacity have
already been committed when the capacity error is raised. Caught capacity
errors release the retained expression destination, and a rejected string
argument to `SQR` releases its temporary ownership before reporting type error 6.

Array lookup preserves the surrounding grammar. An unknown first `SWAP`
array operand reports `Missing ,`; an unknown second operand reports `No such
variable`. An unknown bare `SUM`/`SUM LEN` operand reports `Type mismatch`,
while bare `MOD` reports `No such variable`; wrapping these reductions in
parentheses reports `Missing )`. These failed reads do not create the name.
Existing null bindings retain their separate behavior. Supplied subscripts run
before a missing-subscript error; extra subscripts are rejected before their
expressions run. Incompatible re-DIM preserves the original shape and values.

A continued undefined-array write creates a null name and advances to the
first subscript token before raising error 14, without evaluating that
subscript. Unknown reads fail at the name instead. Null DIM queries use the
inner array close, and null reductions use the complete reduction close.
Failed whole-array operand resolution releases staged values and the retained
destination without committing a partial result; earlier operand effects
remain observable. String bounds, axes and indexes release rejected ownership.

Whole-array `SWAP` can exchange an existing empty binding with a dimensioned
array, another empty binding or itself. Declared element types must match;
a type error leaves both bindings unchanged. Failed lookup still does not
create a missing name. The existing LOCAL/PRIVATE/formal-array SWAP refusals
remain in force.

An existing empty binding on the left of matrix `.` reports error 16
(`Syntax error`), retaining the right operand's closing BASIC record without
evaluating later operands or changing the destination. This covers bindings
created by failed declaration/write, PRIVATE and RETURN destinations. A bare
LOCAL marker has different reference behavior and is outside this correction;
native crashes and WASM disagreements for LOCAL or right-null dot operands
remain diagnostic evidence, not successful parity anchors. The
[null-binding execution record](https://github.com/CrispStrobe/crispbasic/blob/c55cf4ad776716d9080c9fde05b91674d08aab99/validation/null-array-bindings-20261203/README.md#reviewed-integration-checkpoint)
identifies the six original programs, the 39 fixed regression programs and the
separate LOCAL-marker and right-null observations.

Error transfer discards saved LOCAL and parameter bindings beyond the selected
handler checkpoint; it retains their current values. It does not perform the
binding restoration of an ordinary procedure or function return. A global
handler discards all active call scopes. A local handler retains saves made
before it was established, so a later normal return can still restore those
older bindings. For example:

```basic
s$="global"
PROCp
PRINT s$
END
DEF PROCp
ON ERROR LOCAL PRINT s$:ENDPROC
LOCAL s$
s$="inner"
ERROR 99,"example"
ENDPROC
```

This prints `inner` twice. Moving `LOCAL s$` before `ON ERROR LOCAL` makes the
final line `global`, while the handler still prints `inner`. Parameter saves
also precede a handler established inside the called procedure.

`RESTORE ERROR` requires the current handler to be local. An invalid restore
leaves the handler chain intact and reports `ON ERROR not LOCAL`: untrappable
error 512 in the native profile, or catchable error 255 in the binary64 profile,
matching the two pinned interpreters. `LOCAL ERROR` alone does not establish a
local handler. Valid local restoration can rethrow to an outer handler.

Discarded saves release their old scalar, array and structure ownership without
freeing the current bindings. PRIVATE control records follow the active-site
rule described above. These semantics are checked against both pinned native
and WASM interpreters, including nested calls, partial parameter binding and
repeated errors. They follow BBC BASIC's documented
[LOCAL and ON ERROR LOCAL behavior](https://www.bbcbasic.co.uk/bbcwin/manual/bbcwin2.html).
The interpreter can invalidate stack-backed LOCAL arrays or structures when
their scope is discarded; post-error access to those abandoned allocations is
not a qualified compatibility surface. Generated heap ownership remains safe.

### String slice assignments

In a one-argument assignment, `LEFT$(s$)` replaces at most one less than the
target's complete length, and `RIGHT$(s$)` replaces at most one character.
`LEFT$`, `RIGHT$` and `MID$` assignments convert their position and length
arguments through checked integer expressions and then signed-32 narrowing.
The replacement is limited by the right-hand string and available target
space; `RIGHT$` aligns the actual replacement with the target's end. A `MID$`
position outside the existing string leaves it unchanged. Exactly `-1` as a
length means one less than the complete target string length, including in
`MID$` assignments. Counts below `-1` after signed-32 conversion are outside
this compiled subset: known integer literals receive an
`unsupported-slice-bound` compile diagnostic, and dynamic counts receive a
runtime source-line diagnostic. This boundary follows an observed native
BBCSDL crash for `RIGHT$(s$,-2)`; that crash is not emulated or claimed as a
passing comparison. Read-side string functions retain their separate semantics.

Slice assignment validates the target before evaluating count expressions.
Count functions may change the target; BBCSDL captures the resulting string
descriptor after those counts and before evaluating the right-hand side.
Right-hand-side functions that can bind or modify string storage are explicitly
refused with `reentrant-slice`, because a change of allocation or a SWAP can
make BBCSDL write into an earlier string allocation. The compiler does not
guess at that allocation-sensitive behavior. The conservative check follows
transitive FN/PROC calls, nested expressions, string parameter bindings, and
string assignment, LOCAL, DIM, READ, INPUT, SWAP and slice writes, even when the
string has a different name. Pure built-in expressions and user functions
without such writes remain supported, including functions that print output.

The compiler's parser is independent of the BBCSDL tokenizer/parser. In
particular, it preserves BBC's unary-operator binding and left-associative
exponentiation, signed radix literals, predefined zero-valued `A%` through
`Z%`, string slice boundary rules and decimal-only `VAL` behavior. These rules
have dedicated interpreter comparisons; familiar C operator behavior is not
used as a substitute for BASIC semantics.

Definitions must follow an unconditional top-level `END` or `QUIT`. This avoids
silently changing a program that actually executes into a definition in the
interpreter. An `END` inside a conditional is not taken as proof of termination.

For block `IF`, `THEN` must be the final characters of its physical record.
A space or tab after `THEN` instead creates an empty single-line clause in
BBCSDL. Within the compiler's structurally paired `ENDIF` grammar, the
condition is still evaluated and checked, but the following body executes
regardless of its truth value and an eventual `ELSE` body is skipped. Both
generators preserve that physical-line behavior.
Trailing-whitespace `THEN` nested inside another block or inline `IF` is
explicitly refused: a skipped outer branch scans physical records without
counting that inner clause as a block, which can choose a different `ELSE`.
The compiler does not substitute ordinary nested-block behavior for that case.

Bare `IF expression` without `THEN` or a body at the end of its physical
record evaluates the expression once, applies the ordinary checked numeric
condition conversion, and continues at the following record. This permits
`IF FNsideEffect` when the function's numeric result is intentionally unused.
Strings, division by zero and conversion overflow retain their ordinary
diagnostics; bare `IF` is not an unchecked value discard. Trailing whitespace
or `REM` leaves the clause empty. A following colon and statement on the same
record still belongs to that `IF` and is conditional. The compact C89 profile
supports bare conditions within its existing signed-32 expression subset;
`PROC`/`FN`, strings and real-number expressions keep their existing refusals.

`TIME$` reads the host's local calendar time as `Day.DD Mon YYYY,HH:MM:SS`
(24 bytes for a four-digit year), with fixed English weekday and month
abbreviations and zero-padded numeric fields. It is independent of elapsed
numeric `TIME`, and assigning `TIME` does not set the calendar clock.
Reading `TIME$` is supported only by `target: 'native'` with the
`native-bbcsdl`, `binary64` or `extended` numeric profile. The standard WASM
hosts and every cross/compact target continue to refuse it with a
source-mapped `CompileError`; no placeholder clock is supplied. Assignment
to `TIME$` remains unsupported. Ordinary time reads depend on the host's
clock and timezone, so deterministic comparisons require an explicitly
controlled clock.

`DATA` retains BBCSDL's un-tokenized contents: spellings such as `SIN` are
variable names there, rather than tokens for built-in functions. The compiler
builds the possible typed read positions and numeric expressions ahead of time;
it does not embed a BASIC parser in the executable. Only `DATA` at the start of a
source line participates in the data stream. A `DATA` statement elsewhere still
ends execution of the remainder of its line, as in BBCSDL.

An array read resolves its name before evaluating subscripts. A never-created
array name raises error 26; an existing name with no dimensions raises error
14 (`Bad use of array`). LOCAL and formal binding preserve the existence of
the name after restoring an earlier null binding. Creating destinations and
DIM declarations create that null name before a later bounds, index or storage
failure. Failed reads do not create it. These rules also apply when the array
spelling occurs in un-tokenized numeric DATA; it does not become a builtin call.

Malformed numeric DATA is diagnosed when the failing portion is reached by
`READ`. Empty items and invalid primaries raise `Syntax error`; a missing
grouping close raises `Missing )`. Earlier variable, array, arithmetic and type
errors retain precedence. An invalid separator is diagnosed at the next read
position. Finished or unfinished string operands are released when a deferred
parse error abandons the expression, including a READ inside a staged scalar
structure or structure-array call. String READ behavior and later cursor restoration remain
separate. A numeric READ consumes a bare decimal point as real zero. For
example, `DATA .,.E-2+8` supplies zero and eight. A second point in `..5`
leaves an invalid separator for the next READ. A string READ preserves the
literal spelling. The [numeric DATA compatibility record](https://github.com/CrispStrobe/crispbasic/blob/ccaeacb33b3610d4c0a4e92fe5e4c0e9eb34365e/PLAN.md#L1900-L1912)
traces the decimal-point and incomplete-exponent changes.

In numeric DATA, `missing(1/0` raises error 26 at the DATA line because lookup
precedes index evaluation. After `DIM a(1)`, `a(1/0` raises error 18, `a(2`
raises error 15, and `a(0` raises error 27. After `DIM a(1,1)`, `a(0` raises
error 5 for the missing comma. A string `READ` returns the literal field, even
when it contains an unclosed array reference. [DATA parity tests](tests/compiler-data-cases.mjs)

Relative `RESTORE +n`, `LOCAL DATA` and `RESTORE DATA` are not supported. Put
fractional/exponent expressions or expressions beginning with literal zero in
parentheses after `RESTORE`; the unparenthesized zero literal follows BBCSDL's
tokenization and resets the stream. Unquoted data requires ASCII text without
tabs; quote string data containing those characters. Literal backslashes survive
string reads. If a possible numeric read would interpret a backslash as line
continuation, quote the literal string field instead.
Numeric DATA indirection remains forbidden. These unsupported forms receive a
source-line diagnostic before C is emitted.

Structure references in numeric DATA expressions are also explicitly refused.
When a program contains any numeric `READ`, the compiler conservatively refuses
unquoted structure-looking DATA fields such as `a.0%` or `a.member%`, even if a
particular control path would consume that field as a string. This is a
source-wide boundary, not a claim that every possible typed cursor is known.
For string-only reads, unquoted `DATA a.0%` remains literal string data.
In mixed string/numeric programs, quote literal fields: for example,
`DATA "a.0%",7` with `READ label$,n%`. Quoting preserves a literal; it does
not enable evaluating a structure reference through numeric READ. Reading
ordinary supported DATA values into a structure member remains supported.

`QUIT`, `TIME` assignment and `ERROR` codes retain exact integer values before
narrowing. `ERROR` evaluates and type-checks its message for ordinary errors and
termination codes. Negative codes terminate with `(-code-1)` modulo 256; code
256 terminates with zero. Code zero reports the reference host fatal code:
512 for native/extended and 255 for binary64/WASM/board profiles. Positive codes
above 256, after signed-32 narrowing, address interpreter-internal facilities
and are excluded: known integer literals receive `unsupported-error-code`
before C generation, while dynamic values receive a source-line runtime
diagnostic before message evaluation.

`QUIT` first narrows its checked integer argument to signed 32 bits. Nonnegative
values terminate with their low eight bits. Negative values are interpreter
error controls: -257 terminates with zero, while -256 through -1 report a
source-mapped runtime error (including the reference host fatal error for -1).
Values below -257 invoke interpreter internals and receive
`unsupported-quit-code` for known integer literals, or a runtime source-line
diagnostic for computed values. Wrapped integers and the native ARM targets'
integer-conversion rules feed this same signed-32 mapping.

### PAGE and HIMEM (hosted memory profile 1)

On the native target with `native-bbcsdl` numbers, a program that uses
`PAGE`, `HIMEM` or `HIMEM = expression` reserves
an address range for itself without access rights. Its layout follows the
pinned SDL interpreter: `PAGE` is the base plus `&31C00`, `HIMEM` starts at
`PAGE + &2000000`, and the range is `&100000000` bytes on 64-bit hosts and
`&10000000` on 32-bit hosts (halved while the reservation fails). Values are
native addresses, so `link%% < PAGE OR link%% > HIMEM` correctly sorts a host
pointer as outside. Absolute addresses are host-assigned, as in the reference.

`HIMEM = n` follows `bbexec.c`: the value is truncated to an integer, aligned
down to a multiple of 4 and narrowed to a pointer. Below `END + 512` (here
`PAGE + 512`, see below), above
the base plus the reservation size, or with low 32 bits zero, it fails with
fatal error 0 `No room` (reported as error 512, not trappable). HIMEM is kept
as a 32-bit offset from the base, as the interpreter's `heapptr` is.

The compiled program's variables, arrays and strings live in host storage
outside the range, so `END` equals `PAGE` and lowering `HIMEM` does not limit
them. A request at or above `PAGE + 512` can therefore fit even when the
interpreter's program and heap would occupy that space. The native raw-memory
runtime adds allocations and indirection inside the reserved region.
[Native PAGE and HIMEM evidence](validation/ide-himem-20261204/README.md)

### WASM memory profile

On `wasm32-wasi` and `wasm32-brickwright`, profile 2 gives the compiled
program logical BASIC addresses. `PAGE` is `&31C00`, `HIMEM` starts at
`PAGE + &2000000`, and `HIMEM =` aligns down to four bytes. Its range is
`PAGE + 512` through `&3000000`. The generated program keeps its C heap,
stack and arrays in its existing linear-memory budget.

Unary `!` reads or writes `@%` and `A%` through `Z%` by their aligned word
addresses. With the SDL web graphics host, `PTR(@dir$)` addresses a
256-byte slot for unary `$`, while `^@dir$ + 4` addresses its length word.
Writing bytes and updating the descriptor length are separate operations.
The read-only `!332` slot yields the logical string accumulator address.
Literal `]332` combines it with the adjacent logical line-buffer address.
A guarded `IF EVAL(...) v$ = $(address)` can read the tokenised text from
the accumulator after an evaluation that left it intact.
`LOCAL $$address` inside a procedure or function can save that snapshot
when the address is the logical accumulator base. A normal return restores
the caller's snapshot, including after a timer interrupts a guarded read.

`^lines$(index)` gives the logical address of an eight-byte string-array
descriptor. Assign the payload word directly from another descriptor or
clear it with zero. Read or write the length word at offset four. These
assignments support the shifts used when the editors insert or delete lines.
[String-array descriptor contract](validation/ide-memory-20261204/README.md#wasm-string-array-descriptors)

For tokenized input, `PTR(PROCname)` can address a parameterless definition
in the original program. Unary `$` reads its preserved bytes up to the
next carriage return. TouchIDE uses this to write the records that seed a
new binary file.
[Binary save evidence](validation/ide-rest-20261204/README.md#wasm-binary-save-template)

`PTR(string$)` addresses the currently stored string bytes on both WASM
targets. Read one byte with `?` or a signed little-endian word with `!`.
A view expires when the last compiled reference to that string is released.
Word reads fill their high bytes with zeros when the read reaches the end
of a string. Byte writes through `?` can change bytes within the current
string length. A write to the end or beyond raises BASIC error 8. Ordinary
string assignment keeps an independent value. TouchIDE and SDLIDE read
line numbers from tokenized records this way, and TouchIDE uses byte writes
to renumber a line.
[WASM string byte view evidence](validation/ide-memory-20261204/README.md#wasm-string-byte-views)

`$^byteArray&(index)` reads up to a carriage return or the end of the
array. With managed file I/O, `INPUT#` can store a string and its trailing
carriage return at this address. If the record and terminator would exceed
the array, BASIC error 8 leaves the destination bytes intact. File commands
that open or delete managed files accept both a relative name and its
absolute `/workspace/` spelling.

`SYS("SDL_malloc")` and `SYS("SDL_free")` return numeric handles on both
WASM targets. `SYS handle, argument` calls the same program-owned heap as
the named forms. Use `DIM(s{})` to obtain the packed byte size of a
structure format. [WASM SDL allocation](validation/ide-memory-20261204/README.md#wasm-sdl-allocation)

`s{}` and `PTR(s{})` yield a logical data address. `PTR(s{}) = address`
rebinds a whole named structure to an in-bounds BASIC structure span, an
SDL allocation, or zero. A null pointer retains the structure format.
SDL allocations support numeric members.
[WASM numeric structure views](validation/ide-memory-20261204/README.md#wasm-numeric-structure-views)

`DIM p%% DIM(s{}) + 2` allocates a zeroed BASIC block for a packed
structure. The padding is optional and must be an integer literal.
BASIC-owned views support managed string members and share field values
when rebound to the same block offsets. The block survives the procedure
or function that allocated it. The literal read `!340` yields logical
`PAGE`, which dialog code uses to reconstruct its record addresses.

Compiled WASM supports `^FNname()`, `^PROCname`, indirect `FN(p)` and
`PROC(p)`, and routine references passed to scalar `RETURN` parameters.
A routine slot and its definition value are distinct handles. A
definition value read from a `%%` variable or structure member uses
`FN(^field%%)` or `PROC(^field%%)`. Indirect calls dispatch through the
compiled routine table. Clearing an installed library by raising
`HIMEM` invalidates its handles.

On both WASM targets, `PTR(a())` identifies a live named array and
`PTR(b()) = address` shares its element storage with an array of the
same type. Passing a whole array to a scalar `RETURN` parameter lets
a routine read and replace that binding. Zero clears a binding and
one denotes an undimensioned `LOCAL` marker. Handles expire when the last
binding releases their storage. These handles identify compiler-owned
arrays, while `^a$(i%)` identifies an individual string descriptor.

[WASM memory contract and evidence](validation/ide-memory-20261204/README.md#wasm-memory-profile)

## Refusals and current boundaries

Function names do not constrain their result types: `DEF FNvalue$=5` returns a
number despite its `$` suffix. The compiler infers possible successful result
types from the function's return expressions, including forward and recursive
calls. A function whose returns are consistently strings therefore retains
string-expression boundaries with or without `$` in its name.

When a function may return either a number or a string, an operator can consume
different tokens depending on the returned type. Such a boundary receives an
`ambiguous-function-boundary` diagnostic before C is emitted. For example,
`PRINT FNmixed(0)-1` is refused if `FNmixed` has both string and numeric returns,
even when that argument would select the numeric path. Analysis includes all
return statements, including unreachable branches; it does not specialize
functions for particular argument values. Assign a result with a known intended
type to an explicitly typed variable before the expression, or use the
interpreter. Bare `PRINT FNmixed(0)`, explicit PRINT separators, and expressions
whose successful result type is unambiguous remain supported.

The hosted compiler implements a subset of [run-time EVAL](validation/ide-eval-20261204/README.md),
[raw memory](validation/ide-memory-20261204/README.md), [SYS calls](validation/ide-sys-20261204/README.md),
[OS commands](validation/ide-oscmd-20261204/README.md) and [CHAIN/RUN](validation/ide-chain-20261204/README.md).
Each linked contract identifies the required target, options and supported operations.
On both WASM targets, `EVAL` uses the browser graphics host for the
supported `@` values. `CALL` can sort bounded slices of BASIC arrays
through `@fn%(14)` and `@fn%(15)`, including the initializer from the
locked `sortlib`. [Sort and lookup contract](validation/ide-rest-20261204/README.md#wasm-directory-sort-and-eval)
Both WASM targets also support literal probes for 37 IDE symbols absent from
the pinned SDL web interpreter. The lookup returns zero and a direct call
raises error 51 before evaluating its arguments. [Supported names and behavior](validation/ide-sys-20261204/README.md#absent-ide-symbols-on-wasm)
With an SDL web renderer at revision 7 or later, both WASM targets can read and
assign the signed display offsets `@ox%` and `@oy%`. [Display origin](docs/compiled-graphics-abi.md#sdl-web-display-origin-revision-7-operations-5556)
Revision 8 adds reads of the renderer's `@hwo%`, the literal
`SYS "SDL_CloseAudioDevice", @hwo%, @memhdc%` close and
`@hwo% = 0`. [Audio device](docs/compiled-graphics-abi.md#sdl-web-audio-device-revision-8-operations-5759)
Revision 9 adds reads and assignments for `@panx%`, `@pany%` and
`@zoom%`. [Pan and zoom](docs/compiled-graphics-abi.md#sdl-web-pan-and-zoom-revision-9-operations-6061)
Revision 10 adds the window flags and fullscreen statements used by
TouchIDE, plus selected VDU fields with assignment and `LOCAL`.
[Window controls and VDU fields](docs/compiled-graphics-abi.md#sdl-web-window-controls-and-vdu-fields-revision-10-operations-6265)
Revision 11 supports `CHAIN name$` and `RUN name$` on both WASM targets.
The SDL renderer loads a tokenized BASIC file from its virtual filesystem.
[Browser handoff contract](docs/compiled-graphics-abi.md#chain-through-the-sdl-web-renderer-revision-11-operation-66)
Revision 12 adds SDLIDE's browser window title, 64-bit performance counter
and render-scale quality hint. [SDLIDE startup calls](docs/compiled-graphics-abi.md#sdlide-web-startup-calls-revision-12-operations-6769)
Revision 13 adds aligned palette words through `!@hpal%` and
`@hpal%!offset`, plus selected read-only VDU bytes.
[Palette and VDU status](docs/compiled-graphics-abi.md#sdl-web-palette-and-vdu-status-revision-13-operations-7072)
Revision 14 calls the SDL web backend for `SDL_CaptureMouse`. The two
clipboard status calls reproduce the pinned BBCSDL web results in compiled
code. [Mouse capture and clipboard status](docs/compiled-graphics-abi.md#sdl-web-mouse-capture-and-clipboard-status)

SDLIDE's synthetic key routine can read the SDL keyboard queue cursors and
stage a byte through the logical keyboard buffer. Advancing the write
cursor appends the byte to the renderer queue. [Synthetic keyboard input](docs/compiled-graphics-abi.md#synthetic-keyboard-input-revision-18-operations-7879)

Revision 19 supports `LOCAL @char.x%` and `LOCAL @char.y%` for
message boxes and nested routines. The renderer keeps the saved
character dimensions until BASIC restores or discards the scope.
[Character metric scopes](docs/compiled-graphics-abi.md#character-metric-scopes-revision-19-operation-81)

Revision 20 supports `DIM saved{} = @vdu{}`, `saved{} = @vdu{}`
and `@vdu{} = saved{}` on both WASM targets. A saved VDU record stays
in the renderer, where it can retain the original TrueType font.
[VDU snapshots](docs/compiled-graphics-abi.md#vdu-snapshots-revision-20-operation-82)

Revision 21 adds the SDLIDE message box's fixed-size `SYS "SDL_memcpy"`
transfers for the first 16 palette entries and the active clipping rectangle.
Both WASM targets also support presence checks and zero assignments for
`@vdu.hf%` and `@vdu.hr%`.
[VDU regions](docs/compiled-graphics-abi.md#vdu-regions-revision-21-operations-8385)

Revision 22 supports reading `@vdu%!0` and `@vdu%!4` for the
graphics origin in the SDLIDE dialog mouse handler.
[Window and VDU fields](docs/compiled-graphics-abi.md#sdl-web-window-controls-and-vdu-fields-revision-10-operations-6265)

Revision 23 admits the six SDL blend arguments to
`SYS "SDL_ComposeCustomBlendMode"` and the active-font form of
`SYS "TTF_SizeUTF8", @vdu.hf%, text$, ^width%, ^height%`.
The sizing form accepts `TO status%` and copies dimensions on success.
The pinned browser interpreter's `SYS("TTF_SizeUTF8")` probe still
returns zero. The compiled statement uses a dedicated renderer request.
[SDL text preparation](docs/compiled-graphics-abi.md#sdl-text-preparation-revision-23-operations-8687)

Revision 24 supports the named `TTF_RenderUTF8_Blended` and
`TTF_RenderUTF8_Shaded` forms with the active font. The renderer returns
a surface ticket. `SDL_CreateTextureFromSurface`, `SDL_QueryTexture`,
`SDL_SetTextureBlendMode`, `SDL_RenderCopy`, `SDL_FreeSurface` and
`SDL_DestroyTexture` use the corresponding renderer tickets and copy
BASIC rectangle fields by value. These forms let unchanged SDLIDE
emit C for both browser targets.
[SDL text surfaces and textures](docs/compiled-graphics-abi.md#sdl-text-surfaces-and-textures-revision-24-operations-8889)

Compiled code may save the four cursor references
`^@vdu.l.x%`, `^@vdu.l.y%`, `^@vdu.c.x%` and `^@vdu.c.y%`
in integer variables and access them through word indirection.
Those references route through the VDU field mailbox. A
read of `@vdu%?64` returns the graphics colour word's low byte.

Revision 15 compares a numeric expression with `@hwnd%` using `=` or `<>`.
The renderer returns a BASIC Boolean and keeps the address in its own memory.
[Window identity comparison](docs/compiled-graphics-abi.md#sdl-web-window-identity-comparison)

The native memory profile accepts inline `OPT` and `NOP` in a single
physical record. For multi-record assembly, select `--assembler nmos6502`,
`--assembler w65c02` or `--assembler z80` on either compiled WASM target.
The [guest profile](examples/assembler/README.md) connects DIM, P%, O%,
CALL, USR and [6502](examples/assembler/CALL.md) or
[Z80 argument tables](examples/assembler/Z80.md#calling-convention) to a private 64 KiB
address space. Its [editable source interpreter](examples/assembler/INTERPRETER.md)
uses the same parser and CPU with a smaller BASIC subset.
The compiler also checks unreachable statements in the main program.

File I/O is refused by default on every compiler target with the
`unsupported-file-io` diagnostic at its original source line. This includes
`OPENIN`, `OPENOUT`, `OPENUP`, `BGET#`, `BPUT#`, `GET$#`, `PRINT#`, `INPUT#`,
`CLOSE#`, `PTR#` reads and assignments, `EXT#` and `EOF#`. Console `PRINT` and
`INPUT` remain supported. The `compileSource` API can explicitly enable managed
regular-file byte streams and default binary file records with
`{target: 'native', allowFileIO: true}` in either
the `native-bbcsdl` or `binary64` numeric profile. `allowFileIO` must be a boolean;
strings such as `"false"` are rejected. The compile CLI exposes the same opt-in
as a bare `--allow-file-io` flag:

```sh
crispbasic compile program.bas --allow-file-io
crispbasic compile program.bas --allow-file-io --emit-c
crispbasic compile program.bas --target wasm32-wasi --allow-file-io
```

Both WASM targets can use the same managed BASIC file channels with
`allowFileIO: true`. The caller supplies and receives file bytes through the
[compiled WASM workspace](COMPILED-WASM.md#managed-file-workspace). Cross targets
and the compact integer profile continue to reject compiled file operations.

The opt-in native byte-stream surface is `OPENIN`, `OPENOUT`, `OPENUP`, `CLOSE#`,
`BGET#`, `BPUT#`, `GET$#`, `PTR#` reads/assignments, `EXT#`, and `EOF#`. It uses
BBCSDL's eight managed regular-file channels (5 through 12). File operations
consume one primary expression for the channel: write `BPUT#(f%+1),65` or
`CLOSE#(f%+1)` when channel arithmetic is needed. Unparenthesized channel
arithmetic in these statements is refused at its source location. EOF byte reads
return zero without advancing the pointer; line reads consume one CR or LF, so
a CRLF pair contains an empty second line. Buffered writes preserve the native
256-byte boundaries and visibility to other open channels. `CLOSE#`, `CLOSE#0`,
and explicit `END` flush pending output; `QUIT`, unhandled errors, and natural
source fallthrough leave the pending window unpublished. File errors preserve
the applicable BBC error numbers and argument-evaluation order.

This is host filesystem access, not a filesystem sandbox. Plain regular-file
paths and symlinks to regular files are supported; device streams, raw native
`FILE*` handles, quoted/control-byte paths, offsets beyond the host's `long`
range, real `BPUT#` values outside the signed 64-bit range, and further
operations on a channel after a failed buffered write are
explicit runtime boundaries. Such unsupported operations exit with a source-line
diagnostic and cannot be caught by `ON ERROR`; `CLOSE` remains available to
clean up a failed channel. The native file-type checks inspect both the path
and the opened descriptor. Local qualification compares Linux native execution,
both numeric profiles, file bytes, error recovery, and temporary-allocation
counts; platform-native hosted checks remain a separate qualification gate.

With the same native opt-in, `PRINT#` and `INPUT#` use the pinned BBCSDL
default file format. Records have no type tags or length prefixes: an input
destination's type determines whether to read five numeric bytes or string
bytes through the next CR. File encoding is independent of the selected
compiler arithmetic profile.

- Numeric output first narrows to binary64, then rounds to 32 significant
  bits with halfway ties away from zero. The record contains four
  little-endian fraction/sign bytes and an exponent biased by 128. Underflow
  produces five zero bytes; exponent overflow, including a rounding carry,
  raises catchable `ERR 20` (`Number too big`) before channel lookup or writing
  any part of that number.
- Numeric input accepts the default floating representation and legacy
  signed 32-bit integer records whose exponent byte is zero. Truncated
  records use zero for missing bytes without advancing `PTR#` beyond EOF.
  Conversion to the destination type happens after consuming the record.
- Strings contain forward bytes followed by CR (`0x0D`). LF, NUL and high
  bytes are preserved; an embedded CR ends the next string read and leaves
  the suffix for another read. Unterminated strings end at EOF. String
  lengths above 65,535 bytes are supported within ordinary allocation limits.
- Each statement evaluates and converts its channel primary once. Item
  expressions or destination subscripts then execute in order, before their
  respective channel lookup. Empty item lists still convert the channel
  but perform no channel lookup. Commas separate items; malformed or trailing
  separators are source-mapped compile errors. `INPUT#` string mutations
  participate in the existing slice and `RETURN`-argument lifetime guards.

Records share the qualified 256-byte byte-stream cache. A caught encoding
error followed by `END` flushes earlier pending items; an unhandled error
preserves only completed windows. The historical three overflowing-record
programs and additional boundary fixtures cover this distinction. Alternate
64-bit/80-bit numeric file modes selected through `*FLOAT64`/`*FLOAT80` remain
outside the compiled contract, as do the other OS commands. Default builds,
both WASM hosts, cross targets and compact C89 continue to refuse file I/O.

The original arithmetic codec and its earlier cache failures are preserved
in the [historical work-in-progress checkpoint](https://github.com/CrispStrobe/crispbasic/tree/48bb900f9379241d833dd0f4a91d1dcb4f263552).
The current implementation uses the later managed byte-window runtime and
cross-reads files with native BBCSDL in both directions. Fixed oracle bytes,
interoperability, overflow recovery and ASan/UBSan tests cover both generated
numeric profiles. [Independent pinned-oracle observations](https://github.com/CrispStrobe/crispbasic/blob/1514268f56a7ea6e05084596d856e725fe5e4f5f/validation/file-record-oracle-20261202/README.md)
record the default format and evaluation order. These local results do not
replace hosted qualification of the final candidate and integration base.

Other syntax outside the table also receives a source diagnostic. Current
examples include file operations without the explicit native opt-in, unsupported graphics forms,
and interpreter formatting-system variables. `STOP` is refused because its interpreter
diagnostic behavior differs from plain program termination; use `END` where
normal termination is intended. `SPC` / `TAB(...)` formatting in `INPUT`
remains outside the supported input grammar.

Conventional paired backslash continuations are supported in assignments,
`PRINT`, `DIM` declarations, `PROC` calls and the bounded block-IF and inline-IF
conditions described below. The outgoing backslash must be
the final character of its physical line, and the next source record must begin with a backslash
(indentation before that marker is allowed). Operands, parenthesized
expressions, array indices and call arguments can span these records:

```basic
message$ = "first part " + \
  \ "second part"
DIM values%(2), \
  \ other%(3)
PRINT message$; \
  \ "!"
END
```

The shared parser retains the original token positions and never merges names,
numbers or operators across a join. Both C99 and compact C89 emission support
this syntax within their existing language profiles. Runtime error positions
also follow expression evaluation: a failing variable or built-in keeps its
original line, while an arithmetic operation whose lookahead has crossed a join
uses the continuation line. In trapping C99 programs, `ERL` follows the same
cursor using the authored BASIC number (or the prepared number for unnumbered
source). Function calls restore the closing caller record after a successful
return; failures inside the call retain the callee record.

### Continued block-IF conditions

The candidate in [PR #81](https://github.com/CrispStrobe/crispbasic/pull/81)
admits a block condition spanning conventional paired continuation records:

```basic
IF 1 + \
  \ 2 = 3 THEN
  PRINT "yes"
ELSE
  PRINT "no"
ENDIF
END
```

IF must be the first token of its logical record (indentation is allowed).
THEN must be the final token and the exact final characters of the final
physical record: no trailing space, tab, colon or body statement. The header
may not contain a preceding statement, nested inline IF or another structural
control keyword. All existing name/delimiter, operator and paired-marker
restrictions remain. A standalone final THEN continuation record and empty
intermediate marker records are admitted within the same bounds.

Conditions retain existing expression evaluation and numeric-profile rules.
The fixed independent anchors cover nested false-block skipping without
condition side effects, left-to-right arguments, eager AND/OR evaluation,
array-reference parameters, scalar RETURN copyback, recursion, and caught
ERR/ERL/REPORT$ locations. RETURN copyback completes before condition truth
conversion. Supported integer forms also use the compact C89 path; strings,
structures, RETURN parameters and error trapping retain their separate compact
refusals.

The first header record remains a valid GOTO/GOSUB target under the existing
line-flow contract. Entry into any later header record is unsupported, including
a record containing only continuation markers. Literal targets refuse with a
source-mapped `CompileError`, code `unsupported-jump`. A computed target that
reaches one of those records exits with status 1 and the physical source-line
diagnostic `unsupported-jump: cannot enter a continued block-IF condition`.
This terminal refusal cannot be caught by ON ERROR. The reference's partial
record-entry behavior (Missing \\, error 55, in the preserved example) is not
implemented by this boundary.

Fresh execution of the saved source, including the jump correction, passes
132 core checks and 42 comparisons against each pinned interpreter. The
[execution recovery](validation/ide-block-if-20261204/README.md) preserves the
original hosted failures and compact Windows byte-stream repair. Each changed
composition still requires its complete current-source hosted gate.

### Continued inline-IF conditions

An IF condition may span paired records with a nonempty inline body on the
final physical record. THEN is optional in this form:

```basic
flags% = &30003
IF 1 + \
  \ 2 = 3 flags% AND= &30000 ELSE flags% = 0
PRINT ;flags%
END
```

IF must begin the logical record. The condition consumes every continuation;
its body, optional THEN, and any inline ELSE clauses stay entirely on the final
record. The existing assignment, PRINT, DIM, TIME assignment and PROC-call
statements are admitted there, including colon-separated simple statements.
A condition may finish immediately before the final join. Marker-only
intermediate records retain their source identity.

The original expression and inline-clause semantics apply: outer block skips
do not evaluate skipped conditions; argument side effects remain ordered;
array arguments and RETURN copyback complete before branch selection. Error
locations retain the observed first, continued or callee record. Strings,
dynamic DIM, structures, functions, RETURN parameters and error trapping retain
their existing compact-profile limits.

A statement prefix before IF, an inline body continued onto another record,
THEN before a join, and empty or colon-only true bodies explicitly refuse.
Nested inline IF and control-flow/event statements within a continued inline
record remain outside this slice. These restrictions preserve physical-record
branch scanning; flattening a continued body can incorrectly select an ELSE
which both reference interpreters skip.

As with block headers, the first record remains a valid jump target. Literal
entry into any later record, including the final record containing the body,
refuses with `unsupported-jump`. Computed GOTO/GOSUB, ON tables and targeted
RETURN reaching those records terminate with status 1 and the physical
source-line diagnostic `unsupported-jump: cannot enter a continued inline-IF
condition`, outside ON ERROR trapping. Partial-record entry is not implemented.

The [independent fixtures](tests/compiler-inline-if-continuation-cases.mjs)
and [qualification evidence](validation/ide-inline-if-20261204/README.md)
bind implementation and execution separately from whole-IDE support.

### Continued guard chains ending in ENDPROC

Inside a PROC, two physical records can contain successive inline IF guards
followed by a single ENDPROC. Each condition fits on its own record. The
paired backslashes go between guards immediately before the next IF. Each
record must contain at least one guard.

```basic
DEF PROCrefresh(oldX%, x%, oldY%, y%, force%)
IF oldX% = x% IF oldY% = y% \
  \ IF NOT force% ENDPROC
PRINT "refresh"
ENDPROC
```

Guards evaluate once, left to right. The first false value skips the remaining
guards on both records and continues on the next physical record. If every
guard succeeds, ENDPROC follows the ordinary procedure return rules, including
LOCAL restoration and RETURN-parameter copyback on success. A literal or
computed GOTO can target the first guard record. Entry at the second record
has the continued inline-IF jump diagnostic described above.

A GOSUB in the current procedure must return to its caller before ENDPROC
can return from the procedure. Reaching ENDPROC with a pending subroutine
raises BASIC error 13 on the ENDPROC record. A pending GOSUB in the caller
allows the callee to return normally. The same frame check applies to
ordinary ENDPROC and to FN results. A function evaluates its result first,
including any effects or errors from that expression. A successful result
in the wrong frame raises error 7. A successful procedure return performs
RETURN-parameter copyback. A failed exit can transfer control to a handler.

At subroutine exit, bindings and LOCAL handlers introduced inside the
subroutine are restored. An enclosing LOCAL handler resumes at its saved
GOSUB depth. A global handler takes control with no pending subroutines.
[Interpreter examples](tests/compiler-gosub-return-cases.mjs) cover early and
terminating ENDPROC, FN result evaluation, handler selection and copyback.

The optional line target on RETURN has a separate profile boundary. Native
x64 BBCSDL and WASM BBCSDL can both reach the specified line with different
remaining procedure or subroutine frames. The binary64 profile follows the
WASM behavior. In native-bbcsdl and extended profiles, a targeted RETURN in
a PROC/FN raises a compile-time `unsupported-jump`. At top level with more
than one pending GOSUB, the generated program terminates with a source-line
`unsupported-jump` before evaluating the target expression. A single
top-level GOSUB can still use a targeted RETURN. Ordinary RETURN retains its
subroutine behavior. [Observed target and frame combinations](validation/ide-chained-if-20261204/targeted-return-summary.json).

This form requires a leading IF, exactly one join, and ENDPROC as the sole
body. THEN, ELSE, colon-separated statements, a split inside a predicate,
and additional joins are outside this form. A user-defined PROC continues to
require a full C99 target. The [numbered fixtures](tests/compiler-chained-if-cases.mjs)
exercise physical error locations on both sides of the join.

### Continued ELSE tails and WHEN lists

A logical line may also join when every paired backslash directly follows
`ELSE`. Each later record then begins a statement of that ELSE clause:

```basic
ON ERROR LOCAL IF ERR<>17 PRINT "other" : END ELSE \
\ IF n% >= 3 EXIT REPEAT ELSE \
\ PRINT "again ";n%
```

The interpreter's IF scans only its own record for ELSE. In this form each
non-final record ends with ELSE, so that scan always finds the same ELSE as on
the joined line. A completed clause, `ON ERROR` and event registration skip to
the end of the record, and the statement loop then skips each following record
that begins with the paired backslash. The joined line therefore has the same
behavior. Errors report the record that holds the failing statement.
The form admits IF, THEN, ELSE, QUIT, END, RETURN, ENDPROC, ERROR, RESTORE,
EXIT with its loop keyword, LOCAL after RESTORE or an ON event, and ON followed
by ERROR, CLOSE, TIME, MOVE, MOUSE or SYS. THEN that ends the final record
(a block IF), GOSUB, CASE, loops, DATA and LOCAL statements are refused. So is a
join after a body: there the interpreter's ELSE scan stops at the record end.

A `WHEN` value list may join before its first colon:

```basic
WHEN FNinside(X%, Y%, \
\           scrollx%, scrolly% + maxy%) AND NOT drag%:
```

A failed WHEN resumes the interpreter's search at the next physical record. That
record begins with the paired backslash and is never a WHEN. A match finishes
the list through the joining scanner. The group admits no other control keyword,
and a join after the colon is refused.

Records after the first are not line entries for either form. A literal
GOTO, GOSUB or RESTORE to one is refused with `unsupported-jump`. A computed
entry terminates with a source-line `unsupported-jump` diagnostic. In the
interpreter such an entry joins forward to the next record. If that record has no backslash, the result is error 55.
[Fixtures](tests/compiler-record-join-cases.mjs) are checked against both
pinned interpreters.

### Other continuation boundaries

Except for the block, inline, guarded ENDPROC, ELSE-tail and WHEN-list forms above, control statements and definitions (`IF`, `ELSE`,
loops, `CASE`, `DEF`, and related forms), `INPUT`,
`LOCAL`, `READ`, `RESTORE`, `DATA` and `REM` cannot share a continued
logical line. Ordinary continued assignments and output are allowed inside
otherwise uncontinued loop, conditional and procedure bodies. Trailing spaces
or text after an active backslash, unpaired markers, split compound operators,
incomplete decimal exponents, a name separated from its opening parenthesis
or brace, and `LET` separated from its target receive source-position
diagnostics. These forms can have different physical-record behavior in the
interpreter. When branch-skipping begins before a body continuation, an ELSE on
a later physical record may be skipped; this is why continued bodies remain
unsupported. Backslashes inside strings, comments and literal DATA
retain their existing meaning. These compiler boundaries do not restrict
interpreter execution or bundled programs.

An `INPUT` target subscript may call an ordinary function. If that function (or
a function/procedure it calls) can itself execute `INPUT`, compilation refuses
the reentrant input-buffer behavior. Evaluate that index in a preceding BASIC
statement to make the order explicit. Unsupported constructs are diagnosed at
the source, never left for accidental C parsing or silently skipped.

A diagnostic contains the filename, physical editor line, column, BASIC line
number and an error code. Runtime-only conditions such as an out-of-range
subscript, undefined variable, division by zero or exhausted memory are checked
by the generated support runtime. A successful compilation is not a proof that
every runtime path will complete.

## Numeric profiles

BBCSDL itself uses different floating representations on its supported CPU
families. The compiler makes that choice explicit instead of presenting one
host's arithmetic as universal:

| Profile | Representation | Independent reference used by tests |
| --- | --- | --- |
| `native-bbcsdl` | Extended `long double` on x64; binary64 on ARM/ARM64/WASM, selected in generated C | Native BBCSDL on the matching host |
| `binary64` | 64-bit IEEE `double`, including its math and number formatting paths | BBCSDL WASM's binary64 evaluator |
| `extended` | Explicit host `long double` | Native x64 BBCSDL |

The native AArch64 profile also preserves the qualified interpreter build's
saturating conversion of out-of-range real expression operands to signed
64-bit integers. This is distinct from the explicit `binary64` profile, whose
WASM reference reports a range error. Native ARMv7 has its own qualified GCC
ARM EABI conversion for real values assigned to `%` variables, including
wrapped results near or beyond 2^64, and register-specific behavior for
negative shift counts. The generated C implements these results with defined
unsigned operations and explicit range checks, without depending on undefined
C casts or shifts. Differential tests retain the boundary and overflow cases
on each host, with explicit expected results for that host. The portable
`binary64` profile used on Pico and Uno keeps the WASM conversion semantics.

Pico and Uno select `binary64`. `#` variables store a double in every profile,
including BBCSDL's stored-zero representation. Integer expression values have
a separate signed 64-bit representation. Unsuffixed variables, arrays, scalar
parameters and `LOCAL` bindings retain that integer tag; assigning an exact
integer above 2^53 does not silently round it through binary64. Ordinary `%`
arithmetic likewise retains exact intermediate integers before its checked
32-bit assignment conversion.

`%%` variables, arrays, members, parameters, `LOCAL`/`PRIVATE` bindings and
`FOR` controls store a signed 64-bit integer in every C99 profile. This is the
reference representation: BBCSDL's WASM and ARM builds keep a binary64 `double`
and a tagged 64-bit integer in the same variant, so `%%` storage and integer
arithmetic are exact while real arithmetic rounds to binary64. Integer
`+`, `-` and `*` that overflow 64 bits promote to a binary64 real; `DIV`,
`MOD`, shifts and bitwise operators use the int64 operands. Assigning a real
truncates toward zero; under `binary64` a value outside the int64 range is
error 20 `Number too big`, as in the WASM reference, where the native AArch64
profile saturates like its interpreter build. Narrowing to `%` is the checked
32-bit conversion. PRINT and `STR$` follow `@%`, so a value beyond nine digits
prints in exponent form unless `@%` asks for more digits. The binary64
profile admits `%%` on the hosted native, `wasm32-wasi` and
`wasm32-brickwright` routes, which are qualified against the WASM reference
including real WASM builds. Pico, Uno and the other binary64 board routes keep
a `target-precision` refusal until they are qualified on their toolchains.

Native x87 real arithmetic normalizes an exponent-zero result, including
negative zero and subnormals, to positive integer zero. This applies at each
arithmetic step, including the additions in `SUM`; binary64 retains its signed
zero and subnormal results. For example, `PRINT ;0/-7` prints `0` under the
native x87 profile and `-0` under binary64. Literal parsing, unary negation,
typed storage, and multiplication's zero-operand shortcut have their own
reference rules and do not receive a blanket formatting-time normalization.

Decimal literals and `VAL` use the same original numeric-text routine. It
preserves integer results and follows BBCSDL's separate whole/fraction scaling
and exponent conversion. Substituting a host's `strtod` would change observable
rounding and overflow boundaries. These cases, integer-returning functions,
64-bit shift intermediates and typed `FOR` bounds have differential fixtures
for both profiles.

For a string made entirely of repeated `9` digits, `VAL` has two distinct
boundaries. An unsuffixed numeric variable can retain positive infinity
after the floating-point range is exceeded. The decimal scaling operation
itself can also raise BASIC error 20 (`Number too big`).

| Reference representation | Last finite digit count | Digit counts returning positive infinity | First digit count raising error 20 |
| --- | ---: | ---: | ---: |
| Binary64 (Wasm) | 308 | 309–530 | 531 |
| Extended (Linux x64) | 4,932 | 4,933–8,210 | 8,211 |

These counts apply to this digit pattern. Leading zeroes, a decimal fraction,
and an explicit exponent follow their own conversion steps. For example, on
binary64, `VAL(STRING$(309,"9"))` prints `INF` with the default format.
Appending `"E0"` or prefixing `"-"` raises error 20 at the evaluation line.
Printing a stored infinity in fixed format produces `inf`. Comparisons,
`SGN`, `ABS`, `INT` and checked arithmetic retain their own BASIC semantics.
Binary64 can negate a stored infinity and print `-INF`. On x64 extended
precision the interpreter can misinterpret the result as a string. Compiled
unary minus on this value raises a source-line range error (20).

Native ARM targets share the binary64 decimal limits above. Their subsequent
integer conversions differ. On ARM64, `INT` and integer expression operands
saturate to the signed 64-bit endpoints for positive and negative infinity.
Explicit `%`, `%%`, `&` and `#` stores reject either with error 20. On
ARMv7 a direct store of positive infinity produces `-1` in a `%` variable
and `255` in an `&` variable. A store of negative infinity produces `1` in
both. `%%` and `#` stores reject both signs on ARMv7.

For Pico, the build selects the compiler's full double and `printf`
implementations instead of the SDK's compact alternatives. For Uno, an original
binary64 decimal formatter and GCC libf7 packing adapter preserve subnormals
and nearest-even rounding. Independent host cases and actual MCU UART output
check these paths; see [COMPILING-BOARDS.md](COMPILING-BOARDS.md). Generated
statement scopes let AVR GCC reuse temporary stack storage between statements.

Real wall-clock timing and unseeded randomness are not deterministic test
outputs. Tests seed `RND` and check `TIME` invariants rather than comparing two
different runs' elapsed time as though they happened simultaneously.
The native `TIME$` parity test controls only the wall-clock provider and leaves
the pinned interpreter and generated program's calendar conversion intact.
Its 25 fixed UTC/timezone anchors cover every English month and weekday,
Gregorian leap day, midnight/year changes, both daylight-saving transitions,
fractional timezone offsets and dates beyond the signed-32 epoch boundary.
All three native C99 numeric profiles compare exact output under ASan/UBSan;
foreign-CPU clock providers remain outside this direct native test.
Separate host core checks compile and execute recorded UTC anchors and bare
`IF` side-effect/error-report anchors without a sanitizer dependency. Both
Windows x64 and Windows ARM64 compiler jobs explicitly select these checks.

## Portable pin behavior

The pin API uses the existing BASIC signatures:

```basic
PROCpinMode(13,"output")
FOR pulse%=1 TO 3
  PROCdigitalWrite(13,1)
  PROCdelay(20)
  PROCdigitalToggle(13)
  PROCdelay(20)
NEXT
PRINT FNmillis
END
```

Native generated programs provide a deterministic logical host with pins
0..255, retained output latches, pull-up input reads and an explicit millisecond
clock. Reading a floating input or writing an input pin is an error. Set
`CRISPBASIC_TRACE=/path/to/events.jsonl` to record pin operations and delays.
`PROCdelay` advances this logical clock; native `TIME` continues to use elapsed
host time independently.

The Pico adapter calls pico-sdk GPIO/time functions and uses UART stdio. The
Uno adapter uses the ATmega328P GPIO ports, UART0 and Timer0. Board pin numbers
refer to their actual target pin maps; `FNmillis` and delays use target time.
The generated firmware goes through the same ELF/HEX/UF2 formats expected by
the existing flash and emulation routes.

Building firmware is recorded as **build-only** until a simulator or physical
board actually runs it. The board verification script accepts Brickwright's
checkout, runs supported emulators and compares observed pin transitions where
available; unavailable emulator routes remain explicitly build-only. A native
logical pin trace is not described as an AVR or RP2040 CPU simulation.

## Browser and JavaScript API

The frontend is browser-safe: it uses no Node filesystem APIs, external process,
network request or interpreter. Its platform and runtime sources are normal
module strings. Brickwright can therefore generate C in its existing browser
editor before handing it to the ordinary build/flash/emulate routes.

```js
import {compileSource, CompileError} from '@crispstrobe/crispbasic/compiler';

try {
    const result = compileSource('PRINT "hello"\nEND\n', {
        filename: 'hello.bas',
        target: 'native',
        numericProfile: 'native-bbcsdl'
    });
    // result.c is the complete translation unit.
    // result.sourceMap maps BASIC numbers to physical editor lines.
    // result.metadata records the target, profile and independent compiler.
} catch (error) {
    if (error instanceof CompileError) console.error(error.diagnostics);
    else throw error;
}
```

`target` is a canonical name from `compile --list-targets --json`. Omit
`numericProfile` to use that target's default. Small C89 targets require
`portable-integer`; the frontend reports unsupported features explicitly.
`numericProfile: 'binary64'` with the native platform also lets
the host test runner execute the board arithmetic profile without pretending
to execute firmware.

## Evidence and clean-room boundary

```sh
npm run test:compiler
npm run test:compiler:parity
npm run test:compiler:wasm-parity
```

The differential suites compile generated C with GCC, execute it independently,
execute the source in the real BBCSDL core, and compare stdout as bytes. The
same core does not implement both sides. The native and binary64 suites have
separate reference backends and backend-specific entrypoints. Missing required runtime/toolchain artifacts are
failures, not passing skips. Regression tests cover source refusals, actual
runtime failures and retained allocation counts around recursive/local and
string `CASE` paths.

The compiler was written without studying or copying ABC, !BBC_C, or any other
proprietary compiler. BBCSDL's permitted zlib source was used for interpreter
builds and semantic reference (including the `RND` sequence), alongside direct
language probes. The compiler lexer, parser, C generator and support runtime are
original BSD-3-Clause code. Existing BBCSDL notices remain in the interpreter
builds and [`THIRD-PARTY-NOTICES.md`](THIRD-PARTY-NOTICES.md).

Passing a corpus is evidence about the tested behavior, not a claim that every
possible BBC BASIC program or every resource-constrained board program has
been proven equivalent. The supported syntax, explicit refusals, target
profiles and recorded execution evidence define the current contract.

## Optional CrispLib CRC-16 library

With the [tested CrispLib SDK revision](https://github.com/CrispStrobe/CrispLib/tree/259574574bd57690ec3708d1b2c6b89390844daf), the
rich and compact code generators can call the same C89 checksum routine.
Use `FNclcrc16(state,octet)` with an initial state of 65535 and one integer byte
per call. The result is the next unsigned CRC-16/CCITT-FALSE state. Numeric
inputs outside the state (0…65535) or byte (0…255) range return −1.

```sh
git clone https://github.com/CrispStrobe/CrispLib.git crisplib-sdk
git -C crisplib-sdk checkout --detach 259574574bd57690ec3708d1b2c6b89390844daf
SDK="$(cd crisplib-sdk && pwd)"
node bin/crispbasic.mjs compile example.bas --allow-crisplib-crc16 --emit-c -o example.c
clang -std=c99 -I"$SDK" -I"$SDK/include" example.c "$SDK/c/core/crc16.c" -lm -o example
```

For compact host C89 add `--numeric-profile portable-integer` and use
`-std=c89`. JavaScript consumers pass `allowCrispLibCRC16: true` to
`compileSource`. The supplied function name is reserved only with this option.
The SDK includes the native BBCSDL adapter and executable cross-target fixtures.

## Indexed signed-16 search

Enable the two search reporters with `--allow-crisplib-search --emit-c` or
`allowCrispLibSearch: true`. Both the rich and portable-integer generators
include the matching SDK binding when a program uses either reporter.
The SDK's numbered BASIC routine checks the actual array dimension, searches
a sorted signed-16 prefix, and returns its lower bound and found flag.
Append the SDK's `bindings/basic/search.bas` and `search-compiled.bas`
to your caller, then link the generated C with `c/core/search.c`. See
[CrispLib's BASIC and Logo search guide](https://github.com/CrispStrobe/CrispLib/blob/259574574bd57690ec3708d1b2c6b89390844daf/docs/search-basic-logo.md)
for the array contract and a runnable example.

## Bounded signed-16 sort

Use `--allow-crisplib-sort` with `--emit-c` (or `allowCrispLibSort: true`
through the compiler API). The SDK routine sorts the zero-based, half-open
range `[clfirst%, cllimit%)` of `cldata%()` in place, after checking all
`cln%` signed elements. It writes zero to `clstatus%` on success, one on
invalid input. Append the SDK's `bindings/basic/sort.bas` and
`bindings/basic/sort-compiled.bas` after the caller. The rich and compact
builds both link `c/core/sort.c` with `-I"$SDK" -I"$SDK/include"`.

The SDK checkout in the CRC example contains all three modules. To combine them,
pass all three `--allow-crisplib-*` options with `--emit-c` and link
`c/core/crc16.c`, `c/core/search.c` and `c/core/sort.c`. The search and sort
routines each need their BASIC binding files. The [qualification record](validation/crisplib-consumer-20261205/README.md)
includes the provider checks and the standalone Spectrum replay.

[Supplier revision](https://github.com/CrispStrobe/CrispLib/tree/08c26a51778de3a2a2a24c6f5822eb4b8474a530).

## Explicit PRNG state

The combined SDK revision contains CRC, search, sort, PRNG, hexadecimal,
JSON, INI, Q8.8, and both Base64 providers. Use it to link the providers together
or to build the browser runtime with JSON, INI, Q8.8 and both Base64 providers enabled. The browser build
verifies the selected provider inputs by hash. [Combined CrispLib SDK revision](https://github.com/CrispStrobe/CrispLib/tree/f133c3a42a11b3b842c02f140a96178932be84e6).

Compile `PRINT FNclprngnext(1)` with `--emit-c --allow-crisplib-prng`
or set `allowCrispLibPrng: true` in the compiler API. Link the emitted C
with the supplier's `c/core/prng.c` and `-I"$SDK" -I"$SDK/include"`.
The result is 171. Keep the return value as the state for the next call.
The generator accepts integer states 1 through 30268. Out-of-range
states return 0, as do fractional numbers in the rich profile.
Native BBCSDL and restricted browser BBCSDL can append the supplier's
`prng-interpreter.bas` (with the native SYS shim) or `prng-standalone.bas`
respectively.

[Supplier adapters](https://github.com/CrispStrobe/CrispLib/tree/f7b42383265c24af9b7f8d49d561cd743e910f9f/bindings/basic)

## Bounded hexadecimal decoding

Enable `--allow-crisplib-hex --emit-c` and link `c/core/hex.c` from the
corresponding CrispLib SDK. `FNclhexpair(high,low)` accepts two ASCII codes
and returns a byte, or −1 for an invalid pair. The SDK's
`bindings/basic/hex.bas` uses this reporter to validate the complete input
before writing any output to the caller's array. See the SDK's hex guide for
the array interface, reserved line numbers and interpreter providers.

## Bounded JSON tokenization

Use `--allow-crisplib-json --emit-c` with the CrispLib SDK, add its root and
`include` to the C include path, and link `c/core/json.c`. The same three
reporters run in the rich C99 and compact integer C89 profiles.

```basic
10 r%=FNcljsonput(0,91):r%=FNcljsonput(1,55):r%=FNcljsonput(2,93)
20 PRINT ;FNcljsontokens(3,2)
30 PRINT ;FNcljsonfield(1,1):PRINT ;FNcljsonfield(1,2)
40 END
```

This stages `[7]`, prints two tokens and the inner value's byte offsets 1 and
2. Stage up to 127 bytes in consecutive positions beginning at zero. Pass the
length and token capacity (0–12) to `FNcljsontokens`. After success,
`FNcljsonfield(index,field)` reads kind (0), start (1), end-exclusive (2)
or child count (3). A new put or count invalidates the previous inspection.
The CrispLib JSON guide documents tokenizer results and accepted syntax.

For the native BBCSDL interpreter, append the SDK's numbered
`bindings/basic/json-interpreter.bas` and load its native JSON adapter.
For the restricted browser interpreter, build with
`CRISPLIB_JSON_ROOT=/path/to/CrispLib node scripts/build-wasm.mjs`. This
links the parser into the worker, records the supplier input hashes and places
both MIT notices in the runtime's `licenses` folder. Ship those notices with
applications that use the provider.

The qualified JSON browser build checks its supplier inputs against
`src/crisplib-json-package.mjs`. Flat release staging and the headless
single-file HTML bundler verify the receipt and both license files. The HTML
includes the full notices in its runtime metadata. Native interpreter programs
that load the SYS adapter reserve `cljsonstarted%` for its per-program reset.

## Bounded INI lookup

Enable `--allow-crisplib-ini --emit-c` for rich C99 or compact integer C89.
Include the SDK root and its `include` directory when compiling generated C,
then link `c/core/ini.c`. The two reporters accept integers. The request consists
of the ASCII section, LF (10), key, LF and the INI document, up to 127 bytes
in total. An empty section selects global assignments.

```basic
10 REM Stage the global key x and the document x=7.
20 r%=FNcliniput(0,10):r%=FNcliniput(1,120):r%=FNcliniput(2,10)
30 r%=FNcliniput(3,120):r%=FNcliniput(4,61):r%=FNcliniput(5,55)
40 PRINT ;FNclinifield(1,-1):PRINT ;FNclinifield(1,0)
50 END
```

The program prints the length 1 and the ASCII code 55 for the character 7.
Supply indices in order from zero and check each put status. Repeated field lookups reuse the staged
request. Use field −1 for length and fields from 0 for individual bytes.
Capacity counts value bytes. A malformed request returns −1, a missing key −2,
an insufficient capacity −3, and an invalid argument or field −4. A failed
put invalidates the staged request. Start a new request at index zero.

For the native BBCSDL interpreter, append `bindings/basic/ini-interpreter.bas`
from CrispLib and load the accompanying `ini-interpreter.c` SYS adapter linked
with `c/core/ini.c`. Reserve lines 57000–57170 and `clinistarted%` for its
per-program state. To build the restricted browser interpreter, set
`CRISPLIB_INI_ROOT=/path/to/CrispLib` when running `node scripts/build-wasm.mjs`.
The release and offline HTML bundler verify the provider receipt and include
the CrispLib MIT and inih BSD-3-Clause notices. The JSON module has a separate
build switch and may be enabled alongside INI.

## Signed Q8.8 multiplication

Use `FNclq8mul(a,b)` with raw signed integers in the range −32768 through
32767. One unit represents 1/256. For example, `PRINT ;FNclq8mul(384,384)`
prints 576, representing 1.5 × 1.5 = 2.25. Exact half steps round away from
zero and products saturate at either endpoint. Both operands must be integral
and in range. The operation has no persistent state.

For generated rich C99 or compact C89, pass `--allow-crisplib-q8 --emit-c`,
include the SDK root and its `include` directory, and link `c/core/q8.c`.
Native BBCSDL programs append the SDK's `bindings/basic/q8-interpreter.bas`
(lines 57200–57270) and load the matching `q8-interpreter.c` SYS adapter
linked with the provider. For the browser interpreter, set
`CRISPLIB_Q8_ROOT=/path/to/CrispLib` when running `node scripts/build-wasm.mjs`.
The worker, flat release and offline HTML carry the provider's MIT notice.

## Bounded Base64 encoding

The `--allow-crisplib-base64-encode` option enables `FNclb64eput(index,byte)` and `FNclb64eread(capacity,field)` in rich C99 and compact C89 output. Link with `c/core/base64_encode.c` and include both the CrispLib root and its `include` directory. The native interpreter uses `bindings/basic/base64_encode-interpreter.bas` and the matching C SYS shim. The optional browser build selects this provider with `CRISPLIB_BASE64_ENCODE_ROOT`.

Stage 0–93 binary bytes in order. Index zero starts a fresh request. Use `FNclb64eput(-1,0)` for empty input. Read with capacity 0–124 and field −1 for the encoded length. A zero-based field returns an ASCII code. A short capacity returns −2 and permits a retry. For example, staging the byte 255 yields four output bytes, 47, 119, 61, 61 (`/w==`). The decoder has a separate buffer, so a program can feed the encoder output directly to it.

## Bounded Base64 decoding

The optional `--allow-crisplib-base64` flag enables two integer functions in rich C99 and compact C89 output. Link the generated C with `c/core/base64.c` and add the matching CrispLib root and its `include` directory to the include path. For the native interpreter load the SDK's `bindings/basic/base64-interpreter.c` SYS shim and append `bindings/basic/base64-interpreter.bas`. To build the browser interpreter, set `CRISPLIB_BASE64_ROOT` to the same SDK and run `node scripts/build-wasm.mjs`.

`FNclb64put(index,byte)` stages ASCII codes in order, up to 124 bytes. Index zero starts a request. Use `FNclb64put(-1,0)` for empty input. `FNclb64read(capacity,-1)` returns the decoded length, and a zero-based field returns a decoded byte. The capacity is 0 through 93. For example, staging 81, 81, 61, 61 (`QQ==`) returns byte 65 at field zero. The first successful read finalizes the request in place. Every new program starts empty.

The function returns −1 for invalid input, −2 for insufficient capacity, −3 for a missing decoded byte and −4 for a staging or argument-range error. Retry a short capacity with a larger value, or start another input at index zero. See the [CrispLib frontend guide](https://github.com/CrispStrobe/CrispLib/blob/984a363143b37ca5b3e2d7c8deb73117e5cd98b2/docs/base64-basic-logo.md).

## CRC-8/SMBUS

`FNclcrc8(state,octet)` updates a CRC one byte at a time. Initialize the
state to zero and use the returned integer as the next state. The polynomial
is 0x07 with no reflection or final XOR. This program feeds the ASCII bytes
for `123456789` and prints 244 (0xF4).

```basic
10 state%=0
20 FOR octet%=49 TO 57:state%=FNclcrc8(state%,octet%):NEXT
30 PRINT ;state%
40 END
```

Both arguments must be whole numbers from 0 through 255. A numeric value
outside that domain returns −1. A string raises a numeric type error. Compact
C89 uses the compiler's portable-integer subset.

For compiled programs, enable `--allow-crisplib-crc8 --emit-c` or pass
`allowCrispLibCRC8: true` to `compileSource`. Include the CrispLib root and
its `include` directory and link `c/core/crc8.c`. Native BBCSDL programs
append `bindings/basic/crc8-interpreter.bas` (lines 55400–55460) and load the
`crc8-interpreter.c` SYS adapter linked with that same provider. For the
restricted browser interpreter, set `CRISPLIB_CRC8_ROOT` to the supplier
checkout and run `node scripts/build-wasm.mjs`. The flat runtime and offline
HTML bundler verify the provider hashes and include the CrispLib MIT notice.

## Lowercase hexadecimal encoding

Enable `--allow-crisplib-hex-encode` with `compile --emit-c`, or set
`allowCrispLibHexEncode: true` in the compiler API. The rich C99 and portable
C89 programs link with `c/core/hex_encode.c` from CrispLib. Give the C
compiler both the supplier checkout and its `include` directory as include
paths. The separate `--allow-crisplib-hex` option enables the decoder.

```basic
10 r%=FNclhexeput(0,175)
20 FOR i%=0 TO FNclhexeread(2,-1)-1
30 PRINT CHR$(FNclhexeread(2,i%));
40 NEXT:PRINT
```

This prints `af`. Stage up to 63 bytes in consecutive positions starting at
zero. Position zero starts a new input, and `FNclhexeput(-1,0)` starts an
empty one. `FNclhexeread(capacity,-1)` reports the encoded length. For a
nonnegative field it returns the ASCII byte at that zero-based position.
Capacity ranges from 0 to 126. The frontend returns −1 for an invalid byte,
−2 for insufficient capacity, −3 for a field past the result within the
allowed field range, and −4 for invalid staging order or argument ranges.
Retry a short read with more capacity to encode the previously staged bytes.

For native BBCSDL, append CrispLib's `bindings/basic/hex_encode-interpreter.bas`
and load the accompanying SYS shim linked to the provider. Its BASIC definitions
use lines 54000–54170 and the per-program flag `clhexestarted%`. For the
restricted interpreter, build with `CRISPLIB_HEX_ENCODE_ROOT=/path/to/CrispLib`
and `npm run build:wasm`. CLEAR resets the staged bytes. The browser package and
offline bundler verify the input hashes and include the CrispLib MIT notice.

## Gregorian month lengths and date validation

Use `FNcldatevalid(year,month,day)` with the same calendar option to test a full date.
It returns the integer `1` for a valid date and `0` for invalid numeric inputs.
For instance, `FNcldatevalid(2000,2,29)` returns `1` and `FNcldatevalid(1900,2,29)` returns `0`.

Use `FNcldaysinmonth(year,month)` to obtain the number of days in a
proleptic Gregorian calendar month. Years 1 through 9999 and months 1
through 12 are accepted. February 1900 has 28 days, February 2000 has
29, and October 1582 has 31 under this calendar. An out-of-range or
fractional numeric argument returns zero. A string raises a type error.

```basic
10 PRINT ;FNcldaysinmonth(1900,2)
20 PRINT ;FNcldaysinmonth(2000,2)
30 END
```

For rich C99 or compact C89 output, select `--allow-crisplib-calendar
--emit-c`. Add the CrispLib checkout and its `include` directory to the
C include path and link `c/core/calendar.c`. Compact targets use the
existing portable-integer profile. The native BBCSDL interpreter uses
`bindings/basic/calendar-interpreter.bas` and its matching SYS shim.
Set `CRISPLIB_CALENDAR_ROOT` when building the restricted Wasm interpreter
to include the provider in the offline runtime and its MIT notice in the
staged release. The default interpreter and compiled applications without a
calendar call carry no calendar provider.

## Ceiling division

`FNclceildiv(n,d)` returns the number of whole blocks of size `d` needed
for `n` units. The numerator accepts integers from 0 to 32767 and the
denominator from 1 to 32767. Fractions and numbers outside these ranges
return −1. A string raises a numeric type error.

```basic
10 blocks%=FNclceildiv(32767,128)
20 PRINT ;blocks%
30 PRINT ;FNclceildiv(blocks%,16)
40 END
```

This prints `256` blocks and `16` batches. For rich C99 or portable-integer
C89 select `--allow-crisplib-ceildiv --emit-c` or `allowCrispLibCeildiv: true`.
Add the CrispLib checkout and its `include` directory to the C include path
and link `c/core/ceildiv.c`. Native BBCSDL programs append
`bindings/basic/ceildiv-interpreter.bas` and load its matching C SYS shim.
For the restricted Wasm interpreter, set `CRISPLIB_CEILDIV_ROOT` to that
checkout during the build. Staging verifies the inputs and includes the MIT
notice.

## Greatest common divisor

`FNclgcd(a,b)` computes the greatest common divisor of integers from 0 through
32767. One zero argument returns the other argument. Two zeros return zero.
An out-of-range or fractional numeric argument returns −1. A string raises
the usual numeric type error. The compact profile accepts integer expressions.

```basic
10 PRINT ;FNclgcd(84,30)
20 PRINT ;FNclgcd(0,32767)
30 END
```

The example prints `6` and `32767`. Select `--allow-crisplib-gcd --emit-c`
for rich C99 or portable-integer C89 output. Add the CrispLib checkout and
its `include` directory to the C include path and link `c/core/gcd.c`.
The native BBCSDL route uses `bindings/basic/gcd-interpreter.bas` and the
matching C SYS shim. Setting `CRISPLIB_GCD_ROOT` to the supplier checkout
when building the restricted Wasm interpreter links the same provider and
packages the CrispLib MIT notice with the runtime.

## Counting set bits

`FNclpopcount16(high,low)` counts the set bits in a 16-bit word supplied as two
octets, most significant first. For example, `PRINT ;FNclpopcount16(128,1)`
prints `2`, and `PRINT ;FNclpopcount16(255,255)` prints `16`. A fraction or
a number outside 0 through 255 returns −1. A string raises a numeric type error.

For compiled programs select `--allow-crisplib-popcount16 --emit-c` or
`allowCrispLibPopcount16: true`. Include the CrispLib root and its `include`
directory and link `c/core/popcount16.c`. This works with rich C99 and compact
portable-integer C89 output. Native BBCSDL programs append the supplier's
`bindings/basic/popcount16-interpreter.bas` and load its matching C SYS shim.
For the restricted Wasm interpreter set `CRISPLIB_POPCOUNT16_ROOT` to the
supplier checkout when running `node scripts/build-wasm.mjs`. Its release
receipt verifies the provider inputs and carries the MIT notice.

## Integer square root

`FNclisqrt(n)` returns the floor of the square root of an integer from 0
through 32767. For example, `FNclisqrt(32760)` returns 180 and
`FNclisqrt(32761)` returns 181. Negative numbers, fractions and numbers above
32767 return −1. A string raises a numeric type error.

For rich C99 or portable-integer C89 output, select `--allow-crisplib-isqrt
--emit-c` or set `allowCrispLibIsqrt: true`. Include the CrispLib root and its
`include` directory and link `c/core/isqrt.c`. Native BBCSDL programs append
`bindings/basic/isqrt-interpreter.bas` and load the corresponding C SYS shim.
Build the restricted Wasm interpreter with `CRISPLIB_ISQRT_ROOT` pointing to
the supplier checkout. The build verifies its header, core and MIT notice and
records their hashes for release staging.


### Packed BCD bytes

With `--emit-c --allow-crisplib-bcd-decode`, `FNclbcddecode(&42)` returns
42. Each hexadecimal digit must be 0 through 9. Invalid digits, fractions
and numbers outside 0 through 255 return −1. Strings raise a type error.
Add the CrispLib root and its `include` directory to the C include path and
link `c/core/bcd_decode.c`. For restricted interpreter packages, set
`CRISPLIB_BCD_DECODE_ROOT` to the same supplier checkout at build time.

### CrispLib Circuit firmware

Pass `--allow-crisplib-circuit --crisplib-circuit-api PATH --emit-c` with
the portable-integer profile to compile named peripheral calls such as
`FNCircuitMotorForward(motor%)`. Set `PATH` to CrispLib's
`bindings/circuit/basic-native.json`. From JavaScript, pass the parsed
manifest as `circuitApi` and set `allowCrispLibCircuit: true`.

Compile the emitted C against the matching CrispLib SDK and link
`c/core/circuit_api.c` with the board provider. For LCD and OLED text,
also link `c/core/circuit_text.c`. The compact profile accepts text
literals for those calls. Each character must fit in one byte. Numeric
arguments outside the signed 16-bit range return −1 before calling the
provider. The existing `FNclcircuit` reporter continues to work with
`--allow-crisplib-circuit`.

See the [CrispLib Circuit API](https://github.com/CrispStrobe/CrispLib/tree/main/docs/circuit-api)
for device references and board-specific build recipes.
