# Coordinate native application integration landing

- Owner: native application integration continuation.
- Branch and integration: `feat/native-app-contracts`, PR #2759.
- Base: `cbe497a0c7605f51e37e127f119b59d8a9517d7c`.
- Status: DONE implementation — final combined-candidate qualification and guarded landing pending; the coordination hold remains active until merge.
- Scope: carry the existing source/build contracts, authored Arcade Linux provider, filesystem/ELF verification, Arcade simulator preparation and exact board supplier adoption through one selected hosted qualification and guarded landing. This coordinates the existing named implementation lanes; it does not claim their next semantic extensions.
- Landing coordination: ACTIVE for overlapping executable inputs. Keep further native Arcade probe/provider, shared GUI runtime and supplier-pin changes on their branches while PR #2759 finishes the combined candidate and its selected hosted checks. Documentation-only and disjoint work may proceed. The executable source cut includes main through 011d926798; the combined candidate also incorporates the reviewed documentation and coordination updates through 7786293f78992d4b2677998430f6bb09c9ed8438. Board PR #883 and Circuit UI PR #239 have landed; the combined suppliers retain their immutable qualified pins. Further executable inputs in these overlapping paths must wait for this candidate to finish; retain them on their owner branches. Release this coordination when #2759 lands or if an unresolved blocker prevents landing.
- Qualification: include current main, preserve every tracked path and prior lane, run the focused native/provider and preparation checks, retain exact supplier evidence and package identity, and require the selected current-head hosted checks including full pin-move-chain coverage. Never use a skipped or older-head check as a successful verdict for the candidate.
- Boundaries: the supported new build route is bounded authored Arcade to Linux x86-64. Broader Blocks/pseudocode/BASIC/editor and platform roadmap items remain independently scoped.

The [Linux package](https://github.com/CrispStrobe/brickwright/actions/runs/49172188778)
passed 125/125 tests. The actual downloaded ELF independently reproduced all
four frames and sound observations. The [full integration](https://github.com/CrispStrobe/brickwright/actions/runs/49172200030)
found additional failures, including frozen pin history, debugger and external
ROM test coverage. Exact-head CI remains required before merge.


## Hosted history recovery — 14 December 2026

The local executor went offline during the remaining history checks. This lane also owns a temporary, isolated qualification workflow at `.github/workflows/native-app-history-20261214.yml` on branch `qualify/native-app-final-history-20261214`. It checks out immutable candidate `d81fab79929ca8bd2df40a5f0adb7ee9e0cc01a4`, verifies its tree `63c6fc0793914efc128695062e1f66f434c46ff3`, ordered parents and 43 root entries, fetches all four genuine full supplier histories, and executes the same eleven complete test files. The unchanged history and refusal assertions must complete before the guarded update of PR #2759. The temporary workflow is execution infrastructure only and is not included in the application candidate or merged into main. Retain the interrupted local observations; require 137 registered tests, 136 passes and only the named existing STC prerequisite skip. The selected downstream Build, native and complete CrispBASIC production checks remain required before merge.

## Complete CrispBASIC qualification recovery — 14 December 2026

The corrected application candidate `e9496d3605b70b92b3415e5ef56e97b722a5eef5` passed [all 137 history cases](https://github.com/CrispStrobe/brickwright/actions/runs/49275033972): 136 passes, no failures, and the named optional STC prerequisite skip. Its tree is `2719826cf3c19bf41705a2f23c897a198c0089cd`; its production and test files are unchanged from the preserved d81 implementation.

The ordinary full CrispBASIC workflow was initially absent from repeated exact-head run listings, and direct workflow dispatch is unavailable in this session. This lane therefore also owns the isolated `.github/workflows/native-app-crispbasic-20261214.yml` on branch `qualify/native-app-final-crispbasic-20261214`. Copy every job and original command from the candidate's `crispbasic.yml` blob `efbdd2523503a6d031159f74aa229f1914f9cd2f`, pin all seven application checkouts to e949, preserve both SDK checkout pins, and retain the complete firmware-export and production sequence, including ASM, profile-picker and matrix UI. Use independent concurrency and preserve a source-binding artifact for every job. The unchanged build manifest and reports stamp the helper's GitHub workflow identity; the separate binding must prove the actual application HEAD and tree explicitly. This helper is qualification infrastructure only and is not included in the application PR or merged into main. The prepared helper was independently reviewed but never branched or launched. The ordinary [CrispBASIC run 49276276704](https://github.com/CrispStrobe/brickwright/actions/runs/49276276704) subsequently appeared for the exact e949 PR head; it is the required qualification, and the helper remains unused. All selected ordinary PR checks and the complete ordinary CrispBASIC production sequence must succeed before landing.

## Final candidate coordination — 14 December 2026

The CPC, physical-seat, ROM/matrix execution-reference and current-pin failures have bounded local repairs with original failures and rejection controls retained. The complete historical/provenance group passes with all four genuine supplier histories. The keypad carrier owner has landed in Circuit UI #235. Main subsequently added Pico 2 supplier changes and further Arcade/Robot behavior; combine those exact owner changes, regenerate supplier-derived records and rerun affected native/source checks before publishing one final candidate. Earlier local totals remain evidence only for their recorded sources. Selected hosted checks still govern landing.

The subsequent Robot gallery/frame/firmware and Pico 2 GPIO/motor work through `2ea81312a` is included in the final source cut. Its Board pin diverged from the already qualified supplier, so the two unchanged source lines are being reconciled before canonical records and final checks. This coordination ends automatically when PR #2759 merges; it does not reserve the next roadmap slice.

## Reproduced latest-main gallery fixture — 14 December 2026

The combined source through `2609c1159` preserves the qualified native compiler and supplier inputs. Its full source run exposes four late KIM-1/Microtronic panel cases in `test/code-example-selection-handoff.test.mjs`: the fixture replaces `vm.runtime` after construction without synchronizing the production Code route. This integration owns the narrow correction to call the real `syncCodeRunRoute()` after that fixture replacement and before selection. Preserve every late-panel delivery, duplicate, target ownership, cancellation and timing assertion; change no production ownership guard. Require the complete handoff file and full source suite after the correction.

## Final local source observation — 14 December 2026

The complete combined source suite passes 1,217/1,217 with a 192 MiB Node heap limit and zero skips. The complete Controller/handoff group passes 185/185. Original fixture failures and host process interruptions remain in the dated evidence. The latest firmware-export file still requires complete hosted qualification. Final selected native, production, Build and supplier gates remain unchanged and govern landing.

## Completed gate-repair ownership — 14 December 2026

The original PR #2759 integration lane has already reproduced and locally qualified every ordinary unit/integration failure at e949 and merge5590. The later `native-gate-harness-recovery` claim overlaps this completed repair work. Keep alternative changes on their owner branches for reconciliation; this existing lane owns the single combined candidate, full history qualification, guarded PR update and ordinary selected CI.

Qualified repair identities:

- Generated BASIC harness: blob `6fe4d1d2e4e5a054e934b02c31dc0cb116612221`; complete file 36/36.
- Code IDE cleanup extraction: blob `05558776a33615d437e6ae63613bf008c50bb0e9`; complete file 17/17 after reproducing 15 cleanup failures and two passing controls.
- Shared actual Controller effect: blob `bdc1254ac9f872739a9d5c37f5b779c91d92118d`; ACK plus lifecycle 32/32, Kim-1 plus LabWired 19/19, project consumers 6/6.
- Historical compiler-download role: active JSON blob `92e5b3114bc4bcffad88995dfe4d77bb77f1792a` with its full original payload archived. The fetch census, gate and prover are unchanged: baseline 18/18; all 19 mutations caught; restoring the raw active URL reproduces the failure.
- Four public lane metadata lines: full unchanged lane test 6/6 against all 1,638 claims at main a1a9. Ownership, scope, status and branch text remain intact.

The candidate also retains PR #2785's independent desktop CPU/distribution roadmap cells. Production runtime sources, supplier pins, lockfiles, runner triggers and acceptance heads are unchanged by this follow-up. Complete before/after evidence and source seals are being attached to the candidate. PR head e949 remains unchanged until the new candidate passes the complete 137-case history group with four genuine supplier histories. All selected ordinary checks, including the entire CrispBASIC production job, still govern landing. This coordination ends automatically when #2759 merges.

## Combined ordinary-CI repair — 14 December 2026

The complete ordinary PR runs for e949 checked out merge `5590fd37525aae971b065c1c756bef68cef1a3a4`. Linux native packaging passed 139/139, source checks passed 1,217/1,217, all four unmodified installed supplier verifiers passed, and the six firmware-export tests completed. The complete ordinary integration remained red: fetch evidence was being read as an active download configuration, several fixtures omitted current production lifecycle bindings, and three public claim lines contained local paths. All eight unit shards are accounted for. The dependent CrispBASIC production job was skipped; no production qualification is attributed to that run.

This continuation owns the bounded fixture/evidence reconciliation and four metadata-only claim-line corrections, including the later dialogs claim on main. The complete focused before/after commands and original failures are retained in [the combined repair record](../docs/validation/native-app-final-gates-20261214/final-combination/README.md). Production guards, supplier pins, frozen history/refusal tests and ordinary CI commands are unchanged. The genuine main merge retains both the qualified Linux paragraphs and PR #2785's independent macOS/Windows CPU and distribution criteria. Require the complete actual-candidate history gate and every selected ordinary job, including the entire CrispBASIC production job and its ASM/profile-picker/matrix-UI tail, before guarded landing. This implementation is complete; the landing hold ends automatically when #2759 merges.
