# Terminal commands

`brickwright` is this repository’s CLI. Run `npm link` after the setup in the
[README](../README.md#quick-start) to invoke it from any directory. From this
checkout you can also run `npm run cli -- COMMAND`. Existing scripts can keep
using the `bwlite` alias. If you previously linked this checkout as
`brickwright-lite`, run `npm unlink -g brickwright-lite` before `npm link` so
npm can update both command links.

The separate [sb3-creator compiler](https://github.com/CrispStrobe/sb3-creator)
provides the `bw` executable. Brickwright pseudocode files use the `.bw`
extension. The Brickwright CLI calls the same pinned compiler and language
readers as the app. Its `compile` and `transpile` subcommands are aliases for
`convert`. Use `8051 build` or a toolchain command to build firmware.

| Task | Brickwright command |
| --- | --- |
| Validate pseudocode | `brickwright check program.bw` |
| Convert pseudocode to a Scratch project | `brickwright convert program.bw --to sb3 --out program.sb3` |
| Recover pseudocode from a project or code file | `brickwright read program.sb3 --out program.bw` |
| Emit C, host C, Python, JavaScript, MicroPython, or BASIC | `brickwright convert program.bw --to c --out program.c` (change `--to`) |
| List and change target boards | `brickwright devices [program.bw]`, `brickwright retarget program.bw stc15f2k60s2 --out revised.bw` |
| Compile STC/8051 pseudocode or C to Intel HEX | `brickwright 8051 build program.bw --out program.ihx` (installed SDCC) |
| Flash an STC/8051 | `brickwright 8051 flash program.ihx --port /dev/cu.usbserial-XXXX` (installed stcgal) |
| Inspect USB SPIKE ports or run the supported stream subset | `brickwright spike probe`, `brickwright spike run program.bw` |
| Import or export a LEGO MINDSTORMS archive | `brickwright mindstorms import project.lms --out project.sb3`, `brickwright mindstorms export project.sb3 --template original.lms --out revised.lms` |
| Compile portable-integer BASIC offline | `brickwright crispbasic build program.bas --target msdos86 --out program.com` |
| Run a DOS or CP/M program | `brickwright machine run-program program.com --target msdos86` (use `cpm` for Z80 CP/M) |
| Use an existing repository CLI | `brickwright toolchain ...`, `brickwright machine ...`, `brickwright fpga ...`, `brickwright makecode ...` |

The `machine` command handles emulator configurations and boot plans. It can
run raw DOS 8086 and Z80 CP/M `.COM` files after installing the root dependencies
with `npm ci`. Specify the target because both systems use the same extension.
Console output goes to standard output. DOS returns the program's exit status and CP/M returns zero
on a normal exit. The instruction budget defaults to 20 million steps. Set
`--max-steps N` to a positive integer up to 20 million to shorten it. The
command exits with status 124 if the program uses its entire budget without
exiting. Use `--stdin FILE` to queue up to 64 KiB of raw console keystrokes.
Include carriage returns where the program expects Enter.

Use `BW_VERIFY_MACHINE_RUN_MEDIA=1 node --test test/machine-run-program.test.mjs`
to check the CLI against the three pinned ACK DOS programs from Media Lab.

The terminal conversion readers cover documented language subsets and report
unmapped constructs. `spike run` accepts a smaller USB streaming subset than
the general pseudocode compiler, as described in the
[SPIKE USB guide](../scripts/spike/README-usb-stream.md).

## Guest files

Use repeatable `--mount GUEST=HOST` options to copy host files into the guest’s
in-memory disk. Guest names are case-insensitive 8.3 filenames, and mounted
files may total up to 8 MiB. Guest changes stay in memory. Add
`--extract GUEST=HOST` once to save a guest file after a successful exit. The
destination must be a new path on a filesystem that supports hard links.
Extraction preserves the guest file's bytes, including any CP/M record padding.

```sh
brickwright machine run-program copy.com --target cpm \
  --mount INPUT.DAT=source.dat --extract OUTPUT.DAT=result.dat
```
