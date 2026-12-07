# Cancel a raw DOSBox boot when its disk is replaced

Done. Codex Code and Media Lab session.
Worktree /tmp/bw-dosbox-disk-replacement.BL2ztZ/app. Main base 71915e3ab28604f6749f401c2a14038936d33d0d.

MACHINE-02. Own pending local raw HDD boot when its disk chooser changes, the tracked mirror and the rendered regression check. Keep other machine and DOS ZIP launches independent.

The regression reproduced an unrevoked launch signal on the previous reader. The fixed path cancels the old read and boots only the replacement, even when the previous read settles while the successor is still pending.
