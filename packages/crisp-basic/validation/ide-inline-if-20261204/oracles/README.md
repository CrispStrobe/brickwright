# Continued inline-IF independent behavior probes

The two probe scripts execute original small programs only through the locked
native and WASM interpreters. Generated C did not supply the expected outputs.
`native-probes.json` / `wasm-probes.json` contain 55 programs;
`native-extra-probes.json` / `wasm-extra-probes.json` contain 29. All 84 exact
sources, statuses and output bytes agree across both references (168 executions).
The independent fixed test set selects 62 admitted programs plus 12 explicit
refusals from those observations plus the separately replayed legacy source; the remaining probes preserve exploratory
control-flow boundaries rather than implying that they are supported.

## Admitted slice specified by these anchors

IF begins the logical record. Its condition consumes paired continuations;
its nonempty inline body, optional THEN and optional ELSE all occur on the
last physical record. PRINT, assignments (including AND=), PROC calls and DIM
reuse their existing ordinary statement contracts. THEN may be omitted, as
it is in SDLIDE's original FNsearch/FindFlags pattern. A colon may separate
the condition from its body. A first-record condition whose expression
lookahead crosses the last join is separately anchored.

Both condition values select the expected inline body/ELSE, with every later
physical record unconditional. Nested ordinary/continued block IFs preserve
their own ELSE; a skipped outer block never evaluates the inner condition's
function calls. Multi-statement colon bodies preserve order. FN arguments,
array references, scalar RETURN copyback, string ownership, numeric members,
loop visits, selected PROC and DIM statements retain fixed observed outputs.

## Errors and jump entry

Missing variables on the first condition record report that first record.
DIV after lookahead, final operands, completed string truth conversion and
selected body errors report the final physical/BASIC record. A callee failure
retains its own record; an error after its normal return reports the caller's
continued record. RETURN copyback completes before condition-conversion and
selected-body errors. First-header static/computed jump entries remain valid.

Partial-header entry is not equivalent to executing the complete condition:
GOTO the middle record of the preserved three-record probe reports Syntax
error (16) at BASIC 90; GOTO the final record reports Missing \ (55) at BASIC
100. The compiler must keep explicit static/runtime refusal boundaries rather
than claim either partial-entry behavior.

## Retained physical-record boundaries

A continued inline body cannot be flattened into the admitted condition form.
For example, false IF followed by a continued PRINT body ignores the ELSE on
that later record and prints only the subsequent tail. THEN before a join has
the same false-path difference. Statement prefixes, nested inline prefixes,
empty continued clauses, final-record nested IF and control-flow bodies remain
outside this initial slice, even where an exploratory reference source has
well-defined output. The original source/output observations are retained.

The reference receipt records all runtime identities and source/output hashes.
Hosted artifact provenance and qualification of generated applications belong
to the parent continuation's separate validation record.

## Independent candidate review

`adversarial.mjs` then checked 40 additional original source shapes: 80 live
interpreter executions and 70 native/binary64 generated-C executions with
UBSan. All admitted runs matched their reference bytes/status; ten profile
attempts retained expected refusals. Multiple or empty ELSE clauses, padded
colon bodies, outer-ELSE and deeper block nesting, unary/NOT/comparison/paren
joins, marker-only records and additional error-cursor shapes are preserved
in `adversarial-results.json`. `adversarial-summary.json` records actual
compiler source hashes; this review is local execution, not hosted integration.

`legacy-fixture.json` separately preserves two interpreter observations for
the exact formerly refused block-core inline source. Both print `wrong` plus
CRLF, and the same original source is now an admitted fixed fixture. The
existing dynamic-DIM fixture was preserved with its erroneous compact flag
removed: that profile still requires literal compact bounds.
