# OpenSE BASIC Code profile

Owner: Codex Media Lab continuation. Worktree: /private/tmp/bw-opense-code.EaDwDi/app.
Base: 107ffe2c058232fb85c43f68484199c7f2b7f255. Branch: feat/opense-basic-code-profile-dec6.
Status: draft tested locally, awaiting the Machines parent and hosted checks.

Scope: the OpenSE BASIC 48K Code profile, its worker and pinned tokenizer
download, the Code Run and TAP export actions, the spectrum-only startup
handoff in run-machine and debug-runner, and focused app proof. Stacks on
Brickwright #2433. Board and app dependency pins are separate.

The code path downloads the pinned tokenizer in an owned worker and
checks the executable and WASM before instantiating either. The existing
OpenSE ROM path starts the generated tape automatically. Code can also
export the TAP without launching a machine. The built-in sum-of-squares
example is scoped to the Spectrum 48K OpenSE profile.

170 focused tests passed on the app's original Board pin. Three optional
hosted Spectrum compiler cases were skipped. The headless shipping runner
booted the published ROM, loaded the actual editor listing from the
published compiler, and rendered both the original and the edited result.
The worker bundle built, Code JSX parsed, and the tracked mirror matched.
The rendered or installed app was not launched.

After merging current main, reconciled all three tracked app mirrors. The
C99 hosted mirror assertion reproduced before the repair. Fifty-two local
checks passed, including the actual published tokenizer/ROM Code route
and the mirror gate. Three optional Spectrum compiler cases were skipped.
The earlier hosted gallery freshness job also reported nine stale examples
outside this profile's scope.

Reconciled with current main and the updated Machines parent. Code TAP
export now retains its build ownership through the native staging and
save/share handoff from Brickwright #2465. Editing the listing during
staging previously invoked both share and Save As. The regression executes
the production build and export handlers with a mocked native bridge.
All 18 focused checks passed with the published tokenizer and ROM enabled
on the pinned Board. Code JSX parsed and all five tracked mirrors match.

Reconciled the Code profile with Brickwright main at 5cc2de321 and the latest
Machines parent, using the existing Board pin 3fd7c9a9. The live test now uses
the production Code worker in a separate Node thread. Its only platform shim
loads the verified tokenizer glue from a temporary file URL in place of a
browser blob URL. The worker keeps the source line on a compiler error and
produces tapes that the shipping runner boots on the real Media Lab ROM.
Removing the diagnostic line from the worker caused the new test to fail.
All 29 focused tests passed, including the hosted assembler and SDCC cases.
The Code JSX parsed and all five tracked mirrors match.
