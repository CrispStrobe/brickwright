# Edit costumes, backdrops, and sounds

Select a sprite to work on its **Costumes** or **Sounds**. Select the stage
to work on its **Backdrops** or sounds. Use **File → Save to your computer**
in the web editor to keep the whole project as an `.sb3`.

## Draw or import artwork

1. In **Costumes** or **Backdrops**, choose **Paint** for a blank image,
   pick an asset from the library, or choose **Open file…** to import an
   image from your device.
2. In vector mode, use the pen to place points. Drag while placing a point
   to draw Bézier handles. Select the first point to close the path, or
   press Enter to finish an open path. Use **Reshape** to edit the points
   and handles later.
3. In bitmap mode, use the brush and choose the layer to paint on. Use
   **Add layer** to keep a new element editable on its own. Use the
   rectangle, lasso, or wand tool to select pixels for moving or editing.

On desktop, hold Space while dragging to pan. Duplicate an asset before
using **Convert to Bitmap** or **Convert to Vector** if you want to keep
the original alongside the converted copy.

## Make a frame animation

1. Select the costume and choose **Pixel editor**. Draw the first frame.
   Use **Layers** to keep details editable and choose colours from the
   palette. Changing a palette colour updates the pixels that use it.
2. Open **Frames** and choose **Duplicate frame**. Edit the copy, set a
   **Frame duration (ms)**, then use **Play** to preview it. **Onion skin**
   shows the previous frame while you draw.
3. Choose **Save** in the Pixel editor to update the costume, then save
   the `.sb3` so the editable frames and layers travel with it.
4. For a sprite sheet, use **Export sprite sheet PNG**. For separate Scratch
   costumes you can switch between in Blocks, use **Add frames as costumes**.
   This also keeps the complete animation in the original costume.

Use **Import sprite sheet PNG** to start from an existing sheet. Enter the
   frame dimensions in PNG pixels, choose **Preview slices**, then use
   **Replace frames with slices** when the preview matches the sheet. Use a
   duplicate costume if you want to keep your current timeline.

## Edit and export a sound

1. Open **Sounds** for the selected sprite or stage. Choose a sound from
   the library, use **Upload Sound**, or choose **Record** and grant
   microphone access to record a clip.
2. Select the sound and press **Play** to hear it. Drag across the waveform
   to select a passage. Use **Copy to New** to make a separate sound from
   that passage, or apply an effect such as **Fade in** or **Fade out** and
   play it again to check the result.
3. Use the sound's **export** action to download the audio asset. Save the
   full project to keep the audio with its sprite or stage and scripts.

## Choose which file to share

| What the recipient needs | Save or export |
| --- | --- |
| An editable project with bitmap layers or a pixel animation timeline | Save the artwork to the costume, then save the `.sb3` |
| An ordinary costume or backdrop image | **Save file** in the Paint editor downloads the costume's SVG or bitmap asset |
| A transparent image or sprite sheet from indexed pixel art | **Export transparent PNG** or **Export sprite sheet PNG** |
| Audio for another app | Export the selected sound from **Sounds** |

Scratch reads the ordinary rendered costume from a compatible `.sb3`.
Reopen the project in Brickwright to edit the saved layer stack or frame
timeline. See the [project files guide](PROJECT-FILES.md) for workspace
save and recovery.
