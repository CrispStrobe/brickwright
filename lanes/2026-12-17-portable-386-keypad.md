## Standalone 386 numeric keypad input — DONE

Owner: Codex. Base: 10368fa.
Scope: adopt bw-board@bc556f6959fd17de6a8f6c4b70974e8aab8745f9 (PC emulator 0.36.10).
Map the numeric keypad and lock keys to PC Set 1 and preserve the
distinct extended codes for keypad Enter, keypad division and cursor keys.

The old keyboard mapping returned no scan codes for keypad 8. The full
windowless WebKit probe passed on the updated package, including Num Lock,
keypad 8 and keypad division through the guest keyboard port. Fourteen
installed package tests and five Brickwright tests passed. All 97 player
assets matched the installed package and were reused offline.
