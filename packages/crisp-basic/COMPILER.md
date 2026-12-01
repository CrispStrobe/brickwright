# Compiling BBC BASIC with CrispBASIC

`crispbasic compile` translates a defined, structured BBC BASIC subset into a
C translation unit and invokes a real C toolchain. Generated
programs contain C statements, C functions, and a small support runtime. They do
not contain the BBCSDL interpreter, tokenized BASIC, an evaluator, or a bytecode
dispatch loop.

The established C99 profile is described below. Small systems also have an
explicit checked-integer C89 profile. The [compilation target guide](COMPILATION-TARGETS.md)
lists all 34 targets, toolchains, formats, numeric profiles and boundaries.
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
| Arrays | `DIM` with inclusive upper bounds and one or more dimensions; numeric, integer, byte and string elements; computed subscripts; runtime dimension and bounds checks. Whole-array scalar fills, comma-separated initializer lists, rank/upper-bound queries, numeric/string `SUM` and string-byte `SUMLEN` are supported within the grammar below. Repeating DIM with the same shape retains existing elements. Bounds and indices use checked integer conversion and signed-32 narrowing; each index is checked before evaluating later indices. |
| Procedures/functions | `DEF PROCname(...)`, `PROCname(...)`, `ENDPROC`, `DEF FNname(...)`, single-line `= expression` results, inline statement bodies, multiline functions, recursion, scalar value and `RETURN` parameters, and named whole-array reference parameters (`PROC`/`FN` names may also start with a digit or `` ` ``). Zero-argument calls may omit parentheses. |
| Local scope | Scalar `LOCAL` and `LOCAL array%()` followed by `DIM`. Parameters and locals have BBC BASIC's dynamic scope, with saved bindings restored on return. Parameter bindings are captured before argument side effects. A LOCAL array allocation belongs to the executing `DIM` frame, including when a nested function dimensions an inherited LOCAL name. |
| Conditionals | Single-line `IF ... [THEN] ... [ELSE ...]` (matching BBCSDL physical-line `ELSE` chaining and empty `:` clauses), block `IF ... THEN` / `ELSE` / `ENDIF`, and `CASE ... OF` with comma-separated `WHEN` values, optional `OTHERWISE`, and `ENDCASE`. `IF`, `WHILE` and `UNTIL` convert numeric conditions via checked integer conversion (`expri()`). |
| Loops | `FOR ... TO ... STEP ... NEXT`, `WHILE ... ENDWHILE`, `REPEAT ... UNTIL`, and `EXIT FOR [var]`/`WHILE`/`REPEAT`. A `NEXT` list can close matching nested loops. `FOR` captures typed bounds and step on entry, preserves post-test entry behavior, and compares the incremented value before storage conversion. |
| Output | `PRINT`, semicolon/comma separators, apostrophe newlines and hexadecimal `~`. Numeric fields, CRLF, Latin-1 and embedded NUL string bytes are preserved. `@%` starts at `&90A` and controls field width, general/exponential/fixed precision, decimal commas and the high-byte `STR$` opt-in. A nested `PRINT` inside a function retains its caller's field width; `LOCAL @%` restores the control on return. |
| Input | `INPUT`, a leading literal prompt, comma-separated targets, numeric/string input and `INPUT LINE`. Quoted fields support doubled quotes. |
| Data | Line-initial `DATA`, typed `READ`, bare `RESTORE` and absolute line expressions. String reads preserve unquoted spaces, quoted commas and empty items. Numeric reads evaluate ASCII expressions and variables when read, through generated C and the qualified numeric runtime. Exhaustion, missing lines and numeric errors retain source-line diagnostics. |
| Strings | `ASC`, `CHR$`, `LEN`, `LEFT$`, `RIGHT$`, `MID$`, `STRING$`, `INSTR`, `STR$`, hexadecimal `STR$~`, and `VAL`. Strings carry an explicit byte length. |
| Maths | `ABS`, `ACS`, `ASN`, `ATN`, `COS`, `DEG`, `EXP`, `INT`, `LN`, `LOG`, `PI`, `RAD`, `SGN`, `SIN`, `SQR`, `TAN`, and `RND`. Seeded random sequences can be compared deterministically. |
| Time/termination | Read/write numeric `TIME` in centiseconds, `END`, `QUIT` and explicit `ERROR`. Unhandled runtime errors terminate with a line diagnostic. |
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
Each request flushes previous output and receives its result before execution
continues. `MOUSE` samples before assigning its destinations sequentially.
Other targets explicitly diagnose this syntax as `unsupported-graphics-target`.
Graphics host availability does not change ordinary `INPUT` or file contracts.

Within `PRINT`, a comma restores the numeric field width and retains the final
newline, while a final semicolon suppresses it. Hexadecimal mode introduced by
`~` lasts across adjacent expressions and apostrophe newlines, permits string
items, and is reset by a semicolon or comma. `STR$~` retains its separate numeric
conversion rules. These forms are covered by native and WASM differential tests.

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

The first initializer is one scalar primary: a literal, variable, built-in,
unary primary, or parenthesized expression. Parentheses are required around a
user FN call or arithmetic/string expression in this first position. Later
comma-separated values use ordinary scalar expressions. For example:

```basic
DIM values%(2)
values%() = 9
values%() = 1, values%(0) + 1, values%(1) + 1
REM The elements are now 1, 10, 10.
values%() = (2.5 * 2.5)
REM Each integer element is now 6.
```

Unparenthesized array arithmetic is deliberately refused: in BBCSDL,
`values%() = 2.5 * 2.5` has different conversion behavior from the
parenthesized scalar expression. Whole-array copies, array-valued expressions,
compound whole-array assignments remain outside the
compiled subset.

The target descriptor is captured before the RHS. Every fitting list value is
evaluated and converted in order before any element is written, so aliases and
functions observe the old array until the list is complete. A conversion error
stops before later expressions. An overlong list commits the fitting prefix,
then reports the excess comma's physical line without evaluating that extra
expression. C99 staging uses checked heap storage; compact C89 uses scalar
temporaries and retains its no-heap contract. These temporaries contribute to
a program's memory needs in addition to its declared array storage.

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

All three operations require a whole, named array operand. Array-valued
expressions, slices and copies remain outside this subset.
String reduction totals above `INT32_MAX` receive an explicit
runtime diagnostic; this avoids the reference implementation's unqualified
signed-length overflow. String concatenation additionally checks the target's
address-space and allocation limits before copying any bytes.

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
Element assignment, element `SWAP`, whole-array fills and initializer lists,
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
Programs without array or scalar RETURN parameters keep their existing array allocation layout.

Array actuals must be plain named whole arrays. Array-valued expressions,
slices, an extra parenthesized wrapper, scalar/element actuals for array
formals, array `RETURN` parameters, whole-array `SWAP` involving any formal-array
name, and duplicate formals in the same scalar/array namespace are explicitly
outside this subset. Compact C89 retains its existing exclusion of all user
`PROC`/`FN` definitions; it does not claim array-reference parameter support.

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

Whole-array RETURN, expression or parenthesized actuals, `TIME` destinations,
and duplicate formal names remain explicit refusals. Argument functions that
write a scalar string formal's name are also refused for a call containing
RETURN parameters: the reference's saved string descriptors have
pointer-sensitive behavior that this increment does not qualify. Ordinary
calls without RETURN retain their existing acceptance. Compact C89 continues
to refuse user PROC/FN definitions.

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

`DATA` retains BBCSDL's un-tokenized contents: spellings such as `SIN` are
variable names there, rather than tokens for built-in functions. The compiler
builds the possible typed read positions and numeric expressions ahead of time;
it does not embed a BASIC parser in the executable. Only `DATA` at the start of a
source line participates in the data stream. A `DATA` statement elsewhere still
ends execution of the remainder of its line, as in BBCSDL.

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

File I/O is refused on every compiler target with the `unsupported-file-io`
diagnostic at its original source line. This includes `OPENIN`, `OPENOUT`,
`OPENUP`, `BGET#`, `BPUT#`, `PRINT#`, `INPUT#`, `CLOSE#`, `PTR#` reads and
assignments, `EXT#` and `EOF#`. Console `PRINT` and `INPUT` remain supported;
use the interpreter or a full native bundle for programs that need files.

This boundary follows an observed compatibility failure in the attempted
native extension: BBCSDL's default records use five-byte numeric values and
CR-terminated strings, while the extension wrote LF-delimited decimal text.
An independent codec corrected completed records and cross-reader tests, but
fatal-error probes exposed BBCSDL's additional 256-byte file-cache semantics.
A console-flushing `_Exit` experiment also lost already completed blocks.
The incomplete implementation, unchanged failing tests and measurements are
preserved in the [separate file-I/O work-in-progress checkpoint](https://github.com/CrispStrobe/crispbasic/tree/48bb900f9379241d833dd0f4a91d1dcb4f263552).
They are not passing qualification for this compiler. The interpreter and
bundler file routes retain their existing behavior.

Other syntax outside the table also receives a source diagnostic. Current
examples include `GOTO`/`GOSUB`, `ON ERROR`, file operations,
`WIDTH(string$)`, screen-character `GET(x,y)`, unsupported graphics forms,
interpreter formatting-system variables, whole-array
expressions and whole-array `RETURN` parameters. `STOP` is refused because its interpreter
diagnostic behavior differs from plain program termination; use `END` where
normal termination is intended. `INPUT` forms with multiple embedded prompt
segments are outside the supported input grammar.

Conventional paired backslash continuations are supported in assignments,
`PRINT` and `PROC` calls. The outgoing backslash must be the final character of
its physical line, and the next source record must begin with a backslash
(indentation before that marker is allowed). Operands, parenthesized
expressions, array indices and call arguments can span these records:

```basic
message$ = "first part " + \
  \ "second part"
PRINT message$; \
  \ "!"
END
```

The shared parser retains the original token positions and never merges names,
numbers or operators across a join. Both C99 and compact C89 emission support
this syntax within their existing language profiles. Runtime error positions
also follow expression evaluation: a failing variable or built-in keeps its
original line, while an arithmetic operation whose lookahead has crossed a join
uses the continuation line. Function calls restore the caller's physical line
after their arguments.

Continuation support remains deliberately bounded. Control statements and
definitions (`IF`/`ELSE`, loops, `CASE`, `DEF`, and related forms), `INPUT`,
`DIM`, `LOCAL`, `READ`, `RESTORE`, `DATA` and `REM` cannot share a continued
logical line. Ordinary continued assignments and output are allowed inside
otherwise uncontinued loop, conditional and procedure bodies. Trailing spaces
or text after an active backslash, unpaired markers, split compound operators,
incomplete decimal exponents, a name separated from its opening parenthesis,
and `LET` separated from its target receive source-position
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
