# Build, simulate, and share a CAD model

Enable **Settings → Workspace → CAD Editor**, then open **CAD**. Enable
this preference on each device where you want to open the CAD workspace.
Open the application menus with **⋯** if they are hidden in the compact layout.

## Make a design or open an existing one

1. With CAD open, use **File → New CAD design…** to start a model. Use
   **Edit → CAD tools → Shapes…** to add a primitive, then use **Move tool**
   to position it. **Fit model in view** brings the assembly into view.
2. To start from an existing part, use **File → Model library…** or
   **File → Import STL or STEP into CAD…**. To reopen an editable Brickwright CAD
   design, use **File → Open CAD design…** and select its `.bcad` file.
3. Use **File → Save CAD design (.bcad)…** for the editable CAD design.
   Use **Export CAD model…** for geometry interchange.

To make a parametric model from a program, add the **CAD shapes** extension.
The [peg board walkthrough](CAD-BLOCKS-LITE.md) shows how a variable controls
hole count and how to inspect or export the generated model source.

## Preview a moving assembly

1. Save your current design if you want to keep it. Open **Shapes →
   Simulation examples** and select **Four-bar linkage**.
2. Open **CAD → Program → Physics preview**. Use **Simulate** to inspect the
   joints. Drive port **A**, leave the other joints passive, and run the preview
   to watch the linkages move.
3. Stop the preview to change the model. Use the trace or replay controls
   in **Simulate** to inspect motion before testing a different setup.

The physics preview advances simulated poses while retaining the saved design
geometry. For scripted position and speed commands, add **CAD models** and
use the saved hinge or slider ports. The [motor program guide](CAD-EDITOR.md)
has examples of both types of actuator.

## Drive a CAD assembly from a circuit

1. Save the current project as an `.sb3`. In a workspace without an existing
   CAD motor program or circuit-to-CAD actuator connections, open
   **CAD → Program → Open Scout example…**. It loads a complete project with a
   rover, a circuit, and a program.
2. Choose **Blocks / pseudocode** under **Run as**. In the connection section,
   check the two motor-to-joint assignments and **Use circuit program when Run
   is pressed**.
3. Select **Run** on the CAD toolbar, then expand **Measurements** in
   **Program** while the rover moves. It reports motor current in amperes and
   shaft speed in rpm. Use **Stop** and **Reset simulation** before comparing
   another run from the initial pose.
4. To change the program, use **Edit program**. To see the power supply and
   motor wiring, use **Open circuit**. Stop the debugger or another simulation
   that owns the circuit before running the coupled program.

The **Arduino Uno** option compiles the program for the simulated ATmega328P
using the configured compiler service. The [co-simulation reference](CIRCUIT-CAD-CO-SIMULATION.md)
lists supported parts, connection settings, sensor behavior, and model limits.

## Choose what to share

| What the recipient needs | Save or export |
| --- | --- |
| The editable CAD design | `.bcad` from **Save CAD design (.bcad)…** |
| Geometry for a slicer or another CAD tool | **Export CAD model…**, then choose the format the receiving tool accepts |
| The CAD design, program, circuit, and saved connections together | `.sb3` from the application File menu |
| Motion from a physics preview | Trace CSV or video when offered in **Simulate** |

When reopening an `.sb3`, check the CAD assembly and the **Program** connections
before running. Connections follow the saved design, part, and joint IDs.
If you deliberately switched to a different design, use **Clear saved
connections** before adding new bindings. For a missing part or joint in the
same design, review the binding in **Program** and select an available
replacement. See the [project files guide](PROJECT-FILES.md) for backups and
recovery.
