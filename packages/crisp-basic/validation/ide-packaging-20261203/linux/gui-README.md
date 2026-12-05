# Original SDLIDE package interaction evidence

The relocated Linux x64 package passes **16 checks** through the unchanged pinned
SDLIDE with the current process cleanup code, including its handling of kernel
process records. This latest replay is retained in `gui-package-kernel-fix/`.
Earlier successful package runs remain in `gui-package-head/` and
`gui-package-final/`, each with its original source identity. The existing direct
development-stage route passes its original **13 checks**. Exact process streams,
typed/saved bytes, event logs, passive child exit observation, preferences,
screenshots and source hashes are retained here.

| Record | Result and scope |
| --- | --- |
| `gui-generic-bundle-original-failure.json` | Original generic bundle at the earlier baseline did not honor unchanged SDLIDE's `-a`; the six-second observation timed out. Its binary source had been passed through the old text bundler, whose entry was `program/main.bas`. |
| `gui-direct/` | The updated helper preserves the existing direct stage's open/edit/exact-save/F9/run/return/normal-quit/preferences and uninstrumented reopen/run behavior: 13 checks passed. |
| `gui-package-first-failure/` | The first package verifier failed before input injection because this executor omits the optional `/proc/<pid>/task/<pid>/children` interface. This is a harness discovery failure, not a package success or an established runtime defect. |
| `gui-procfs-discovery-failure.json` | Bounded original probe records that unavailable procfs interface. No unrelated process command lines are retained. |
| `gui-procfs-verifier-repair.patch` | Discovery repair: inspect only executable paths in the verifier's private extraction directory, then prove the candidate's PPid lineage to the owned launcher. It also checks the runtime-owned process group and the separate `crispbasic/entrypoint` descriptor namespace. |
| `gui-package-final/` | Earlier checkpoint after the descriptor namespace repair: all 16 checks passed, including original editor bytes and all 48 extracted resources before event injection, both extraction cleanups and unchanged package bytes. This checkpoint predates the later cleanup repair; its raw report and observed bytes are preserved. |
| `gui-independent-review.json` | Original review of the earlier 16-check package checkpoint. Its verifier/helper hashes describe that historical source state. |
| `gui-package-head/` | Earlier 16-check replay after the process cleanup repair and main integration, reviewed at repository head `e771874c0276a11d87e058a590eb3a7a75b82d0d`. It predates the subsequent handling of unowned kernel process records. Its source hashes remain an exact historical checkpoint. |
| `gui-head-independent-review.json` | Independent comparison for the historical `gui-package-head/` checkpoint. |
| `gui-source-artifact-names.json` | Exact mapping and unchanged hashes for diagnostic BASIC evidence stored as `.bas.txt`; original report execution paths retain their original `.bas` spelling. |
| `gui-package-kernel-fix-first-failure/` | Current-source replay in the requested longer output directory passed six checks, then F9 failed because the unchanged runtime truncated its 269-byte Run argument to 259 bytes inside a quoted filename. The raw failure, screenshots and source-based diagnosis are preserved. |
| `gui-package-kernel-fix/` | Latest 16-check replay at source head `45ff0791a23abda14fa4b7df56411f4373797f04`. The identical package, verifier, helper and assertions pass with a shorter fresh output directory and a 241-byte Run argument. |
| `gui-kernel-fix-independent-review.json` | Independent comparison of the latest saved bytes, current source/package hashes, exact editor gate and event PID, child exit, preferences, extraction cleanup and lossless captures; records the preceding failure and qualification limit. |
| `gui-hosted-run-path-analysis.json` | Calculation from the retained hosted checkout path: the old workflow output would produce a 261-byte Run argument; `.build/ide-gui` produces 229 bytes. Only the verifier output and matching artifact-upload path changed. All 114 workflow contracts passed. |

The identical application in `gui-package-head/` and `gui-package-kernel-fix/` is
**5,406,814 bytes**, SHA-256
`d194f0239c666838c1274753643aef2f2257d0b462b7d0e43427261ba1cae8f7`.
The retained earlier application in `gui-package-final/` was **5,406,743 bytes**,
SHA-256 `cbd6a9c56eb214f66d09bbb7d5c73e531a1e094b789e7b5c68a29daaba8359fd`.
Its unchanged SDLIDE is **137,727 bytes**, SHA-256
`9544c4d7e03d287c3c01914ec1b1404bff39eb5bdafdfc9892cddf92ddcb56dc`.
Application and helper executable bytes are not committed here; the reports
record their hashes. The stage and package remain reproducible through the
public commands and pinned source/resource inventories.

## Diagnostic source filenames

Raw original, typed, expected and saved BASIC inputs are retained as `.bas.txt`
files. They are interpreter GUI diagnostic evidence, including explicit runtime
file I/O, rather than application fixtures for the independent compiler's default
source corpus. The corpus intentionally selects tracked `.bas` application files.
Only the stored evidence filenames changed: each byte and SHA-256 is preserved,
and `files.json` maps the artifact name to the original source path. Raw execution
reports retain their original paths and hashes. No source, test assertion or
compiler audit rule was changed to accommodate this evidence.

## Process selection and unchanged editor proof

Package extraction paths are unpredictable. The verifier first limits inspection
to runtime executables under its newly created private temporary directory. It
then verifies the actual process ancestry back to its spawned launcher, exact
executable and argument paths, the native program-entry descriptor, the locked
editor bytes and every extracted runtime resource. Only after those checks does
it atomically publish a gate for the exact editor PID and argv path. The helper
cannot inject events or capture pixels before that gate.

The helper only remembers startup window-title text while waiting for the gate;
this prevents a fast startup from losing the original document title. The latest
event log has editor PID **23**, distinct from generated-program PID **46**. The
first generated program's real exit status is independently observed as zero by
the passive `on_exit` hook. The second package invocation uses no preload helper
or event instrumentation and verifies saved-file execution through its exact
file/stdout markers and normal package completion.

The three PNG screenshots per successful run are lossless encodings of the raw
PPM captures. Decoded pixels, dimensions and color mode were compared exactly.
Each directory's `files.json` records original PPM hashes and PNG/pixel hashes;
`original-captures.tar.gz` retains the original PPM bytes. The returned-editor
screenshot was also visually inspected: the unchanged editor displays the six
saved lines (five program statements and a trailing blank line) after execution,
with its normal menu and toolbar.

## Source identity of the latest replay

| Component | SHA-256 |
| --- | --- |
| `scripts/verify-ide-linux.mjs` | `586c1451d4776c6cfc9dace7800a806ff88ca01bb39c817effb2c9978efe768f` |
| `scripts/ide-process-lifecycle.mjs` | `a9d3e49cfe39c637f0a151f99dbce983713cff728d59ffa6deed389be1d360b3` |
| `tests/fixtures/ide-event-driver.c` | `b8c26facf7f34d79c755f68dc3466a59784c9fcc2033bd37a669cb0e598aab6b` |
| Native `bbcsdl` | `62a4aac56ea2a2d09266bb7ea25bc166d7d25885cb9226432b6e6dbd19cd342c` |

The copied raw report and streams match their original replay output. The saved
document is 120 bytes, SHA-256
`06f9ceed8df5655487f99f18c40b27a21155c6b25c4beb5d89cc19d58e986f50`;
its bytes match the independently specified six-line result and the final file
on disk. Both invocations print `IDE_CHILD_OK` and exit with code zero. The second
run leaves the exact single-byte marker `51` hexadecimal. Input and relocated
application copies retain the recorded package hash, and the private extraction
directory is empty after completion.

## Limits

These are Linux x64 **offscreen/software SDL** checks. Documents are opened by
command-line path; keyboard editing, Ctrl+S, F9, return to the editor, normal quit,
preferences and an uninstrumented reopen/run are covered. Native window-manager
behavior, file-picker selection, debugger/add-in interaction, concurrent
instances and other operating systems/architectures remain separate work.

The pinned runtime's `RUN` handler copies at most **259 bytes** of its command
argument. The first current-source replay used a longer evidence-directory name,
making SDLIDE's quoted runtime-plus-child command **269 bytes**; truncation removed
the child's closing quote and the shell reported an unterminated quoted string.
The preserved source analysis and nonexecuting shell syntax probe reproduce that
failure. The successful retry used the same package and source with a shorter
fresh directory, reducing the argument to **241 bytes**. This records an existing
long-command limitation; it does not repair or qualify arbitrary long launch
paths. Neither test assertions nor timeouts changed.

The retained hosted log establishes checkout path
`/home/runner/work/crispbasic/crispbasic`. At that path the former workflow output
`.build/ide-package-interaction` would produce a **261-byte** Run argument. Its
259-byte prefix retains the closing quote but loses the trailing asynchronous
marker, so the local syntax error is not inferred for that hosted path. The
workflow now uses `.build/ide-gui` for both verifier output and artifact upload,
reducing the reconstructed argument to **229 bytes**. The first-head hosted GUI
step was skipped after an earlier lifecycle failure; this calculation is not a
claim of a hosted GUI execution result.

The direct result and earlier package result each belong to their retained
verifier hashes. The latest package result matches all three source hashes listed
above, including the kernel-record handling repair. A successful normal GUI replay
does not itself exercise forced-termination paths; those need their separate
lifecycle regression evidence. The documented diagnostic SDL dependency prefix
does not become release dependency qualification through these checks, and
interpreter-backed packaging does not establish independent BASIC-to-C IDE
compilation.
