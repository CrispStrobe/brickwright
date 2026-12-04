# CHIP-8 Pulse Panel in Controller

- Owner: Codex Media Lab continuation
- Worktree: /private/tmp/bw-z80-6502-cli.uEiBcL
- Base: a7bed9854407aec0357efac7c9018f0cb1537cd7
- Status: DONE
- Scope: Run verified Pulse Panel media in an independent CHIP-8 Controller widget. Machines launch, keypad, frame rendering, reset, full screen and focused qualification.
- Evidence: All 97 focused tests passed. The browser-free CLI downloaded the final pinned WASM and ROM and verified complete frames after boot, keypad input, shared keyboard input and reset. Rendered component checks exercised canvas drawing, keyboard/pointer routing and cleanup. The three changed dual-tracked GUI files are identical. Media Lab artifact PR #123 supplies the checksum-pinned bytes and notices.
- Hosted follow-up: Added an optional production browser route for pinned download, complete pixel checks, keyboard and keypad input, fullscreen, widget removal and re-addition, and reset. The browser-free workflow contract and Controller suites passed all 14 checks.
- Combined qualification: retained the landed UNIX V7 qualification and the strengthened Machines handoff tests. Included the current CrispBASIC shell repair for its previously failing hosted gate. The pinned CHIP-8 CLI ran the ROM, checked full frames, keypad and keyboard input, and reset. All 103 focused Node/JSDOM tests and affected mirror comparisons passed.
