# Pascal variants in the Code tab — notes

Detail for the `pascal` lane. Open tasks with their definition of done are in
[PLAN.md](../PLAN.md); finished work is in [HISTORY.md](../HISTORY.md). The sections below
were moved here verbatim from the old PLAN.md and ROADMAP.md (ROADMAP.md was removed on
2026-12-15); they are context and evidence, and any status they state is as of their own date.

## Task detail (triage of 2026-12-15)

The fuller wording of the tasks that PLAN.md condenses, as extracted from the
sections below when PLAN.md and ROADMAP.md were restructured.

- Profile the Firefox P5 interpreter (#2363) on the combined seven-vector CRC workload, which exceeded 180 s, before promoting the interpreter.
  *Done when:* Firefox completes the seven-vector program within the phase budget (or a recorded profile explains the blocker) and the promotion decision is recorded in services/pascal-variants/p5/README.md.
- After ACK #177 publishes, adopt its public live-output SDK ZIP: update only the host lock, set `liveStdout` true, rerun worker and 30-line burst gates on Chromium, WebKit and Firefox.
  *Done when:* production branch pins the published #177 host (not `734ac299`), and disconnected worker plus assembled 30-line burst pass on all three browsers with those release bytes.
- Complete BW-PAS-03 for end users: adopt a published provider-capable ACK package (ACK #171/#172) exposing `pascalCProviderVersion === 1`, then repeat rendered Controller, green flag, Stop and SB3 tests.
  *Done when:* hosted CI green on the new pin, C89 provider compiles edited caller to 10673/14736 after SB3 reopen, and the released pin no longer refuses C89.
- Wire the qualified Pascual browser translator (#2361) and browser-wasm export (#2351) into the Code-tab export action, preserving source, diagnostics and project identity.
  *Done when:* the Code tab offers a Pascual export that downloads a project matching the CLI/translator reference output for the six programs, with source and project identity preserved.
- Qualify a distributable Pascal-P6/Pascaline browser compiler and matching VM on edited source (#2360), inventorying runtime dependencies separately from the native bootstrap.
  *Done when:* an offline worker compiles two edits with differing results and rejects malformed source using admitted bytes, with P6 image identity distinct from P5.
- Finish Pascal-M and G-Pascal assembled journeys: replay the #2355 KIM-1 worksheet and BW-ENG-05 edited-source Code task; confirm browser-shard completion for #2323 and the combined ACK provider PR.
  *Done when:* assembled editor runs two edited Pascal-M programs after cold boot with media prerequisites checked, and `ci:browser` jobs for #2323 and the ACK provider PR are green.
- Complete remaining Pascal workbench tasks BW-PAS-04 (source stepping; STC12 UART lesson), BW-PAS-05 (per-artifact export) and BW-PAS-06 (examples and capability matrix).
  *Done when:* each task's stated "Done when" in the Pascal workbench notes is met and recorded with receipts; `npm run gen:matrix:check` passes. BW-PAS-01 was verified done on 2026-12-19 (see HISTORY.md).
- Verify merge state and deployed pin of the 5 December Pascal PRs (#2318, #2322, #2323, #2325, #2330, #2332, #2341, #2342, #2344, #2349–#2352, #2359–#2361, #2363, #2366).
  *Done when:* each PR is recorded as merged or closed with its landing commit, and the deployed app pin is noted.

<!-- moved verbatim from PLAN.md on 2026-12-15 -->
## Pascal variants in the Code tab

**Implementation handoff, 5 December 2026.** [Brickwright #2318](https://github.com/CrispStrobe/brickwright/pull/2318) preserves saved Pascal identities and runs the standalone CrispLib checksum on Stage EM44. Its refreshed lesson uses the exact 2,912-byte supplier source. A fresh Chromium storage context reopened the actual SB3 and compiled the edited input to the same 3,601-byte image. Controller output was 10673 before the edit and 14736 after it. [The replay commands](https://github.com/CrispStrobe/brickwright/blob/4855ecc1d54b6d07bb31a5926535d4b32ce65d67/docs/ACK-EXECUTION-QUALIFICATION.md#editable-crisplib-crc-on-the-full-em44-interpreter) distinguish component, browser module and assembled-app coverage. The full GUI gallery, green flag and File-menu checks run in hosted CI.

### Current qualification handoff

| Route | Observed on 5 December 2026 | Next acceptance check |
| --- | --- | --- |
| P5 on Firefox | The opt-in interpreter in [#2363](https://github.com/CrispStrobe/brickwright/pull/2363) printed 42 and 48 on Firefox 153 in 1.52 and 1.88 execution seconds. The origin-closed replay passed 23 core workers and both checksum edits (10673 and 14736). The native regression poisoned and verified all 2,097,153 definedness bytes. Native and Wasm bootstraps produced the same 57,765-byte package. A freshly assembled editor with the full ACK #177 candidate passed the closed-origin Code-tab test, the live 30-line burst, Stop and dialect-switch cleanup, output-limit recovery and a fresh-storage SB3 reopen at 14736, with zero compiler-service POSTs. | Native EM44 and disconnected Chromium passed the combined seven-vector program with the same 28,392-byte P-code. Firefox compiled it and exceeded 180 seconds in execution, with no partial rows from the buffered host. Profile that workload before promoting the interpreter. [Rendered Firefox and corpus results](https://github.com/CrispStrobe/brickwright/blob/5b53262479b82a57e29b73f09d58f3e5059a3f6b/services/pascal-variants/p5/README.md#rendered-firefox-code-tab-with-the-candidate-ack-host) |
| P5 on WebKit | [#2359](https://github.com/CrispStrobe/brickwright/pull/2359) ran the assembled Code tab in Linux WebKit 26.5 with the HTTP origin closed. The released ACK host and the complete local #177 candidate both passed 42 → 48, line 3 diagnostics, output-limit recovery, worker termination on Stop and dialect switch, the two checksum edits and a fresh-storage SB3 reopen at 14736. The candidate also delivered all 30 numbered lines and `ready` before Stop. [WebKit packages and results](https://github.com/CrispStrobe/brickwright/blob/47496666e798ad811f1f95dde543f23484437a8e/services/pascal-variants/p5/README.md#rendered-webkit-replay) | After ACK publishes its live-output SDK, rerun on those release bytes and the installed host pin. |
| P5 live Controller | The complete locally built ACK SDK passed the live burst test on Chromium, WebKit and Firefox. The Firefox run also used the separately identified P5 interpreter candidate. ACK #177 now carries the changes from #175 and #176 together and targets main. | After [ACK #177](https://github.com/CrispStrobe/ack/pull/177) publishes, verify and adopt the complete public ZIP, then repeat the worker and rendered checks. The production branch currently uses `734ac299`. |
| Pascal-P6 / Pascaline | [#2360](https://github.com/CrispStrobe/brickwright/pull/2360) rebuilt pcom and pint from the pinned Pascal sources with the upstream AMD64 bootstrap. The rebuilt tools and older upstream tools produced five byte-identical application decks. Pascal and C interpreters agreed on 42 → 48 (caller edit), 42 → 43 (module edit) and 42 56 → 63 56 (array edit). The two-file diagnostic checks identified the caller's missing module and the module's undeclared name. [Recipes and native receipts](https://github.com/CrispStrobe/brickwright/tree/7ce18f73f50ac49d2fd91ccba58772b17aa04aa7/services/pascal-variants/p6) | Qualify a distributable browser compiler and matching VM on edited source; inventory any runtime dependencies separately from the native bootstrap. |
| Pascual browser-hosted translator | [#2361](https://github.com/CrispStrobe/brickwright/pull/2361) provides an offline, single-file Pascal-to-C editor and downloads a desktop project. Chromium 151 compiled six authored programs from the extracted editor with zero HTTP requests. Every generated C file matched native Pascual byte for byte; Clang 19 built and ran all six downloaded projects. Two builds reproduced the 252,296-byte editor ZIP. [Translation and replay receipt](https://github.com/CrispStrobe/brickwright/blob/3a126866351d0035ee51f6cbe455eb422f1dcfa9/services/pascal-variants/pascual/translator-reference.json) | Wire the qualified translator into the Brickwright Code-tab export action, preserving the current source, diagnostics and project identity. |
| Pascal-M on KIM-1 | [#2350](https://github.com/CrispStrobe/brickwright/pull/2350) stages authored guest sources. The [draft Code worksheet in #2355](https://github.com/CrispStrobe/brickwright/pull/2355) adds the direct-SPI Machines-to-Code handoff. [#2366](https://github.com/CrispStrobe/brickwright/pull/2366) extends the headless guest proof to Corsham and K-1013, including an edited 48 after cold reopen. | Replay that worksheet in the assembled editor and check its media prerequisites before enabling it. |

### Start here

The review set is [Brickwright #2309](https://github.com/CrispStrobe/brickwright/pull/2309), [CrispLib #8](https://github.com/CrispStrobe/CrispLib/pull/8), [ACK #170](https://github.com/CrispStrobe/ack/pull/170), [bw-board #837](https://github.com/CrispStrobe/bw-board/pull/837) and [Media Lab #138](https://github.com/CrispStrobe/brickwright-media-lab/pull/138). Use those branches to follow the handoffs before all five plans land.

1. From a fresh checkout read `docs/LANGUAGE-DEVICE-MATRIX-PLAN.md`, `docs/ACK-EXECUTION-QUALIFICATION.md`, `docs/ACK-LANGUAGE-PLAN.md` and the installed toolchain locks. Run `git fetch --all --prune`, `git rev-parse HEAD` and `gh pr list --state open --limit 150` in each affected checkout. Inspect the linked supplier and consumer heads before claiming a lane. Record the app, compiler and library revisions separately. The app plan was prepared against `7d412bfe35dc`.
2. [CrispLib #13](https://github.com/CrispStrobe/CrispLib/pull/13) packages the standalone source on the five-module base. The independently relocatable [C89 provider SDK in #14](https://github.com/CrispStrobe/CrispLib/pull/14) includes the editable caller, generated declarations, C sources, headers and complete compiler request. Native ACK, the candidate Node compiler and disconnected Chromium produced the same 3,509-byte linked image for each corresponding edit. [ACK #171](https://github.com/CrispStrobe/ack/pull/171) qualifies EM44 Pascal; [#172](https://github.com/CrispStrobe/ack/pull/172) supplies the mixed request; [#173](https://github.com/CrispStrobe/ack/pull/173) measures and cold-replays the released standalone compiler. [Brickwright #2322](https://github.com/CrispStrobe/brickwright/pull/2322) imports those exact SDK inputs, preserves separate provider drafts and checks the installed compiler's capabilities. A package offering `targetDetails.em44.pascalCProviderVersion === 1` compiled the edited C89 caller after an SB3 reopen in a fresh Chromium context. The released pin refuses C89. Complete **BW-PAS-03** for end users by adopting a published provider-capable ACK package and repeating the rendered Controller, green flag, Stop and SB3 tests on that pin.
3. Continue **BW-PAS-02** from [Brickwright #2325](https://github.com/CrispStrobe/brickwright/pull/2325). The pinned Pascal-P5 1.4 compiler and matching P-machine rebuild from source on ACK EM44. Native and disconnected Chromium runs produced 42 and 48 from the two product edits. [CrispLib #16](https://github.com/CrispStrobe/CrispLib/pull/16) supplies a fixed-bound caller for the canonical standalone CRC routines. The two checksum edits produced 10673 and 14736 and matching 5,290-byte P-code files on both hosts. [CrispLib #15](https://github.com/CrispStrobe/CrispLib/pull/15) validates the two existing ACK EM44 provider records independently. The [25-worker Chromium transcript](https://github.com/CrispStrobe/brickwright/blob/64161d623c7f7e956f52aff91b6296c4f432d791/services/pascal-variants/p5/chromium-reference.txt) and [build and replay guide](https://github.com/CrispStrobe/brickwright/blob/64161d623c7f7e956f52aff91b6296c4f432d791/services/pascal-variants/p5/README.md) record all seven CRC vectors through both byte and block calls in native and offline browser execution. For production C89, [ACK #171 at c151aaeb](https://github.com/CrispStrobe/ack/pull/171) now includes main's reduced external-EM release changes, and [#172 at 64bfe775](https://github.com/CrispStrobe/ack/pull/172) carries the Pascal provider on that base. Verify hosted CI and the published provider capability before changing the Brickwright pin.
4. **Pascal-P5 Stage.** Select **Code → Pascal → None / In-app → Pascal-P5 1.4** on #2332. The native and released Wasm ACK compilers independently produced the same 57,693-byte ZIP. Disconnected Chromium matched native P-code for all seven CrispLib vectors. With the verified emitted assets, the assembled Code tab and green flag ran 42 → 48. Stop and a dialect switch closed the interpreter. A fresh File-menu reopen restored the edited source, provider, profile and separate ACK draft. The disconnected reopened editor reproduced both CRC values, 10673 and 14736. The Stage profile supplies EOF on stdin. [Archive and worker replay](https://github.com/CrispStrobe/brickwright/blob/1bebfd37f5642aab47276eaf3c634b9ad7c17b5a/services/pascal-variants/p5/README.md#local-replay-of-the-staged-package-5-december-2026) · [Assembled editor evidence](https://github.com/CrispStrobe/brickwright/blob/9c8cfd8b03c4ee8cf940407d60189f3bc51ed400/services/pascal-variants/p5/README.md#assembled-editor-results-5-december-2026)
5. **P5 Controller output.** The released host displays the completed transcript. With three pinned JS modules from ACK #175, the assembled Code tab on #2342 displayed `ready` while the program was running, closed the worker on Stop or dialect switch, and reproduced the edited checksum after a fresh SB3 reopen. A burst of short lines followed by a CPU-bound loop exposed a supplier batching defect. ACK #176 gives the worker a flush opportunity every 4,096 EM instructions when observing stdout. Its rebuilt interpreter delivered the full 271-byte guest burst, including the unterminated tail, before Stop on Node, Chromium, Firefox and WebKit. The 9,009-byte flood took 19 notifications on each host. In a separate assembled Chromium test with those candidate assets, the P5 Code tab displayed all 30 prelude lines and `ready` before Stop, closed the interpreter worker, and reran the edited program to 48 while offline. [ACK #177](https://github.com/CrispStrobe/ack/pull/177) adds a pending-output probe against the extracted archive before publication. Both published ACK hosts, `734ac299` and `d4a11b48`, timed out on that probe. [Brickwright #2349](https://github.com/CrispStrobe/brickwright/pull/2349) separates the host release lock from the compiler that rebuilds the P5 images. The two public hosts passed the disconnected Chromium worker and assembled-editor checks for buffered output. A cold build with the `d4a11b48` interpreter and the original `734ac299` compiler reproduced the native 57,693-byte P5 ZIP. A complete local ACK build from `eda50e2a` passed the two release-package profiles. Its 13,658,428-byte SDK (`eeefcf0b…29e3b`) passed the full P5 editor test on Chromium 158 and the seven-vector disconnected worker replay. The original compiler reproduced the native P5 ZIP. [Brickwright #2352](https://github.com/CrispStrobe/brickwright/pull/2352) binds the emitted GUI, adapter, EM workers and Wasm to one package-specific directory. In a real two-build deployment, a warmed tab ran 42, then 48 offline and 49 online using the older cached package even after its origin URL returned 404. Navigation in the existing storage ran 50 using the new package, and a fresh context ran 51 online and 52 offline with zero compiler-service POSTs. Read the [supplier measurements](https://github.com/CrispStrobe/ack/blob/2760d8e56e1378a6104fdb1913488750bcde5df4/doc/audit/2026-12-05/brickwright-release-stdout/README.md) and [consumer package identities and Firefox timing](https://github.com/CrispStrobe/brickwright/blob/0dd5b29d84e9194871949f132dde1ddbb49dd208/services/pascal-variants/p5/README.md#independent-ack-host-qualification-5-december-2026). With the original P5 image, Firefox 153 can spend the whole 30-second phase budget in initialization. See the current handoff above for the newly qualified candidate and the separate long-running CRC workload. For production live output, qualify the supplier on hosted CI and download its published ZIP. Update only the host lock on a review branch, set `liveStdout` to `true`, and run both the disconnected worker and assembled 30-line burst gate on those release bytes. [Controller implementation and rendered results](https://github.com/CrispStrobe/brickwright/blob/92ba47af09758426f6f06e9fe35f7e4c6a552dcc/services/pascal-variants/p5/README.md#controller-output-during-execution) · [Supplier fix and four-host receipt](https://github.com/CrispStrobe/ack/pull/176)
6. **Pascual desktop export.** BW-ENG-03 has a native CLI in #2341. A relocated ZIP rebuilds with Clang using the generated C, runtime sources and optional strict-C89 CrispLib provider inside it. Six application builds on Debian x86-64 cover the edited arithmetic and CRC programs, empty and binary input, and a bounds error. A repeated export matched byte for byte. A nested procedure reaches Clang as a nested C definition and is refused. [Brickwright #2351](https://github.com/CrispStrobe/brickwright/pull/2351) adds `--target browser-wasm`, using the build-host Pascual compiler and Emscripten 4.0.23. Eight generated apps ran in offline Chromium 158 directly from extracted `app.html` files. Re-exporting the CRC app reproduced the 117,726-byte ZIP, and rebuilding from its contents reproduced both the Wasm and HTML. A fixed-width decimal accumulator corrects a wasm32 divide-by-zero on real formatting. The [reference results](https://github.com/CrispStrobe/brickwright/blob/687ec83bd56c58af7e93298de47563ef2ef3383d/services/pascal-variants/pascual/browser-reference.json) include arithmetic, checksum edits, empty and binary inputs, a runtime diagnostic, and Stop/restart. The browser-hosted translator now has its own six-program replay in #2361 (see the current handoff). The Code-tab export action is open. [Export command and scope](https://github.com/CrispStrobe/brickwright/blob/cfc018e6af41d26edde6196cd085658c4c4bf877/services/pascal-variants/pascual/README.md) · [Native reference](https://github.com/CrispStrobe/brickwright/blob/cfc018e6af41d26edde6196cd085658c4c4bf877/services/pascal-variants/pascual/native-reference.json)

7. **Pascal-M media.** [Brickwright #2330](https://github.com/CrispStrobe/brickwright/pull/2330) adds the local KIM-1 CP/M-65 sample. [#2344](https://github.com/CrispStrobe/brickwright/pull/2344) adds a policy-controlled download of the 77,069-byte Media Lab bundle. Its headless guest compiled `HELLO.PAS` and ran the saved object after a cold boot. Keep the assembled Machines journey and the Code-tab task for edited source open until each has its own replay.

[Brickwright #2323](https://github.com/CrispStrobe/brickwright/pull/2323) implements **BW-ENG-04** for the 6502 Breadboard. Select G-Pascal in Code and import the original 32,768-byte v4.07 ROM, or reuse an existing local Machine Manager import. The guest compiles current editor text, refuses a failed compile, and receives the draft again on a new run after reset. The serial regression covers 42 → 54 → `Illegal factor` → 48. A fresh Chromium context reopened the SB3, reinstalled the local ROM and reproduced 54. The ROM is an external machine resource. [bw-board #838](https://github.com/CrispStrobe/bw-board/pull/838) records the resident compiler protocol; [#839](https://github.com/CrispStrobe/bw-board/pull/839) qualifies a separate optional serial image with the CP437 table removed. Use the original ROM digest for the Code integration. Both the [G-Pascal PR](https://github.com/CrispStrobe/brickwright/actions/runs/47512475879) and the [combined ACK provider PR](https://github.com/CrispStrobe/brickwright/actions/runs/47512474371) now request the rendered browser shard via `ci:browser`. Check the browser job's actual completion before marking the assembled journeys qualified.

| Owner and plan | Deliverable the next agent can consume |
| --- | --- |
| [CrispLib](https://github.com/CrispStrobe/CrispLib/blob/main/PLAN.md#pascal-variant-sdk-for-brickwright) | Versioned module/provider rows, original Pascal sources, C89 adapters, test vectors, source maps for composed library files, installable SDK and size receipts. Continue its existing multi-language coverage. |
| [ACK](https://github.com/CrispStrobe/ack/blob/main/PLAN.md#ack-pascal-deliverables-for-brickwright) | Classical Pascal frontend, Pascal startup and model-specific linking, public compiler/runner packages, diagnostics and EM source locations. |
| [bw-board](https://github.com/CrispStrobe/bw-board/blob/master/PLAN.md#g-pascal-guest-qualification-for-brickwright) and [KIM-1 media](https://github.com/CrispStrobe/brickwright-media-lab/blob/main/projects/kim1-cpm65/PLAN.md) | Reproducible real guest sessions, serial/disk behavior and hardware limits. The app consumes the proven machine or media identity. |
| Brickwright | Profile selection and migration, editable source, owned runs, Code tab stepping, simulation, example gallery and export. For new external engines, keep the pinned build recipe and integration adapter in this repo until an actual supplier owns a published package. |

Use `pascal` as the language family. Bind each route to a persisted **dialect/engine**, compiler host, output target/format, runtime and provider. Reuse existing ACK IDs. For new records coordinate distinct identifiers such as `pascal-p5`, `pascal-p6`, `pascual`, `gpascal` and `pascal-m` with the suppliers and machine registry. CrispLib's `p0` (classical), `p1` (modular), `p2` (extended procedural) and `p3` (object) describe requirements of library code. A Pascaline module or a Turbo-style string passes only the named feature probes. Preserve authored text, saved profile, selected provider and diagnostic positions across save/open. A profile switch must never silently recompile a document under a different dialect.

**Baseline to replay.** The [installed ACK execution table](../docs/ACK-EXECUTION-QUALIFICATION.md) covers specific Pascal fixtures on CP/M, DOS, Stage EM, other guests and some 8051 parts. Use its row-specific runner and limits. The [CrispLib CRC receipt](https://github.com/CrispStrobe/CrispLib/blob/c01a533da25b42ab70c35d2cbcabfff32e487dd2/docs/ack-crc16.md) includes native-compiled Pascal-only and C-backed images, some replayed under Wasm. That experiment starts from a different input than clicking Run on edited Pascal with a selected library. The installed G-Pascal guest also compiled edited Pascal over serial in a headless replay (42, then 54). Its browser import test checks the boot banner. BW-ENG-04 adds the Code-to-Controller journey. ALICE Personal Pascal is a separate optional DOS Machines activity with its own media qualification.

### Workbench implementation

Work from the current default branch. Paths below are relative to Brickwright. GUI library names below live in
`overlay/scratch-gui/src/lib/`. Follow existing source/mirror ownership for tracked counterparts under
`packages/scratch-gui/`. Run `npm run check:mirrors`. Consult [the Code qualification plan](../docs/LANGUAGE-DEVICE-MATRIX-PLAN.md)
and [ACK's execution records](../docs/ACK-EXECUTION-QUALIFICATION.md) before extending either registry.

**BW-PAS-01 — Preserve published routes and saved Pascal programs.** Can start immediately.

- Inspect `bw-matrix/code-languages.js`, `bw-matrix/compiler-routes.js`, `bw-lang/ack.js`,
  `code-source-document.js`, `bw-project-bundle.js` and the Code component in
  `overlay/scratch-gui/src/components/tw-pseudocode/pseudocode-importer.jsx`. Enumerate current routes by
  language, machine, compiler, execution model, artifact format, Run/export actions and evidence. Include
  the Machines/Controller ALICE DOS guest as a separately owned route with its existing media policy.
- Keep the existing `pascal` language ID, ACK profile IDs and service's legacy `{source}` default.
  Add an explicit variant/profile key using the existing profile mechanism. On loading old autosaves or
  project bundles, resolve historical ACK selections to their prior ACK route. Keep machine-media selections intact. Store the literal source and
  independent drafts for new variants. Retain an unknown variant's source and explain unavailable execution.
- **Done when** a round-trip test covers old project → edit → save → reopen on the same ACK route, two variant
  drafts surviving multiple profile/machine switches, and an unknown profile. Assert identical line endings
  and non-ASCII comments. Run `node --test --import ./scripts/lib/register-gui-scope.mjs test/code-source-document.test.mjs test/ack-external-em-code.test.mjs`.
  Record the source of each route and outstanding PR at intake. As of 5 December 2026, #2281 was a supplier
  package candidate based on #2250 and #2284 held compact STC Pascal. Verify their merge state and deployed pin.

**BW-PAS-02 — One offline Stage interpreter running edited source.** Requires BW-PAS-01 and a qualified
compiler + VM supplier package for one named dialect. Start with the selected Pascal-P5 pilot. A package
that can only execute precompiled bytecode leaves the edited-source task open.

- Follow `docs/LOGO-WASM.md` and `scripts/package-pico-logo.mjs` for archive identity, manifest, notices,
  per-file digest checks and webpack byte preservation. Add a Pascal-specific lock/import check and stage
  only the selected compiler, VM and support data. Confirm the compiler and P-machine agree on version,
  word size and image format. Keep this staging PR independent of making a Run profile visible.
- Attach the compiler and interpreter to `code-execution-session.js` using one disposable worker per run.
  Compile editor text, stream output to Controller, surface diagnostics with original filename/line, support
  EOF or documented input behavior, and cancel compilation, execution and pending input on Stop or switch.
  Preserve the rest of the Code tab when a package fails to load.
- **Done when** an offline production browser edits `6 * 7` to `6 * 8` and obtains 42 then 48 from the real
  worker. Malformed source identifies the authored line. Infinite execution, excessive output and stale replies
  terminate or are discarded. A clean rerun succeeds after each failure. Extend
  `test/code-execution-session.test.mjs` and add a Pascal-specific real-worker and built-app gate.

**BW-PAS-03 — Consume the two CrispLib Pascal paths.** Can start the ACK slice after BW-PAS-01 and the
supplier's pinned profile, source maps, fixtures and link recipe in [CrispLib's PLAN](https://github.com/CrispStrobe/CrispLib/blob/main/PLAN.md).
The Pascal-P5 follow-up needs BW-PAS-02. Deliver the two EM44 providers independently as their supplier interfaces qualify.

- Start in the full ACK EM44 Stage console. In two bounded changes, run an original CRC-16/CCITT-FALSE program twice on the same
  bytes, first with the supplier's native Pascal routines and then with the C89 provider and Pascal calling
  adapter. Use the supplier's Pascal main, startup, symbol and model contract. Expose the provider choice
  and preserve that selection on reopening. If the packaged compiler lacks the required *Pascal-main* input
  or link mode, send the reproducer to the ACK supplier, or ship the qualified Pascal-only slice first.
- Use `bw-lang/ack.js`, `bw-lang/ack-em-console.js` and `test/ack-wasm-compile-request.test.mjs`.
  Carry a mapping for composed routines, wire each published module against its exact pinned upstream
  vectors, and keep availability per engine/model/provider. Browser JS/Python worker imports in Brickwright #2301/#2304
  exercise other bindings. Do not substitute them for the Pascal routine or enter through a JS mock.
- **Done per provider** when the full-EM44 execution yields decimal 10673 for ASCII `123456789`, passes empty and
  incremental vectors, exits successfully and rejects a mismatched EM22 object before replacing the last
  good artifact (object-model control applies to the linked provider). Close the independent P5 follow-up after its standalone Pascal run passes the same vectors. Qualify EM22,
  other modules and machine ABIs in separate cells, including signed-width, bounds and buffer-mutation cases.

**BW-PAS-04 — Source stepping and one observable simulation.** Two independent slices after BW-PAS-01. Source stepping needs BW-PAS-02 or a supplier source map. Device execution needs one qualified machine ABI.

- Check #2250 and its shared `code-ide-session.js`, `code-ide-debug-adapter.js` and `code-source-stepper.js`.
  Reuse the landed IDE session. For a VM, use instruction retirement or statement events tied to the
  authored-source digest and source spans. For compiled routes, bind the supplier's map to the actual
  artifact. Enable each supported step capability separately in the Code tab.
- **Stepper done when** breakpoints, pause, step into/over a procedure and continue produce the expected
  source positions on a loop/procedure fixture for each advertised command. Edit the source and switch
  profiles while paused. Stale highlighting and breakpoints clear and the previous runner cannot resume.
  Show the explored route's actual instruction-level capability if source stepping is unavailable.
- **Simulator done when** one ACK Pascal STC12C5A60S2 UART lesson runs through the existing firmware loader
  and outputs edited values in Controller using both launch controls. Use `bw-lang/ack-i51-route.js` and
  `test/ack-8051-gallery.test.mjs`. Stop must release the same board the Debugger shows. A follow-on pin
  lesson must produce two measured public circuit transitions and a changed-input result on a wired board.
  For the pin lesson, use the CrispLib CLIB07 GPIO contract when qualified, name the pin/direction and simulated time, and reject a board without that service. Record part number, RAM/code size and cycle/time budget. Physical silicon needs its own execution receipt.

**BW-PAS-05 — Offline and export qualification per artifact.** After the applicable runtime in BW-PAS-02
or compiler route in BW-PAS-03. Retain the existing ACK artifact export actions.

- Provide editable Pascal source/project export first. Where a route supports it, add separately named actions
  for P-code with its matching VM, linked EM with model, generated C with runtime/build command, or target
  executable. Include source hash, provider/engine pin, profile, runtime dependencies, manifest and notices.
  Exercise missing runtime, wrong ABI and corrupted/mismatched package paths. Distinguish browser compiler
  Wasm from a generated application Wasm module. PWA and Tauri artifacts require their own launch tests.
- **Done when** an exported application reopens or runs outside the authoring session on its declared target
  and produces the same output, and a fresh offline session runs the staged package after installation.
  Record raw/compressed compiler/VM assets, sample application size, measured memory and host/guest model.
  If only generated C is available, publish its exact build/replay recipe and expose only that export.

**BW-PAS-06 — Admit examples and publish capability evidence.** Apply incrementally to each completed cell.

- Author a minimal edited-source example for the engine plus a diagnostic fixture. For each advertised
  runnable profile, complete the [existing twelve-lesson qualification](../docs/LANGUAGE-DEVICE-MATRIX-PLAN.md).
  Scope each gallery item in `code-example-library.js` to its actual machine, dialect and profile.
  Exercise Code Run and green flag, Stop during a run, machine/language switches, save/reopen, and stale
  output suppression in the production app. Assert a measurable transcript, pin edge or screen result.
- **Done when** a retained receipt names the app revision, supplier/package hashes, input hash, tool versions,
  route and target, expected/actual result, and replay command. Generate the matrix from the registry with
  `npm run gen:matrix`. Run `npm run gen:matrix:check`, `npm run check:mirrors`, and
  `node --import ./scripts/lib/register-gui-scope.mjs scripts/audit-code-example-coverage.mjs --json`.
  On an assembled preview with `APP_URL` set, run `node scripts/verify-code-example-profile-picker.mjs "$APP_URL"`
  and extend the established browser checks with a named Pascal-variant verifier for the new profiles.
  Record unavailable media and skipped browser/hardware runs as pending at their own tier.

### Additional engines and guest compilers

Use one original source fixture for the common behavior (integer arithmetic, bounded arrays, a procedure with a `var` parameter and deterministic output) and one feature or diagnostic unique to each engine. Retain the source bytes and expected transcript. An engine unable to express the whole fixture gets a smaller named subset and a reproducible refusal. For production imports inventory the compiler, bootstrap payload, VM, standard library, generated startup/runtime code, fonts, examples, bundled media and notices separately. Apply the existing permissive-only distribution policy to the actual files. Record external build-only and reference tools in their respective roles.

**BW-ENG-01 — Pascal-P5 classical interpreter.** Can start immediately, feeds BW-PAS-02. Use [Pascal-P5 at f730c1c](https://github.com/samiam95124/Pascal-P5/tree/f730c1c03de861dfcf1a88c7b320268c3a456bcc). Read `README`, `LICENSE` and the licensing section of `doc/the_p5_compiler.docx`, including separate rights for validation suites. The documented Linux reference path is `. ./setpath`, `./configure`, `make`, then `p5 sample_programs/hello`. Its README calls for GNU Pascal. Test a rebuildable compiler-plus-interpreter chain suitable for distribution, e.g. running a source-rebuilt bootstrap compiler on a permitted VM. Record the precise stage at which a host compiler, linked runtime or compiler image enters the distributed bytes. Use original fixtures if suite redistribution is unclear.

- Create a small pinned adapter/build recipe under proposed `services/pascal-variants/p5/`. Run good and malformed source locally, plus nested scope and bounded input. Show source → P-code → output, including the compiler diagnostic filename/line. Measure compiler bytes, VM bytes, and working store separately.
- **Done for native evaluation** when an independent clean checkout repeats the commands with recorded artifacts and exact output, or documents the first build/license blocker. **Done for browser handoff** when an offline worker compiles two edits with different results using admitted bytes and rejects malformed source. A native evaluator may still supply reference results for CrispLib. Stage enablement is BW-PAS-02.

**BW-ENG-02 — Pascal-P6 / Pascaline.** Reuse the BW-ENG-01 fixture format. P5 acceptance is independent. Start from [Pascal-P6 at 8dff319](https://github.com/samiam95124/Pascal-P6/tree/8dff319af35c2a4c54a7c275ba89d36985ae2c22). Pin the recorded submodule commits. Inspect `README`, `LICENSE`, `source/pcom.pas`, the interpreter, `source/cmach/` and the supplied bootstrap binaries. Record original and added-code notices, including BSD terms. Follow the pinned Linux instructions and reproduce the compiler/interpreter from identified inputs. Test the common program and a two-file Pascaline module with a missing-import control.

- Produce a compiler/P-code/interpreter recipe and map both source files. If using the C machine, verify the matching deck format, word model and executed program. Measure its working store. Treat the upstream AMD64 generator as a separate optional export with its own startup, target OS and binary replay.
- **Done per route** when the exact source, dialect feature, model, runtime, output, diagnostic and byte sizes are reproducible. Give the app only the routes passing the same package and edited-source tests as P5. Reuse the UI adapter where it fits, but keep P5 and P6 image identities distinct.

**BW-ENG-03 — Pascual generated-C route.** Independent of the P-machines. Start from [Pascual at a99dc89](https://github.com/jtarrio/pascual/tree/a99dc89fe39ad6949fa20fce614e2a48f7218001), its Apache-2.0 license, `compiler/stage0.c`, `compiler/pascualc` and `runtime/`. From a clean checkout build with `make CC=clang`. Translate an original `input.pas` with `dist/pascual input.pas -o output.c`. Compile and run it with `clang -Idist output.c -Ldist -lpascual -lm -o output` and `./output`. Verify the actual compiler selected at each bootstrap stage. Add a Turbo-style string or bounds-check fixture and a nested-procedure probe (listed as missing by this pin).

- Record the generated C standard/extensions, emitted headers, runtime functions, allocator/files/math requirements, and source-to-generated diagnostics. Link the selected CrispLib module through a tested declaration/adapter. Use strict C89 for the CrispLib public boundary. Independently compile generated C and runtime with each proposed backend before assigning an ACK C89 or richer Clang route.
- **Done first** when the generated C export includes every permitted runtime input and a clean build/replay on one named desktop host. For an *application* Wasm follow-up build the runtime for the same target, enumerate imports and exercise the application in a browser or WASI as explicitly named. A browser-hosted compiler and a bare-metal board require their own proofs. When only native compilation exists, expose only that method or the qualified export.

**BW-ENG-04 — G-Pascal on the existing Eater machine.** Take the `gpascal` machine variant in `bw-machines/activate.js`, the [engine plan](https://github.com/CrispStrobe/bw-board/blob/master/PLAN.md#g-pascal-guest-qualification-for-brickwright) and `scripts/verify-imported-machine-profiles.mjs`. Extend the actual serial workflow from ROM boot to editing Pascal, compiling in the guest and executing on the emulated board. The 24-bit integer and limited types on this interpreter need separate CrispLib compatibility probes.

- **Done** when the existing imported profile still boots and an assembled-app check selects G-Pascal, feeds the current editor text through the resident editor/compiler, observes two changed numeric results, then catches a syntax error without running stale code. Verify Stop/reset, serial re-entry and profile switching. Expose guest/CPU debugging according to available maps, and preserve the resident interactive monitor. Use the installed ROM's SHA and matching license inventory in the receipt.

**BW-ENG-05 — Pascal-M inside CP/M-65.** Start with the existing KIM-1 CP/M-65 drive and the [media qualification plan](https://github.com/CrispStrobe/brickwright-media-lab/blob/main/projects/kim1-cpm65/PLAN.md). On one identified drive, reserve sufficient transient RAM and disk for the editor source, compiler, loader, VM, diagnostics and output. Add one optional package after the user's existing media selection logic. Mount a fresh writable copy, put the literal edited source there, run the guest `PINT` / `PLOAD` / `PINT` sequence, and inspect the result and `PROGRAM.ERR` when supplied. CP/M-80's Z80/8080 runner uses another instruction set.

- **Done** when two edits compile and run in the 6502 guest after a cold boot and a bad edit leaves the last exported image identifiable and unrunnable as the new result. Test wrong media, insufficient RAM and unavailable downloads. If only a runtime fits, qualify an explicitly named run-only OBB profile and retain the on-machine compiler as blocked. Keep the original minimal disks operational.

**BW-ENG-06 — Conditional variants.** Split these into separate intake PRs only when the corresponding host or machine exists and the variant supplies a new usable capability. Each intake ends with a pin, feature matrix, two edited-source runs, one independently checked diagnostic, size measurements, dependency/notice inventory and a recorded admit/defer decision. Use the package and Code acceptance tasks above for any promoted row.

| Candidate | First experiment and promotion condition |
| --- | --- |
| [XD Pascal for DOS](https://github.com/vtereshkov/xdp) | Compile source twice to distinct DOS COMs. Inspect required CPU instructions and x87 use, then run in the selected DOS machine. Verify the pinned compiler/bootstrap license and actual minimum CPU before labelling an 8086 profile. |
| [XD Pascal for Windows](https://github.com/vtereshkov/xdpw) | Use its distinct dialect and PE output. Inspect architecture, imports, bootstrap and RTL. Qualify a real Windows run and one method/interface fixture before offering that export. |
| [Pascal65](https://github.com/kenschenke/Pascal65) | Start with the documented MEGA65 target and a self-contained PRG. Confirm the installed machine, ROM, disk and build-tool roles. Create a PRG and run it after a cold boot. C64, C128 and X16 need separate upstream and guest receipts. |
| [RemObjects Pascal Script](https://github.com/remobjects/pascalscript) | Qualify an embedded host, a script→bytecode→VM call with an allowlisted host function, and the complete host RTL and required attribution. Scope as an application scripting profile. |

Keep other small educational compilers as references until one fills a named gap with a reproducible benefit. Use original or specifically reviewed permissive fixtures from the Pascal corpus and preserve per-file provenance. For Uno/Nano, RP2040, STM32, micro:bit v2, PyBadge, ESP8266 and ESP32 families, open one target row only after a concrete compiler + startup + link + runtime recipe exists. Record flash, static RAM, stack/heap and boot or physical evidence separately per board.
