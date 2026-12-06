# Continued block-IF compiler slice — 2026-12-03

This continuation preserves PR #80 at
`55b6397a76f99a0d06bb41e69746262f73d4a99c`. Intake read PLAN.md, the shared
ACK/EM roadmap, the independent IDE compiler roadmap, recent PRs and all 165
remote branch heads. Main remains `7d4e5a5e2db456eb9a9e294c439541b0afc4c173`;
#80 is the only open PR at intake. No competing continuation implementation
was found among newer heads. Existing historical continuation work is already
preserved through #80's ancestry.

## Scope and current state

The next bounded language slice is a paired continuation inside a block-IF
condition, with THEN at the exact end of the final physical record. Preserve
argument order, array references, RETURN copyback, nested skip behavior, and
physical/BASIC error identities. Inline continued IF, event registration and
delivery, raw memory/layout, SYS/ABI and whole-IDE execution remain separate
contracts. This initial checkpoint records intake and recovered oracles; it
does not claim the new slice qualified.

The original IDE blobs remain unchanged. The attempted fresh before audit could not complete: a missing upstream blob
required a fetch on the full workspace, then a second attempt was killed during
the executor outage. The historical #80 locked audit remains the baseline until
a new complete audit is saved.
Subsequent evidence will keep source emission, host execution, interpreter
parity and actual generated-WASM execution distinct.

## Reference recovery

The persistent workspace disk was full during the initial clone. A shallow
checkout and isolated baseline worktree use the available temporary volume;
existing task directories were not removed. Incremental commits on the remote
continuation branch preserve the work.

`reference-provenance.json` records reused native and WASM interpreter
artifacts. Both binary hashes and the WASM JavaScript module hash match their
receipts. All ten recorded WASM local inputs match current source; six native
build input files are byte-identical to the earlier source checkout. This is
oracle artifact reuse, not a new interpreter/toolchain build or release.

## Integration boundary

At intake #80 still has incomplete hosted qualification: four successful
selected jobs, one running, thirteen queued and nine dependent jobs not yet
created. The four successful initial checkout logs identify test merge
`69d5b3a9471808577058e74c96067bbbabe5ec50`; they do not qualify the remaining
jobs. The unchanged trusted-main policy and its complete 27-job selection
remain required. Neither older-head checks nor local results authorize merging
this continuation. Any main advance requires fresh current-base qualification.

## API recovery and composed implementation

The executor disconnected during validation. Source and regression authors
preserved their work through the GitHub connector, with unique replacements
against original source blobs and exact read-back checks. The composition keeps
both independent histories:

- Source `497170e` restores the initial block-condition admission; `786ecdd`
  adds the later, not yet executed jump boundary correction.
- Tests `b68396a` preserve 38 fixed successful cases and four observed refusal
  boundaries; `e36a873` adds the unexecuted core/catalog/jump suite.
- This composition registers all new suites and selects three fixed fixtures
  in actual WASM direct/worker/browser qualification. The full requested matrix
  is now 50 applications with error trapping (36 without), retaining every
  earlier fixture. Selection is not execution evidence.

The initial implementation passed 21 earlier continuation/bare-IF core tests,
42 new native-reference checks, and 60 separate native/WASM-reference comparisons
from 30 additional probes. Both interpreter references also agreed on all 42
new fixture programs. Counts overlap. The interrupted combined new suite
reported 48 passes and a WASM process failure; no complete WASM-suite pass is
claimed. Raw interrupted logs were local when the executor went offline; see
`test-recovery.md` for their names and exact preservation limits.

An adversarial jump probe found that the final continued header record had
become a body entry label. The source correction rejects static middle-record
jumps with `unsupported-jump`; computed targets reaching any continued header
record, including marker-only records, terminate with a source-line unsupported
operation diagnostic. Original references report Missing \\ (55) on partial
record entry. This checkpoint deliberately refuses that operation instead of
claiming its partial-record semantics. Fresh C execution of the correction,
complete local regression suites and hosted qualification remain required.

## Independent review of the final source

The evidence history `ff7603c` is preserved as a parent of the final
composition. All reviewed source and fixture Git blobs match the composed
candidate; later documentation/evidence changes add no executable changes.

[The independent review](offline-review/README.md) loads exact GitHub modules
in an isolated V8 engine, with only module import/export transport adapted.
It records 1,406 fixture/route attempts: 1,091 C emissions, 315 expected compact
refusals and no unexpected exceptions. All 38 corresponding baseline native
compilations still refuse. Static and computed jump checks include GOTO,
GOSUB, ON tables and targeted RETURN. Ten ordinary control programs retain
370 byte-identical baseline/candidate emission or refusal outcomes.

The exact synchronous core callbacks pass 27 checks. The 105 asynchronous
callbacks requiring native compilation/execution are explicitly not executed.
These are JavaScript compiler, source-map, refusal and generated-text checks;
they do not establish C, generated-WASM, browser or sanitizer execution.

The [fresh unchanged-IDE audit](offline-review/ide-audit-offline.json) verifies
both locked original byte hashes, retains unchanged prepared-source hashes,
and attempts all 74 routes. Every attempt refuses and zero C is emitted.
SDLIDE now first reaches the inline continued IF at 1880:67 instead of the
block condition at 1866:67. TouchIDE remains at continued ON, 397:64. This is
an equivalent in-memory audit with explicit transport provenance, not a claim
that the interrupted filesystem audit command completed.

The [original jump counterexample](original-jump-counterexample.json) is also
preserved from the observation transcript. Its unavailable raw local log is
not represented as a newly recovered or successful execution receipt.

## Remaining execution gate

The source and tests are ready for the existing hosted qualification, selected
with `ci:compiler` and `ci:compact`. There is no local full-suite pass for the
final composition. When execution is available, first run the focused core,
native-reference and WASM-reference files, then the existing source, workflow,
compiler, parity and corpus gates. The actual generated-WASM verifier and real
browser jobs must execute the new fixed anchors. Missing or interrupted runs
remain unqualified; the trusted merge policy and every prior test stay intact.

The next language slice is SDLIDE's continued inline condition at 1880:67.
Its true/false physical-record skipping and inline statement/ELSE behavior
need independent anchors before admission. Event registration/delivery,
raw memory/layout, SYS/ABI and complete unchanged-IDE execution remain open.
