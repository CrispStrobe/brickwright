# Independent staged-argument ownership review

## Evidence status

These are **retrospective review notes**, reconstructed from the executed inline
probe and its tool-returned results. The probe was supplied to Node through a
shell here-document. It did not create a retained script or raw execution log.
Its generated C files and executables were in a temporary directory, removed
by the probe's `finally` block. No source, executable, interpreter, or output
hashes were recorded during execution. This file must not be presented as a raw
log, a retained artifact receipt, or fresh qualification of a later revision.

Reviewed and executed local commit:
`6515685aa3bdad53e979741842653b99f3869cd4`.

The independent checkout was
`/workspace/scratch/b6a1cb36a977/staged-review`, detached at that commit.
The root agent subsequently reported publishing an equivalent tree at
`2cdea068`; that publication is separate from these local execution observations.

## Method actually executed

For each of the six source texts below, the inline Node probe:

1. Started `createNativeSession()` with executable
   `/workspace/scratch/b6a1cb36a977/structure-review/.build/crispbasic-native`,
   ran the source, required `status === 'completed'`, and disposed the session.
2. Independently called `compileSource(source, {numericProfile})` for
   `native-bbcsdl` and `binary64`.
3. Built each generated translation unit with:

   ```sh
   gcc -std=c99 -pedantic-errors -O1 -g \
     -fsanitize=address,undefined -fno-sanitize-recover=all \
     PROGRAM.c -lm -o PROGRAM
   ```

4. Executed each program with a 5,000 ms subprocess timeout and
   `ASAN_OPTIONS=detect_leaks=0`. It required exit status 0, empty stderr, and
   an exact Latin-1 stdout string match to that source's native reference run.

Thus these probes contain **six native interpreter executions and twelve
sanitized generated-C executions**, all successful. The binary64 programs in
this independent review were compared to the native interpreter; these notes
do **not** claim six additional WASM interpreter executions. LeakSanitizer was
disabled, and the independent review did not itself measure allocation
plateaus. The implementation agent's allocation tests are separate evidence.

## Actual observed results

The inline probe printed one JSON result after both compiled profiles passed
for each source. All six had `passed: true` and `profiles: 2`. The exact output
strings below use JSON-style escapes for CR and LF; those escapes represent
the observed output bytes.

| Probe | Exact reference and compiled output | Both profiles |
| --- | --- | --- |
| recursive-local | `104\r\nlive\r\n` | Passed |
| restored-local | `7\r\n88\r\n` | Passed |
| returned-handler | `88\r\n` | Passed |
| partial-binding | `20:7:new:live\r\n` | Passed |
| return-partial-binding | `20:7:actual:actual:live\r\n` | Passed |
| mixed-partial | `20:7:new:new-v:new-p\r\n` | Passed |

No generated-C execution produced a sanitizer diagnostic or other stderr.

## Source 1: recursive-local

```basic
DIM a{(0) text$}
a{(0)}.text$="live"
ON ERROR PRINT ERR:END
PRINT ;FNrec(a{()},4)
PRINT a{(0)}.text$
END
DEF FNrec(b{()},n%)
ON ERROR LOCAL =100+n%
IF n%=0 THEN ERROR 99,"bottom"
=FNrec(b{()},n%-1)+1
```

This checks recursive pending-call ownership while the innermost local handler
returns normally through its callers.

## Source 2: restored-local

```basic
DIM a{(0) text$}
a{(0)}.text$="live"
ON ERROR PRINT ;ERR:END
PRINT ;FNouter(a{()})
ERROR 88,"later"
END
DEF FNouter(b{()})
ON ERROR LOCAL =7
=FNinner(b{()})
DEF FNinner(c{()})
ON ERROR LOCAL =9
RESTORE ERROR
ERROR 99,"inner"
=0
```

This checks restoration of the caller's error handler, unwinding to that
caller, and a later error after both calls have returned.

## Source 3: returned-handler

```basic
DIM a{(0) text$}
ON ERROR PRINT ;ERR:END
PROCinner(a{()})
ERROR 88,"later"
END
DEF PROCinner(b{()})
ON ERROR LOCAL PRINT "bad":ENDPROC
ENDPROC
```

This checks that an error handler established by a successfully returned call
cannot retain a stale pending-call target for a later error.

## Source 4: partial-binding

```basic
DIM a{(0) text$}
a{(0)}.text$="live"
n%=7:text$="old"
ON ERROR PRINT ;ERR;":";n%;":";text$;":";a{(0)}.text$:END
PROCtarget(a{()},4294967296,"new")
END
DEF PROCtarget(b{()},n%,text$)
ENDPROC
```

Reverse binding assigns `text$` before the conversion into `n%` fails. The
native reference leaves `text$` equal to `"new"`; the repaired compiler does
the same.

## Source 5: return-partial-binding

```basic
DIM a{(0) text$},v$(1)
a{(0)}.text$="live":v$(0)="actual"
n%=7:text$="old"
ON ERROR PRINT ;ERR;":";n%;":";text$;":";v$(0);":";a{(0)}.text$:END
PROCtarget(a{()},4294967296,v$(0))
END
DEF PROCtarget(b{()},n%,RETURN text$)
ENDPROC
```

This checks partial binding of a `RETURN` string formal with a retained
array-element destination before an earlier numeric formal fails conversion.

## Source 6: mixed-partial

```basic
DIM a{(0) text$},b{(0) text$},v$(0),w$(0),p{text$},s{text$}
a{(0)}.text$="new":b{(0)}.text$="old":n%=7
v$(0)="old-v":w$(0)="new-v":p.text$="old-p":s.text$="new-p"
ON ERROR PRINT ;ERR;":";n%;":";b{(0)}.text$;":";v$(0);":";p.text$:END
PROCtarget(4294967296,a{()},w$(),s{})
END
DEF PROCtarget(n%,b{()},v$(),p{})
ENDPROC
```

This checks preservation of completed structure-array, ordinary-array, and
scalar-structure bindings when the remaining numeric formal fails conversion.

## Earlier finding and resulting review conclusion

The earlier implementation at
`fbcbc7de78b4ae1cc4cf5e99a94fa89ccbae4174` reproduced a mismatch in Sources 4 and
5. In both compiled profiles, Source 4 printed
`20:7:old:live\r\n` and Source 5 printed
`20:7:old:actual:live\r\n`, whereas the native reference printed the repaired
outputs in the table. These were observed semantic mismatches, without
sanitizer errors. The review reported them before the repair was accepted.

The revised generator retains snapshot ownership in the pending call while
reverse binding is incomplete. On failure it discards saved snapshots without
restoring already completed bindings. It transfers scope ownership to the
callee's active call frame only after every binding succeeds. The reviewed
handler lifetimes keep `saved_pending` inside the active pending-call chain;
the six probes above found no stale pending pointer or double release.

This is a scoped review result for the described argument and binding paths,
not a blanket claim that every possible intermediate expression allocation or
all compiler error paths have been qualified.
