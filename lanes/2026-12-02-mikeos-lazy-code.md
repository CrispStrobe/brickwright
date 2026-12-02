# Preserve Machines source during the first Code mount

Owner: Codex. Status: DONE in this candidate.
Worktree: /tmp/bw-mikeos-reopen.yQ1N4U.
Base: 0b0a918ced75ee96ea2a48d20949bcb65a977b2d.

Follow-up to #2102. Scope: the mount-time Machines handoff and autosave precedence in the two pseudocode-importer mirrors, regression tests and the MikeOS BASIC browser probe. Other Code IDE controls remain in their current lanes.

The hosted MikeOS probe booted the exported floppy, then timed out waiting for
the Code document. The actual mount-time regression fails before the patch
with the parked BASIC buffer overwritten by an older autosave. The fixed path
preserves the parked program and still restores autosave on mounts without a
handoff. All 57 focused catalog and FAT tests passed. Both importer copies
match byte for byte.
