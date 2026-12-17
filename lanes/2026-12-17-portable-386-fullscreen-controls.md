## Standalone 386 keeps full-screen controls accessible — DONE

Owner: Codex. Base: 13e16dc.
Scope: adopt bw-board@7f1520ef5241373dd1053b2cbbf06edc0ccca537 (PC emulator 0.36.9).
Covered controls leave the tab order while the guest is in full screen.
The control area scrolls independently of the display and Escape on the
fullscreen toggle restores the normal player.

The previous WebKit run reproduced that a covered control could take focus.
The full windowless WebKit probe passed on the updated package, including
focus isolation, scrolling, and exit. Thirteen installed package tests and
five Brickwright tests passed. All 97 player assets matched the package and
were reused offline.
