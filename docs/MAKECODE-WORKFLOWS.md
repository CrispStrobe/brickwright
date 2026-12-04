# Open, run, and export MakeCode projects

Use an editable MakeCode project for exchanging source, a Brickwright project
for editing the translated blocks, or firmware for a particular physical
board. Each workflow has a different output.

| What you want to do | Use |
| --- | --- |
| Open a project in Brickwright | **Code → Open** for a local file, or **MakeCode…** for a share link |
| Run the retained MakeCode project | **Run in MakeCode simulator** when the original project and runtime are available |
| Edit or play a translated Arcade game | **To blocks**, then the green flag and the Arcade view in **Controller** |
| Open a project in a MakeCode editor | **To MakeCode** or **To MakeCode Arcade** to download a native `.mkcd` |
| Program a physical board | **Firmware for the board**, with the exact Arcade board selected when applicable |

## Open a project or cartridge

1. Save your current Brickwright project. In **Code**, open a local
   `.mkcd`, `.pxt`, or MakeCode PNG cartridge. Firmware files such as
   `.hex` and `.uf2` can also carry a MakeCode project.
2. Check the detected target and read the import report. If Brickwright
   reports that a firmware file has no embedded source, obtain the editable
   project or share link. When only a share link is available, choose
   **MakeCode…** and paste it. The share route fetches the project over the network.
3. Keep the original file if you will compare translations or edit the
   source in MakeCode later. Save the Brickwright workspace as an `.sb3`
   to keep its project state.

A regular image and a MakeCode PNG cartridge have different contents.
The cartridge carries the project alongside the image. Some micro:bit
`.hex` files carry MicroPython instead of MakeCode. When Brickwright
extracts Python, use the matching Python simulation route in **Code**.

## Choose how to run it

- **Run the retained MakeCode project.** Use **Run in MakeCode simulator**
  when the action is available. It uses MakeCode's own compiler and
  simulator. Check the Code status for missing runtimes or packages.
- **Run the translated Arcade game.** Import the source, read the
  conversion report, and use **To blocks**. Open the Arcade view in
  **Controller** and press the green flag. Test the controls and behaviors
  you care about. Unsupported constructs are reported in the translation.
- **Run firmware on the emulated micro:bit V2.** Use **Run on the emulated
  micro:bit V2** when offered for a supported project. It compiles against
  firmware bases prepared for the emulator. Look for the LED matrix in the
  board view and serial output in Debugger.

If the Code status names a missing extension or unsupported feature, keep
the original project and check that behavior in the compatible MakeCode
runtime. The [interop reference](MAKECODE.md) describes the translation and
emulation boundaries.

## Export for an editor or a device

Use **To MakeCode** or **To MakeCode Arcade** to download a native project
and import it in the matching MakeCode editor. An unchanged imported project
can retain its original files. After edits, check the export report for
unsupported or approximated behavior.

Use **Firmware for the board** when the target and compiler assets are
available. Arcade requires a board selection. Check the board model and the
output format before following its bootloader procedure. If compilation
needs a package or firmware base that Brickwright cannot supply, use the
native project in the target's MakeCode editor. See
[hardware workflows](HARDWARE-WORKFLOWS.md) for the device side.

## Convert an Arcade project from the terminal

Follow the [web editor setup](DEVELOPMENT.md#build-the-web-editor) through the
GUI dependency installation and VM overlay steps. Source conversion runs
without a frontend build. These commands use the checked-in Arcade fixture.

```sh
brickwright makecode to-sb3 test/fixtures/makecode/arcade-assets.hex \
  --target arcade -o game.sb3 --bw game.bw
brickwright makecode to-project game.sb3 --target arcade -o game.mkcd
```

Open `game.sb3` in Brickwright, edit the translated source in `game.bw`,
or open `game.mkcd` in MakeCode Arcade. Read the diagnostics for each
conversion. Supply `--target` for bare TypeScript and for export. When a
download already identifies its target, the importer uses that target.

Use `to-ts` for generated TypeScript and `to-hex` for firmware compilation.
The firmware route needs the synced MakeCode runtime and, for Arcade,
`--board` for the intended hardware. The separate `run` command supports
the micro:bit and Calliope board routes. See the [CLI target table](MAKECODE.md#the-command-line-every-target-and-run-2026-10-13).
If the CLI reports `CLI_INTEGRATED_GUI_REQUIRED`, repeat the preparation
steps so the integrated libraries and VM match the checkout.

## Recover a tutorial with its assets

A tutorial Markdown file can contain asset declarations, extra TypeScript,
and package dependencies outside its main code block. For Arcade or micro:bit,
save the tutorial and the exact code you want from it as separate files.

```sh
brickwright makecode tutorial-to-project tutorial.md --main main.ts \
  --target arcade -o tutorial.mkcd
brickwright makecode to-sb3 tutorial.mkcd -o tutorial.sb3 --bw tutorial.bw
```

The assembly step retains declared assets and dependencies. Some JRES inputs
need the synced target's resource generator. Read the conversion report when
you open the assembled project. The [tutorial reference](MAKECODE.md#recover-complete-tutorial-inputs-offline)
explains file ordering and unsupported inputs.
