# MINIX native C Controller disk save and reopen

- Owner: Codex Media Lab continuation.
- Worktree: /private/tmp/bw-minix-controller-save.L9jtyx
- Base: 050cd3b45b7c3ec1521a43c84a61369fad7f755e
- Status: DONE in this candidate
- Scope: MINIX native C saved-disk validation and the matching Machines picker, the native C VGA handoff for a Controller Save image action, and headless tests of that saved disk. The stock publisher media pins and the existing 386 Debugger snapshot are shared dependencies.

The MINIX native C screen exposes Save image and the catalog row accepts a
locally saved session disk. The save waits for the MINIX boot monitor,
pauses the active runner, and validates the detached master ATA copy.
The launcher checks the local image's partition layout and uses the reviewed
130 × 16 × 63 geometry. The stock publisher path still requires its original
checksum.

All 24 focused tests passed, including the rendered Save image button,
missed-shutdown refusal, malformed restored media, and the Controller
mirror handoff. A live headless run at board pin `b63701e5` refused a save
at the guest shell, compiled and ran C, returned to the boot monitor,
captured the disk with the Controller callback, and reopened it through
the Machines loader. The fresh guest read the source and ran the restored
executable to 42. The first run stopped at the stock image's startup
daemon stage. The successful replay allowed 220 seconds for each observed
milestone. JSX parsed and all four tracked component mirrors matched.

After the CLI integration landed, the `reopened` verifier switched to the
same save and reopen functions as Controller and Machines. It checks refusal
at the live root shell before editing the disk. The refreshed tree passed all
14 MINIX media, Controller mirror and CrispBASIC CLI checks. The first live
replay missed the 120-second login deadline during multiuser startup. The
verifier uses the previously demonstrated 220-second observation window and
reports the guest clock and VGA text on a timeout.
