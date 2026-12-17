## Standalone 386 ATA export layout restoration — DONE

Owner: Codex. Base: 8c41d79.
Scope: adopt bw-board@25ae8e557ff463b7c102d7a9a0b0cbedf1ba6d7a (PC emulator 0.36.4)
so an exported ATA disk keeps its custom layout when reopened with a blank
layout field. Manual geometry still takes precedence.

All 97 player assets matched the installed package and were reused offline.
Both changed source assets also matched the pinned upstream bytes.
Passed 71 focused bw-board, 13 installed package and five Brickwright tests.
A headless player smoke test with a simulated DOM and the installed Worker
reopened and re-exported the disk with the same geometry and bytes. The
previous package rejected the same named disk under the default 4x17 layout.
The prior full WebKit timeout was not reproduced during this run. The Mac
remained heavily loaded, so no additional WebKit process was started.
