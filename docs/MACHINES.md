# Run, boot, and inspect machines

Start with the item you have. Source code, an executable, and a boot disk each
use a different entry point.

| Input | Where to start | Where to look for output |
| --- | --- | --- |
| Editable source | **Code → Examples**, then **Run** with that example's machine and profile | **Controller** for console, display or board I/O, and **Code** for diagnostics |
| Linked EM22, EM24, or EM44 image | **Run linked EM image…** in the Code file menu | **Controller** for output and **Code** for the exit status |
| DOS or CP/M .COM program | **Run DOS .COM…** or **Run CP/M .COM…** in the Code file menu | **Controller** |
| 360 KiB PC/XT boot image | **Boot PC/XT .IMG…** in the Code file menu | **Controller** |
| 386 hard disk or FreeDOS media | **Manage machines…** in the Code machine picker | **Controller** with the guest display in focus |

## Run a compiled file

1. In **Code**, stop any running program and open the file actions in the
   **…** menu. If you are in a machine-specific workspace, select
   **Scratch Stage** to reach the general file actions.
2. Select the matching action from the table and choose your file. For a
   `.COM` file, use the operating system targeted by the original build.
   For EM, use the linked load image produced by **Download** or the compiler.
3. Check **Controller** for output. Use **Stop** to interrupt execution
   and check **Code** for loading errors or a guest exit status. The
   editor keeps its source available for the next build.

From the terminal you can run a linked EM image with
`brickwright ack em-run program.out` or a raw DOS or CP/M program with
`brickwright machine run-program program.com --target msdos86`. Use
`--target cpm` for CP/M. The [CLI guide](CLI.md) covers queued input, command
tails, file mounts, and extraction.

## Boot and use a disk

1. In the **Code** machine picker, choose **Manage machines…**. Select
   **Boot a local 8086 floppy** for an XT floppy or choose a route under
   **Local 386 media**.
2. For **Boot a local DOSBox HDD**, select the raw hard disk and an optional
   configuration that describes that disk. The selected filename and disk
   geometry must agree with the configuration. For **FreeDOS VGA (named 386
   profile)**, follow its media fields and choose **Boot FreeDOS VGA**. Use
   local media when you need to repeat the run with specific bytes.
3. Open **Controller** and focus the guest display, such as **AT VGA**, before
   typing. Where a disk download action is available, pause the machine and
   save a copy before closing the session.

The [x86 media guide](I80386-CLI-GUI-MEDIA.md#lite-gui) covers supported image
sizes, disk geometry, BIOS overrides, and session behavior. The [loading
scope](X86-LOADING-SCOPE.md) identifies which backend runs each route.

## Inspect a machine configuration from the terminal

From a [prepared checkout](DEVELOPMENT.md#build-the-web-editor), import a media
manifest, validate the resulting config, then inspect the selected target and
media slots. Save this example beside your floppy as `brickwright-media.json`.

```json
{
  "title": "Local XT floppy",
  "machine": "i8086",
  "machineConfig": "PCXT8086",
  "slots": { "floppy": "floppy.img" },
  "floppy": {
    "geometry": { "cylinders": 40, "heads": 2, "sectors": 9, "bytesPerSector": 512 }
  },
  "boot": true
}
```

```sh
brickwright machine import-manifest brickwright-media.json > xt.json
brickwright machine validate xt.json
brickwright machine activate xt.json
```

Validation reports configuration errors. Activation prints a boot plan with
`targetKind`, `bootMedia`, and `wouldFetch` using placeholder media bytes.
Use **Manage machines…** to run an actual guest. Use `machine import-dosbox`
to convert a supported configuration and `machine normalize` to inspect the
canonical schema.

## Diagnose an empty display or a stalled run

Observe **Code** for source or compiler diagnostics and **Controller** for
guest output. If Controller still shows a previous board, check the selected
machine and profile, then reopen the matching example and run it. For a
disk guest, focus the display and check which media slot the machine used.
For a circuit, observe any serial output and the signals attached to the
selected board.

Open **Debugger** to pause, step, or inspect registers on a supported target.
Follow the [debugger guide](DEBUGGER-WORKFLOWS.md) for breakpoints and
recordings. Use the [target matrix](TARGET-EMULATOR-PERFORMANCE.md) to check which
debugger and peripheral capabilities apply. Record the example or program,
selected profile, artifact format, and the first visible diagnostic when
reporting a problem.
