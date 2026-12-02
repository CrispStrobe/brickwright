# Save KIM-1 Tiny BASIC listings from Controller

Owner: Codex Media Lab continuation. Status: DONE.
Worktree: isolated checkout on branch feat/kim-tiny-basic-save-controller.
Base: c47d55ce90189caadfa0582779c3cb21dff709be.

Scope: Tiny BASIC listing export via the existing Controller terminal,
guest command completion for the export, and focused KIM-1 testing. Preserve
CP/M-65 and xKIM terminal typing, save-image behavior, and Machines entries.

The 31 focused KIM-1 tests passed. A headless run used the actual hosted
Tiny BASIC firmware and the pinned Board engine. The terminal captured
PROGRAM.BAS from LIST, kept the guest program runnable, and cancelled
a second export when the terminal closed. The save destination was mocked
in the headless check. Hosted app qualification remains pending.
