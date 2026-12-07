# Cancel BIOS-only 386 boot when a selected ROM changes

Done. Codex Code and Media Lab session.
Worktree /tmp/bw-at-bios-rom-replacement.QZmT9C/app. Main base 12194928efb6e66f783e42903fd853bcb2094c46.

MACHINE-02. Own pending local 386 BIOS-only boot when the BIOS or VGA ROM chooser changes, its tracked mirror and rendered regression. Preserve FreeDOS VGA, raw HDD and unrelated launch ownership. Build on #2556.

Both rendered regressions failed on the preceding branch. The candidate verifies BIOS and VGA replacement bytes through the real dispatcher and exercises an unrelated floppy selection during each pending read.
