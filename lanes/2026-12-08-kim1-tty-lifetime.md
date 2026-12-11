# KIM-1 terminal prompt and command lifetime

- Owner: Codex
- Status: Done locally
- Base: 0019e7299e0ee6112f62a884d5c9591ab4d5de62
- Worktree: /tmp/bw-kim1-tty.c6SMUw/app
- Scope: Shared standalone KIM-1 TTY scheduling, command and prompt ownership, local messages and focused terminal/guest tests. Excludes media selectors, Code handlers, file download implementation, and board engine internals.


All 23 regressions failed with the original terminal module and passed with
the fixes. The broader Node suite passed 202 checks without skips. Ten more
Circuit UI package adoption checks passed against the updated PR #2574 pin.

The published Tiny BASIC guest ran the Total sample, accepted interactive
INPUT, exported LIST and reopened the edited listing in a fresh terminal.
CP/M-65 guests on SPI SD, Corsham and K-1013 assembled edited Code, kept the
original executable and reopened the exported disks. The Corsham guest also
accepted DIR after a reported assembler error.

`node --test test/kim1-tty-lifetime.test.mjs test/kim1-tiny-basic.test.mjs test/kim1-cpm65.test.mjs test/kim1-cpm65-code.test.mjs test/kim1-xkim.test.mjs test/kim1-xkim-fat.test.mjs test/kim1-localization.test.mjs test/machine-library-launch.test.mjs test/overlay-packages-pairs.test.mjs test/em-source-session.test.mjs test/code-ide-editor-integration.test.mjs test/editor-conversion-menu.test.mjs`

`node scripts/verify-kim1-cpm65-code.mjs --hosted sdcard sdshield k1013`
