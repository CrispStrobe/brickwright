# BBC BASIC and ACK BASIC in Code

## Explicit choices and preserved source

The **BAS** editor's **CrispBASIC (in app)** profile runs BBC BASIC. The
separate **ACK BAS / ACK BASIC** editor selects the ACK BASIC frontend. A `.bas`
suffix does not select or translate a dialect: opening a `.bas` file in the
ACK BASIC editor retains that explicit choice; the normal BASIC editor keeps
its own profile.

Crossing between these editors opens an independent draft. Both authored
texts are retained in the existing Code document envelope using its
`inAppDraft` projection contract. Editing a draft increments the document
revision without replacing its primary source. Editing the primary source
invalidates generated projections but retains independent authored drafts.
Autosave, fresh restore and switching back preserve both exact buffers,
including line endings, comments and numbered source. Explicit file/example
imports still create a replacement document, as in the other Code editors.

This closes a reproduced loss: on the earlier main, entering ACK BASIC and
typing replaced the authored BBC document and emptied its buffer. The
regression exercises the actual editor methods, starting in each dialect,
editing both, saving and constructing a fresh editor after every switch.

## Source diagnostics

`bw-lang/ack-source-profile.js` checks recognizable BBC-only requirements at
the shared `compileAck` entry point, before either packaged compiler loading
or a hosted request. It reports a filename, physical line, column and optional
BASIC line number for procedures, VDU output, multiline FN definitions, and
portable pin/timing calls. It does not modify or translate the source.

Strings, DATA values and comments are excluded from this check. Ordinary ACK
syntax and type errors remain the ACK compiler's responsibility. The valid
ACK single-expression `DEF FN` form is retained; a blanket ban on `FN` would
incorrectly reject that language feature. User-defined single-expression
functions may also use a name resembling a portable helper.

## Explicit compiled-C boundary

The adapter checks CrispBASIC's generated target/standard header before ACK
admission. Generated C99 remains with its selected C99 toolchain and numeric
profile, including the Pico SDK and Uno binary64 routes. No `.c` extension or
available ACK compiler overrides that selection.

The current consumer has one qualified compact handoff:

| Source route | Compiler frontend and target | Consumer boundary |
| --- | --- | --- |
| BBC subset → `cpm8080` / C89 | ACK C → `cpm` | Existing explicit compact CP/M-8080 route |
| BBC subset → C99 | Its selected C99 target toolchain | Refused by ACK admission |
| Other compact C89 targets | Their standalone CrispBASIC adapters | Refused by this generic ACK wrapper until startup and packaging are qualified |
| Authored ACK BASIC | ACK BASIC selected explicitly | Separate source and runtime contract |

In particular, standalone CrispBASIC DOS uses its own startup/packaging path;
its use of an ACK backend does not make the editor's generic DOS `.COM`
wrapper interchangeable.

## Qualification and limits

The source-policy tests exercise both transport boundaries, actual emitted
CrispBASIC C89/C99, correct locations and false-positive controls. The
document/editor tests exercise real production document and editor methods;
they do not stand in for a deployed website.

Repeat the focused checks:

```sh
node --test test/ack-source-profile.test.mjs \
  test/code-document-editor-integration.test.mjs \
  test/code-source-document.test.mjs \
  test/code-native-profile-handoff.test.mjs \
  test/code-device-languages.test.mjs \
  test/overlay-packages-pairs.test.mjs
node --test test/ack-source-profile-execution.test.mjs
```

The real execution check uses the packaged ACK compiler and CP/M runner, with
fixed expected output and exit status. At the initial checkpoint,
Brickwright's base was `b8d667138e3381ffa1c5b095a7c3bdbbd52d18e1`, its
CrispBASIC source pin was `73ba4b79b676aa1285d38446b62cadff8c2d8be7`, and the
packaged ACK supplier was `68e4084addf1bed99f559ac32c9795af71c4927a`:

| Anchor | Artifact SHA-256 | Observed stdout and exit |
| --- | --- | --- |
| ACK BASIC: `10 PRINT "ACK PROFILE"`, then `20 END` | `4e50145557de733ce511274d935751ca4fedae317f77e04a072f12cf265f6600` | `ACK PROFILE\r\n`, exit 0 |
| BBC BASIC: `10 PRINT 42`, then `20 END`; explicit compact C89/CP-M route | `9c58e3ea0d7f65c097f2f2456e48c669fa780a5c97257a3b3b868af9dd59f288` | Eight spaces, `42\r\n`, exit 0 |

A separate probe of that ACK supplier compiled
`10 DEF FNA(X)=X+1` / `20 PRINT FNA(41)` / `30 END`, but its CP/M runner
printed `TRAP!\r\n` with exit 0. This numeric function case is **unqualified**;
the new guard preserves legal syntax without claiming the runtime can execute
it. The positive test requires exact output and would reject that result.
No test freezes the trap as expected successful behavior.

Source admission, compiler artifact creation, guest execution, editor
integration, hosted-service availability and deployment remain separate
results. Neither positive CP/M anchor broadens the language matrix or claims
physical-board execution. No hosted service or deployed website was used for
these two execution anchors.

Supplier adoption and `static/crispbasic/` restaging are tracked separately
from this boundary fix. Existing [PR #1974](https://github.com/CrispStrobe/brickwright/pull/1974)
already stages the merged `f4307b7a44b7e0ec54f5dd2de6c245ded030c56c` supplier;
the independent [IDE PR #1984](https://github.com/CrispStrobe/brickwright/pull/1984)
owns the wider editor experience. This change leaves both supplier revisions
and compiler sources unchanged.

## Continuation review and executable admission controls

The continuation includes main `112388107b3cf63ed4c9938fd82b149ad2ba40a6` and
repairs two false positives in the initial guard. An ordinary ACK array lvalue
such as `PROCvalue$(1)="ARRAY"` is an assignment, including multidimensional
subscripts after `THEN`; a `PROC` prefix does not make it a BBC procedure call.
Similarly, `PROCvalue%` is a valid selector in ACK `ON ... GOTO/GOSUB`, including
compact `GOTO50` syntax. The guard now recognizes the balanced assignment list
and the top-level dispatch before `ELSE`. A BBC `ON 1 PROCfoo ELSE GOTO 40`
continues to diagnose `PROCfoo`; its fallback must not hide that requirement.

The new source controls and exact guest anchors first failed against the earlier
guard. At implementation
`33fe17ec34e6d17c62dd8ddb19925e0d2667f338`, the focused source, persistence,
editor and route suite passes **99/99**. The admission/execution suite passes
**10/10**, including two actual compiler/CP-M tests with six fixed output
anchors. Counts overlap; neither suite has failures or skips. The four added
guest outputs are exactly `ARRAY\r\n`, `MATRIX\r\n`,
`ON ARRAY NAME\r\n`, and `COMPACT ON\r\n`, each with exit 0 and empty stderr.
The runtime `VDU(1)=42` case remains an admission-only control; no numeric-array
execution claim is made.

These standalone results still use CrispBASIC
`73ba4b79b676aa1285d38446b62cadff8c2d8be7` and ACK
`68e4084addf1bed99f559ac32c9795af71c4927a`. A separate exact recheck of
`DEF FNA(X)=X+1` / `PRINT FNA(41)` prints `TRAP!\r\n` with exit 0 both for that
ACK supplier and the adoption candidate's newer
`919090f403c49f2df89ef40c3eafe16fbccf7ced`. Both remain **unqualified** for
that numeric-function execution. The trap is retained as a limitation in the
receipt, never as expected successful test output.

The [continuation receipt](qualification/crispbasic-ack-boundary-20261201/receipt.json)
records exact source identities, commands and complete test-log digests. It also
retains the failing controls, six successful execution anchors and both numeric
probe records. Combined adoption qualification belongs to the separate
[restaging PR #2042](https://github.com/CrispStrobe/brickwright/pull/2042); its newer suppliers do not
retroactively qualify this standalone branch or a deployed editor.
