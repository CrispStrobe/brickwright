# Preserve independent draft targets and completed compiler feedback

- Owner: ChatGPT, CrispBASIC downstream qualification continuation.
- Status: CLAIM.
- Branch: `fix/code-draft-retarget-compiler-result-20261202`.
- Isolated worktree: `brickwright-editor-repairs`.
- Base: `717d15c8155928c435aa6b9141c7e0caab346f94`.

## Concrete failures and scope

The real production Code editor route gate loses an explicit Pico selection
while Python is an independent authored draft. The actual
`editCodeDocument` draft branch ignores its explicit target argument. Preserve
that target transition without promoting the draft or replacing the primary
source, and preserve explicit return to the in-app target.

The separate production Compile BASIC scenario generates the complete C99
projection and loads every locked compiler module, but route cleanup classifies
BASIC-to-C as a C-profile change and immediately erases the successful status.
Preserve completed compiler feedback while retaining cleanup for an actual
change between C profiles and all pending-build cancellation.

The path envelope is `code-source-document.js`, draft target/runtime selection
and bounded `syncCodeRunRoute` behavior in `pseudocode-importer.jsx`, both tracked GUI
copies, focused document/editor/route/compiler tests, and this lane record.
Existing real editor and compiler browser gates remain unchanged unless a
further assertion is needed to verify the concrete transition.

## Ownership and qualification

Reviewed #1984 at `d30590c3ffe8d38cf4c10fe6c8f3520f528338f4`: it adds the
separate Code IDE/session controls and does not change the document module or
this cleanup method. Reviewed #2068 at
`4d8229152b2135495c36c937ee646bbe48a90c6f`: its nine paths are CI, independent
probes and ACK qualification documentation, outside this scope. Preserve both
lanes and the newer ACK package adoption #2074.

Keep BBC BASIC, ACK BASIC and Python drafts distinct, with unchanged source
bytes and durable target/runtime semantics across edits and tab switches.
Verify actual undo/redo and persistence,
negative controls against the original failures, mirrors, existing cancellation
checks and the complete production browser qualification. No supplier, runtime,
IDE feature, timeout, gate or assertion relaxation belongs here.

This is a dependency of supplier adoption #2073. Save it as separate fix history
and compose only after its focused qualification; supplier adoption remains
draft until all selected gates pass.
