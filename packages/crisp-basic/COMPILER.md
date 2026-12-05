# Compiling BBC BASIC with CrispBASIC

`crispbasic compile` translates a defined, structured BBC BASIC subset into a
C translation unit and invokes a real C toolchain. Generated
programs contain C statements, C functions, and a small support runtime. They do
not contain the BBCSDL interpreter, tokenized BASIC, an evaluator, or a bytecode
dispatch loop.

The established C99 profile is described below. Small systems also have an
explicit checked-integer C89 profile. The [compilation target guide](COMPILATION-TARGETS.md)
lists all 35 targets, toolchains, formats, numeric profiles and boundaries.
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

`npm run verify:compiled-wasm` and `npm run test:compiled-wasm:browser` require
the local/global handler program on both targets alongside all 28 earlier
applications. The existing direct/worker, five-host artifact-reuse and
Chromium/Firefox/WebKit gates execute the resulting 30-application matrix.
The separate direct clang/WASI qualification retains its 28 nontrapping
applications; this change does not add a clang setjmp/longjmp implementation.
Current-candidate hosted qualification with pinned Emscripten 3.1.64 remains
required; local execution with another toolchain version is separate evidence.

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
| Variables | Default numeric variables, double variables ending in `#`, 32-bit integer variables ending in `%`, 8-bit unsigned byte variables ending in `&`, and strings ending in `$`. Identifiers may contain letters, digits, `_`, and `` ` `` (starting with a letter, `_`, or `` ` ``). Extended-profile native programs also accept `%%` integer variables. |
| Expressions | Arithmetic, signed `DIV`/`MOD`, exponentiation, comparisons (`=`, `==`, `<>`, `><`, `<`, `>`, `<=`, `=<`, `>=`, `=>`), `AND`/`OR`/`EOR`/`NOT`, and shifts (`<<`, `>>`, `>>>`). Comparisons and shifts share BBCSDL's non-chaining relational precedence level below `+`/`-`, and string expressions terminate before non-concatenation arithmetic operators (so `PRINT "a"-1` prints two items). Operands are evaluated in source order. True is `-1`; false is `0`. |
| Assignment | `=`, `+=`, `-=`, `*=`, `/=`, `^=`, `AND=`, `DIV=`, `EOR=`, `MOD=`, `OR=` (for strings, `=` and `+=`) and optional `LET`. Scalar assignment targets are created initialized to zero/empty before RHS evaluation (`getput` semantics). Numeric conversion and overflow checks follow the target interpreter rather than relying on C signed overflow. |
| Arrays | `DIM` with inclusive upper bounds and one or more dimensions; numeric, integer, byte and string elements; computed subscripts; runtime dimension and bounds checks. Whole-array scalar fills, comma-separated initializer lists, C99 copies/arithmetic/compound assignments, rank/upper-bound queries, numeric/string `SUM`, string-byte `SUMLEN` and C99 numeric `MOD` norms are supported within the grammar below. Repeating DIM with the same shape retains existing elements. Bounds and indices use checked integer conversion and signed-32 narrowing; each index is checked before evaluating later indices. |
| Procedures/functions | `DEF PROCname(...)`, `PROCname(...)`, `ENDPROC`, `DEF FNname(...)`, single-line `= expression` results, inline statement bodies, multiline functions, recursion, scalar value and `RETURN` parameters, and named whole-array reference and `RETURN` parameters (`PROC`/`FN` names may also start with a digit or `` ` ``). Zero-argument calls may omit parentheses. |
| Local scope | Scalar `LOCAL` and `LOCAL array%()` followed by `DIM`. Parameters and locals have BBC BASIC's dynamic scope, with saved bindings restored on return. Parameter bindings are captured before argument side effects. A LOCAL array allocation belongs to the executing `DIM` frame, including when a nested function dimensions an inherited LOCAL name. |
| Conditionals | Single-line `IF ... [THEN] ... [ELSE ...]` (matching BBCSDL physical-line `ELSE` chaining and empty `:` clauses), bare `IF expression` at the end of its physical record, block `IF ... THEN` / `ELSE` / `ENDIF`, and `CASE ... OF` with comma-separated `WHEN` values, optional `OTHERWISE`, and `ENDCASE`. `IF`, `WHILE` and `UNTIL` convert numeric conditions via checked integer conversion (`expri()`). |
| Computed procedure dispatch | `ON index PROCfirst(...),PROCsecond(...) [ELSE statements]` on C99 targets. The signed-32 selector is one-based; only the selected call captures bindings and evaluates arguments. An out-of-range selector takes the physical-line `ELSE`, or raises error 40 (`ON range`) if none immediately follows the call list. |
| Loops | `FOR ... TO ... STEP ... NEXT`, `WHILE ... ENDWHILE`, `REPEAT ... UNTIL`, and `EXIT FOR [var]`/`WHILE`/`REPEAT`. A `NEXT` list can close matching nested loops. `FOR` captures typed bounds and step on entry, preserves post-test entry behavior, and compares the incremented value before storage conversion. |
| Output | `PRINT`, `SPC primary` / `SPC(...)`, `TAB(x)` / `TAB(x,y)`, semicolon/comma separators, apostrophe newlines and hexadecimal `~`. Numeric fields, CRLF, Latin-1 and embedded NUL string bytes are preserved. `@%` starts at `&90A` and controls field width, general/exponential/fixed precision, decimal commas and the high-byte `STR$` opt-in. A nested `PRINT` inside a function retains its caller's field width; `LOCAL @%` restores the control on return. |
| Structures | Scalar/string members, nested structures and array members, prototype and inline structure arrays, whole-structure copy and `SWAP`, structure and whole structure-array reference parameters, `LOCAL` bindings, and whole structure-array rank/bound queries on C99 targets. Raw addresses/layout are refused. |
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
Linux/macOS pipe host; directly launching an opted-in graphics executable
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
procedure boundary. `ON ... GOTO`, `ON ... GOSUB`, error/event traps, bare `ON`,
indirect procedure calls and continued `ON` statements remain outside this
increment. Use the interpreter for those forms.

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
The [recorded correction](PLAN.md#priority-14-deferred-ack-c89-profile--next-wave-corpus-compatibility)
preserves both original counterexamples and independent native/WASM evidence.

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
default numeric, `#`, `%`, `&`, `$`, and native-profile `%%` are separate types.
Binary64 retains its existing refusal of `%%` storage.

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
outside this subset. Compact C89 retains its existing exclusion of all user
`PROC`/`FN` definitions; it does not claim array-reference parameter support.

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
contracts, preserving staged calls and RETURN copyback. Statement-level
numeric consumers such as COLOUR retain a separately documented ownership
limitation under [Priority 14](PLAN.md#priority-14-deferred-ack-c89-profile--next-wave-corpus-compatibility).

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
remain diagnostic evidence, not successful parity anchors. Exact
counterexamples, qualification scope and remaining DATA parser limits are in
[PLAN Priority 14](PLAN.md#priority-14-deferred-ack-c89-profile--next-wave-corpus-compatibility).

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
literal spelling. The remaining numeric DATA differences are recorded in
[the plan](PLAN.md).

Relative `RESTORE +n`, `LOCAL DATA` and `RESTORE DATA` are not supported. Put
fractional/exponent expressions or expressions beginning with literal zero in
parentheses after `RESTORE`; the unparenthesized zero literal follows BBCSDL's
tokenization and resets the stream. Unquoted data requires ASCII text without
tabs; quote string data containing those characters. Literal backslashes survive
string reads. If a possible numeric read would interpret a backslash as line
continuation, quote the literal string field instead.
Numeric DATA indirection remains forbidden. These unsupported forms receive a
source-line diagnostic before C is emitted.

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

Compilation fails before emitting C when it encounters `EVAL`, inline assembly,
indirection (`!`, `?`, `$` and related forms), raw-memory `DIM`, dynamic program
or library loading, native `CALL`/`USR`, `SYS`, `OSCLI`, or star OS commands. It
does not replace these with no-ops or interpreter calls. The full source is
checked, including unreachable statements.

File I/O is refused by default on every compiler target with the
`unsupported-file-io` diagnostic at its original source line. This includes
`OPENIN`, `OPENOUT`, `OPENUP`, `BGET#`, `BPUT#`, `GET$#`, `PRINT#`, `INPUT#`,
`CLOSE#`, `PTR#` reads and assignments, `EXT#` and `EOF#`. Console `PRINT` and
`INPUT` remain supported. The `compileSource` API can explicitly enable managed
regular-file byte streams and default binary file records with
`{target: 'native', allowFileIO: true}` in either
the `native-bbcsdl` or `binary64` numeric profile. `allowFileIO` must be a boolean;
strings such as `"false"` are rejected. The compile CLI exposes the same opt-in
as a bare `--allow-file-io` flag for native C99 builds and C emission:

```sh
crispbasic compile program.bas --allow-file-io
crispbasic compile program.bas --allow-file-io --emit-c
```

The CLI and API refuse file I/O by default. Runtime execution, bundling and
target discovery do not accept this compile-only flag. Both WASM targets,
all cross targets and the compact integer profile remain refused:
their standard hosts have no qualified filesystem contract. Generating C is not
evidence that a WASM filesystem or a cross-target file runtime exists.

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
`PRINT`, `DIM` declarations and `PROC` calls. The outgoing backslash must be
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

Continuation support remains deliberately bounded. Control statements and
definitions (`IF`/`ELSE`, loops, `CASE`, `DEF`, and related forms), `INPUT`,
`LOCAL`, `READ`, `RESTORE`, `DATA` and `REM` cannot share a continued
logical line. Ordinary continued assignments and output are allowed inside
otherwise uncontinued loop, conditional and procedure bodies. Trailing spaces
or text after an active backslash, unpaired markers, split compound operators,
incomplete decimal exponents, a name separated from its opening parenthesis
or brace, and `LET` separated from its target receive source-position
diagnostics. These forms can have different physical-record behavior in the
interpreter; in particular, a skipped IF branch does not see an ELSE on a
continuation record. Backslashes inside strings, comments and literal DATA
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
32-bit assignment conversion. The explicit binary64 profile currently refuses
`%%` variable declarations with a source diagnostic; it does not claim complete
wide-integer variable/loop support on those targets.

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
