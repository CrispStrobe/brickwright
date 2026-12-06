# Spectrum Controller keyboard

Owner: Codex Media Lab continuation. Worktree: /private/tmp/bw-spectrum-keys.nYTVEN/app.
Base: fad398cc7ff4d10503ff82e3a2cbcaeb0e0b93b7. Branch: fix/spectrum-controller-keyboard-dec6.
Status: DONE, candidate awaiting hosted qualification.

Scope: translate host keyboard punctuation and layout-aware letters in
MachineConsole's Spectrum input route, with focused event and guest proof.
The existing Board pin, PC keyboard routes and OpenSE media intake are separate.

Both new behavior checks failed before the change. The 22 focused
checks now pass, including the rendered React console pointer checks
and the existing PC routes. The live headless OpenSE BASIC test uses
the app's Board pin. It types a quoted string through a German-layout
key and multiplies two integers using a host-generated asterisk.
The displayed result is xz42. No browser process was launched.
