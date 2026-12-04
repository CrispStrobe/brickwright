# Save, reopen, and recover projects

Save Brickwright work as an `.sb3` when you want to open it again, move it
to another device, or share it with another Brickwright user.

## Save the workspace

- In the web editor, use **File → Save to your computer** to download an
  `.sb3`.
- In the installed app, **File → Save project** writes to the active
  document when one is open. Use **Save project as…** to make a copy with
  a different name or location.

The archive carries the Scratch project and its referenced artwork and sounds.
Brickwright also saves supported workspace data, including Code source,
circuit layout, Controller widgets, and Robot Lab or CAD state when present.
Use Brickwright to reopen and inspect that workspace data. Scratch can read
the Scratch portion of a compatible project.

Keep the original ROMs, disk images, and firmware files you supplied to an
emulator. A local file selected for a running machine may belong only to that
session. Use its disk or file download action, where available, to keep
guest changes. See the [machine guide](MACHINES.md#boot-and-use-a-disk).

## Choose a file to exchange

| What the recipient needs | Save or export |
| --- | --- |
| The whole editable Brickwright workspace | `.sb3` from the File menu |
| Editable source for another editor | **Save code as…** in Code |
| A program for an emulator or board | The selected profile's **Download** or firmware action |
| A standalone circuit or schematic | **Save circuit** or **Export circuit…** |
| A costume, sprite sheet, or sound | [Artwork and sound exports](ARTWORK-WORKFLOWS.md#choose-which-file-to-share) |
| An editable CAD design or CAD geometry | [`.bcad` or a geometry export](CAD-WORKFLOWS.md#choose-what-to-share) |
| A Robot Lab model for another editor | LDraw or another supported model format from the Robot Lab file actions |
| Recorded Robot Lab measurements | **Download CSV** in Measurements |
| An editable project for the MakeCode editor | `.mkcd` using **To MakeCode** or **To MakeCode Arcade** |

Use the [Code](CODE-WORKFLOWS.md#find-the-output-and-save-the-right-file),
[Circuit](CIRCUIT-WORKFLOWS.md#exchange-circuit-files),
[Robot Lab](ROBOT-LAB-WORKFLOWS.md#record-a-measurement), and
[MakeCode](MAKECODE-WORKFLOWS.md#export-for-an-editor-or-a-device) guides for
format-specific steps.

## Reopen and check a project

1. Save the project you are currently editing if you want to keep it.
2. Use **File → Load from your computer** to open the saved copy.
3. Check **Blocks** and the project title, then open the workspaces you
   used. For example, check the Code text and target, the Circuit layout,
   and the saved Controller widgets. For Robot Lab, check the model, mat,
   and any saved measurements.
   Use [Controller → Play](CONTROLLER-WORKFLOWS.md#connect-a-slider-to-a-gauge)
   to try a saved widget binding.
4. Start the intended example or program again with its original profile.
   Reattach any required external media.

Opening a project replaces its workspace data. A Scratch project without
Brickwright workspace data opens with empty Brickwright-specific sections.
If the app reports a newer or unreadable workspace format, keep the original
file. Try the Brickwright version that saved it or open a known-good copy.
For a save refused because the project is too large, export recordings
to CSV before clearing unused content and saving again.

## Undo edits and recover earlier versions

Use **Undo**, **Redo**, and the **History** button for recent edits. History
shows the editor or project action and lets you move across several edits in
one step. It keeps the editing timeline for the current session.

Use **Settings → Autosave & history…** for saved project versions. Select
**Save version now** to capture the current project. Use **Download** next
to a version to keep an independent `.sb3` file, or **Restore** to replace
the editor with that version. Save a separate copy of your current work
before restoring if you need both versions.

Autosave versions are stored in the browser or installed app. Where a folder
option is available you can also save copies into that folder. On Android,
use **Download** to keep a copy outside the app. If Brickwright offers a
recovery version after an interruption, check its title and timestamp before
choosing **Reopen** or **Save autosave copy…**.

The [bundle integrity reference](PROJECT-BUNDLE-INTEGRITY.md) records format
and recovery checks for contributors.
