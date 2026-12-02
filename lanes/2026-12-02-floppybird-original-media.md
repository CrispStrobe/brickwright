# Original Floppy Bird media in Machines

Owner: Codex. Status: DONE in this candidate.
Worktree: /tmp/bw-floppybird-app.uyI2h1.
Base: c8437de0a35334f506f536973fbf0948a70bd759.

Scope: one original publisher floppy under 80386, focused launch and pinning tests, and roadmap. Other catalog rows and shared floppy loader stay in their existing lanes.

Machines uses the publisher's SHA-256-checked 1.44 MB floppy and exact
release commit. The entry also accepts the same image locally and links the
publisher's MIT license. No guest media is shipped in Brickwright.

41 catalog tests and 18 fetch-pinning tests passed. The rendered Machines
dialog with the pinned 386 runner booted the live HTTPS download, produced
320 × 200 VGA, changed palette on Backspace and entered gameplay on Space.
With downloads disabled, a local copy booted to the same title and also
entered gameplay. An independent guest test exercised a flap, return to
title and another round. Audio and the DOS build are outside this proof.
