## Standalone 386 fullscreen focus and mouse capture — DONE

Owner: Codex. Base: e928c74.
Scope: adopt bw-board@02282840c92c542537aa20c10d4c3fb58919062d (PC emulator 0.36.8).
Full screen focuses the guest display. Shift+Esc returns focus to Exit full
screen. Normal pointer capture release preserves the position used for
the next motion packet, while unexpected loss releases a held button.

The old package failed the WebKit fullscreen focus assertion. The full
windowless WebKit probe passed on the updated package, including fullscreen
focus, motion immediately after capture release, and release of a held button.
Thirteen installed package tests and five Brickwright tests passed.
All 97 player assets matched the installed package and were reused offline.
