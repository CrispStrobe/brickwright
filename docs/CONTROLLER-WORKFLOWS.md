# Use the Controller and build a widget panel

Open **Controller** in the right pane. Depending on the project and run
profile, it can show a console, a guest display, a board face, or a panel of
widgets saved with the project.

## Find the running program's output

1. In **Code**, confirm the machine and profile, then choose **Run**. For a
   Blocks project, use the green flag. Compiler messages and run status are
   in **Code**.
2. Open **Controller** and choose **Play** when its mode controls are
   visible. If the **Controller surface** picker appears, choose **Screen**,
   the named terminal, or **Widgets** according to what the project uses.
3. Focus the display or terminal before typing. For a program that drives
   a pin or an LED on a breadboard, open **Circuit** to inspect the connected
   component. Use **Debugger** for machine registers and breakpoints.

On supported micro:bit and Calliope mini simulator runs, use the board face
for buttons and LEDs and read logs in the serial area. **Sensors** in the
run toolbar opens the available sensor controls. A program that uses
recognized sensor APIs opens them automatically. **Defaults** restores
the initial sensor values when available.

## Connect a slider to a gauge

1. In **Blocks → Variables**, make a variable called `speed` **For all sprites**.
   This gives the panel a shared variable it can find.
2. In **Controller**, choose **Edit**, then **+ Add Widget**. Add a **Slider**
   and a **Gauge**. Drag them apart so both are visible.
3. Select the slider. In the inspector under **Binding**, choose
   **Variable** as the target and enter `speed` as its name. Confirm with **✓**.
   Repeat for the gauge, using the same variable.
4. Choose **Play** and move the slider. The slider writes `speed` and the
   gauge reads it. You can also show the `speed` monitor on the Scratch stage
   to check the value. Both widgets default to a 0–100 range.

Use the widget inspector to set ranges, labels, and placement. **Hide binding
targets** hides the labels on the panel while keeping the bindings active.
Save the workspace as an `.sb3` to keep the panel and its bindings with the
program. After reopening, choose **Play** and test the input again.

## Choose what a widget controls

| Target in the inspector | How to use it |
| --- | --- |
| **Variable** | An input widget writes the named Scratch variable. A supported display widget reads it. |
| **Program only** | Add the **Controller** extension in Blocks and use the widget's name in its reporters or display commands. For instance, use **value of** to read a slider and **pressed?** to read a button. |
| **Board part** | Select the actual part on the loaded circuit. Enter a parameter when the part binding requires one. Use **Play** to activate the board binding. |
| **Pin** | Enter a supported pin name for the loaded board. Use **Play** and verify the corresponding signal in **Circuit**. |
| **Unbound** | Keep the widget on the panel with no binding target. |

If a control has no effect, check its binding in **Edit**. A Program only
button needs a block that reads it. A circuit binding needs the part or pin
on the active board. If you have switched machines, check the Code profile
and Controller surface before running again. See the [Code guide](CODE-WORKFLOWS.md)
for machine and profile changes and the [project files guide](PROJECT-FILES.md)
for reopening a saved layout.
