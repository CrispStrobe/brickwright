# Running edited G-Pascal on the 6502 breadboard

1. In Code, choose **Pascal**, select **6502 Breadboard**, and choose the **G-Pascal** dialect.
2. Use **Load local v4.07 ROM** to install Nick Gammon’s original 32 KiB image. An existing compatible G-Pascal record in File → Machines works too. When several machines qualify, Run asks which one to use.
3. Press Run or the green flag. The initial program `begin writeln(6 * 7) end.` prints `42` in Controller. Change the final factor to `9` and run to see `54`.
4. To try the guest compiler diagnostic, remove the second factor. The guest reports `Illegal factor` with the offending source line. Restore the factor as `8` and run to see `48`.
5. Save the project and reopen it. The project carries the exact editor text, target, dialect, its run profile and any separate ACK dialect draft. In a new browser profile, import the ROM again before running. The Machine Manager stores this local media separately from the project.

The existing [bw-board package](https://github.com/CrispStrobe/bw-board/tree/b63701e58f47b949503a0779eb8453bab3262c91/vendor/gpascal) includes the original image at `vendor/gpascal/gpascal.bin`, its notice, and its upstream reference. The editor checks its SHA-256, `757d4396a25c066d4d1356b3300666bf0fa12ec1cb86a54a66d826c9dde6b89a`, before beginning a scripted session. Existing interactive machine imports retain their custom-media path. The opt-in CP437-free supplier image has a different identity and its own [qualification](https://github.com/CrispStrobe/bw-board/pull/839).

## What runs

The CPU is the installed bw-board 65C02. The resident compiler reads the source through its bit-banged 4800-baud VIA. For each run the editor waits for the guest monitor, deletes the old guest source, types the current draft with LOAD, compiles with C, and sends RU only after the compiler reports success. The editor accepts printable ASCII, tabs and line breaks for this guest, and normalizes line endings only on the serial wire. The source document retains the original line endings. Completion requires the ROM finish routine to be waiting for acknowledgement. The program can itself print the same text and continue executing.

Stop resets the owned guest. Switching away or replacing the project invalidates an old transfer. The next run uploads the complete draft. Controller accepts manual input during execution and at the monitor after a successful run.

## Qualification and replay

The dedicated Node suite executes the installed ROM for the edit sequence, the real line-one error and recovery, Stop during an infinite loop, reset partway through LOAD, and a program that prints the finish prompt while still running. It checks a single physical source line with an executable suffix after column 512, cancellation with the debugger clock frozen, the profile saved with each dialect, and a deliberately changed ROM.

The offline Chromium module replay installs the image in IndexedDB, captures the actual guest’s serial output, builds a real Scratch archive, opens it in a fresh browser context, and reinstalls the ROM. Chromium 151.0.7922.34 returned `42`, `54`, and `54` after reopening the 1,983-byte archive with external requests blocked.

From a repository with the pinned dependencies and Chromium installed, run

```sh
node --import ./scripts/lib/register-gui-scope.mjs --test test/gpascal-code.test.mjs
node --import ./scripts/lib/register-gui-scope.mjs scripts/verify-gpascal-modules.mjs
```

To exercise the rendered editor, serve the assembled Brickwright frontend and run

```sh
node --import ./scripts/lib/register-gui-scope.mjs scripts/verify-code-gpascal.mjs http://127.0.0.1:8617/
```

That gate drives the Code toolbar, green flag, File menu, Controller and local ROM picker. It also stops a running loop and reopens a project after browser storage is cleared. Its hosted result is pending.
