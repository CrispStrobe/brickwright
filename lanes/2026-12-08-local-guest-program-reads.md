# Local guest program and release image reads

- Owner: Codex
- Status: Done locally
- Base: a5aeb48303ffa6cf63ca2353ca5d5700bbb73a3d
- Worktree: /tmp/bw-media-readers.ttnd4t/app
- Scope: local-code-program.js, elks-desmet-c.js, berkeley-logo.js, their bounded local file intake, and focused tests and roadmap receipt. Preserves Machines selectors and guest preparation internals.


The combined Node suite passed 153 checks with no skips. Twenty-four regression
tests fail when only the three original production modules are substituted.
The real ELKS guest compiled edited C and rebuilt it from a saved floppy. The
Berkeley Logo 3.6 XT guest drew a square from an edited listing. The original
Berkeley Logo 5.3 release passed validation. On the 386 FreeDOS guest it
evaluated arithmetic, ran and saved a procedure, and drew a VGA square. A raw
Z80 COM starting with MZ printed through CP/M BDOS after the Code import.

`node --test test/local-guest-program-reads.test.mjs test/berkeley-logo53.test.mjs test/elks-lesson.test.mjs test/kim1-xkim-fat.test.mjs test/machine-guest-downloads.test.mjs test/ack-linked-image-code.test.mjs test/machine-library-launch.test.mjs test/overlay-packages-pairs.test.mjs`

`BW_LOGO53_ARCHIVE=/path/to/blogo.exe node scripts/verify-dos-guests.mjs elks-desmet logo logo53`
