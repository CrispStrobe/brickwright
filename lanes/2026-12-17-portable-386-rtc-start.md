## Standalone 386 UTC guest clock — DONE

Owner: Codex. Base: 05409c7.
Scope: adopt bw-board@d016175137a2897f5b8d02989307a3368a1cc45e (PC emulator 0.36.11).
The standalone CLI accepts --rtc-utc and the Worker and Node APIs accept
rtcUnixSeconds. The selected clock includes the matching CMOS century and
the same time is restored on reset.

A guest ROM read the clock registers on AT/CGA and VGA before and after
reset, and through the installed CLI. The previous package returned the
profile default when given the new Worker option. Fifty-five focused
engine tests, 15 installed package tests, five Brickwright tests, and the
full windowless WebKit probe passed. All 97 player assets matched the
installed package and were reused offline.
