# Preserve independent draft targets and completed compiler feedback

- Owner: ChatGPT, CrispBASIC downstream qualification continuation.
- Status: DONE (implementation complete; final hosted qualification and landing pending).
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

## Implemented behavior and evidence

Explicit normalized targets now reach independent drafts, including explicit
`null` on return to in-app execution. A target change expires generated views
while preserving the primary listing and every authored BBC BASIC, ACK BASIC
and Python draft. Ordinary edits retain the selected draft runtime; explicit
runtime values, including `null`, remain authoritative. Switching drafts resolves
their runtime from the actual document target. Completed BASIC-to-C feedback
survives the transition; an actual C-to-C profile change still clears it.

The focused document, editor, persistence, route, compiler and cancellation
checks pass **219/219**, with no skips. Negative controls reproduce five target
failures in the original implementation, the original successful-compiler-status
failure, and two runtime-preservation failures in the partial repair. Independent
reviews found no blocker in implementation trees `ab1af8b1` and `d6e357c3`.

The complete production build at
`4d2434e756a91821842e1dbf70a4f850575275ab` passed the unchanged real Chromium
suite **15/15**, plus all three unmodified Code route probes: editor target,
profile, undo/redo and reload flows; micro:bit BASIC browser/SDK distinction; and
the board example menus and selected simulators. Emitted checks verified 40 exact
interpreter assets, 11 compiler assets, 846 CAD SDK files and 22 robot projects.
The ordinary eight-worker minifier exceeded local resources (exit 137); the same
installed production webpack/minifier configuration passed with only its
parallelism bounded to one worker. Browser version and build provenance are in
the receipt below. This is local proof, not a hosted-gate claim.

Preserved the existing #2058 implementation at
`44c4200a238668eef41a46b2a7324b620f7d7698` as merge history; its claim #2060
was already accepted and ancestral. All five dependency paths remain byte-for-byte
unchanged. The composed implementation tree `1031754470411416cae31cc5441b70b923d36261`
passes **25/25** HTTP checks and **16/16** actual Chromium checks with no skips.
Its production inputs are byte-identical to the passing `4d2434e` build; only the
HTTP test server, its tests and dependency documentation differ. Newer main ACK
and Cowgol executable/package changes are outside that source-equivalence claim
and require qualification when combined. No supplier pin moves in this lane.

Complete production scenario and asset reports, three route receipts, HTTP and
focused browser results, and the explicit build/source identity record are
retained at
[`docs/qualification/code-draft-retarget-20261202/qualification.json`](../docs/qualification/code-draft-retarget-20261202/qualification.json).
Implementation and final hosted status are tracked in
[#2078](https://github.com/CrispStrobe/brickwright/pull/2078); supplier adoption
[#2073](https://github.com/CrispStrobe/brickwright/pull/2073) remains a separate
candidate and awaits the independently qualified upstream matrix-destination fix.
