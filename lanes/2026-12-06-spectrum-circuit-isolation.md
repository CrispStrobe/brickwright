# Spectrum virtual boot and Circuit isolation

Owner: Codex Media Lab continuation. Worktree: /private/tmp/bw-spectrum-isolation.KIar1B/app.
Base: 8738795000eb3682cd80306ef696f9968b3191f5. Branch: fix/spectrum-circuit-isolation-dec6.
Status: DONE candidate.

Scope: the Spectrum branch's designer board selection in attachZ80,
its tracked runner mirror and headless tests for the virtual and wired
paths. Catalog, Controller capture, media parsers and pins are separate.

Both virtual Spectrum sizes reproduced unintended Circuit ownership before
the fix. All 32 focused runner, ownership and existing wired-circuit checks
passed on the pinned dependencies. Headless runs of the verified OpenSE BASIC
ROM in both sizes typed PRINT 42 and verified the result with zero pin or
clock calls on the open circuit. The explicit wired Z80 regression observed
the expected OUT edge and Circuit clock advancement.

Reconciled with main at 910290648 and included the shared CARDIAC routing
fixture repair from Brickwright #2459. The original fixture reproduced the
hosted failure because it omitted the debugger retirement method. The
current-main runner still reproduced both virtual Spectrum isolation failures,
while the explicit wired Z80 control passed. All 27 focused checks passed
with the pinned Board dependency and hosted assembler and SDCC enabled.
The runner mirror matches. Hosted qualification of the new head is pending.
