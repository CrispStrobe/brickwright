# Build, run, and measure a robot

Open **Robots** to work in Robot Lab. Use **Simulate** to run a model,
**Build** to change its assembly, and **Instructions** to inspect how the
parts connect.

## Run a gallery model

1. Save your current project before choosing a gallery example that brings its
   own program. Open **Examples** and select **Survey rover**. If the gallery
   has more results below the visible entries, scroll to load them.
2. In **Simulate**, check that the rover is on the **Plain** mat. Press
   **Run** and watch the rover drive to its survey point, nod its sensor
   head, and return.
3. Check ports **A** and **B** for the wheel motors, **C** for the head motor,
   and **D** for the distance sensor. The example uses a programmed motion
   sequence. The distance sensor provides a reading while the rover moves.
4. Use **Pause** to inspect a pose, or **Reset** to start again from the
   original pose.

The [Survey rover notes](SIM-LAB.md#survey-rover-three-motors-and-a-nodding-sensor-head)
describe the programmed motion and how the parts connect. See the
[gallery guide](EXAMPLE-SURFACES.md#find-a-robot-lab-example) for model filters
and lesson previews.

## Check the connection between a program and a model

Use **Program connection** to check the model brick and the loaded
extension. Select **Connect** when that route calls for it, then use
**Run** to start the program. Compare the program's ports with the model's
port labels and readings. If a motor remains still, check whether the
program commands it, whether it is bound to the port, and whether the
mechanism can turn.

For a SPIKE model shared with the SPIKE arena, use the app's handover
controls to choose the active workspace. For other modelled bricks,
the [connections guide](ROBOT-LAB-CONNECTIONS-AND-BUTTONS.md) lists the
supported extensions and transport choices.

## Change an assembly and inspect it

In **Build**, select a part and inspect its connectors and pose before
moving it. Use snapping to join a matching connector, then check in
**Instructions** that the new part is connected as intended. Return to
**Simulate** and try the same program and mat. Change only one part of the
mechanism at a time when comparing the result.

Save the whole project as an `.sb3` to keep the model, program, and
measurement definitions together. Export an LDraw model when you need its
geometry in another editor. See the [build controls](SIM-LAB.md#the-toolbar)
and the [model builder reference](ROBOT-LAB-MODEL-BUILDER.md).

## Record a measurement

1. Open **Simulate → Show → Measurements**. Add a reading or use
   **Reset to recommended measurements** to see what the model supports.
2. Select **Time plot** for the readings you want to compare. For the rover,
   choose the head motor angle and an assembly speed reading. Confirm the
   target and units before starting.
3. Reset the model, select **Start recording**, and run the program.
   Select **Stop recording** when the motion you want has completed.
4. Repeat with the same model and measurement definitions to compare the
   two runs. Use **Download CSV** to save the readings and their simulated
   times. Save the project to keep completed recordings with its current model.

Readings that lack a valid target or sample appear as **Unavailable** or a
gap. The [measurement reference](ROBOT-LAB-MEASUREMENTS.md) explains the
quantities, simulation-clock sampling, and comparison limits.

## Drive a CAD assembly with a circuit

For the Scout rover workflow, enable **CAD Editor** in **Settings → Workspace**.
Open **CAD → Program** and choose **Open Scout example…**. In the Program
drawer, check how the circuit motors are linked to joints and which program
route is selected. Use **Run** to observe the coupled drive, then **Stop**
and **Reset** to repeat the run. The [co-simulation guide](CIRCUIT-CAD-CO-SIMULATION.md)
describes the circuit clock, motor connections, and feedback.
