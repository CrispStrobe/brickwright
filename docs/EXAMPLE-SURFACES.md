# Find and open an example

Save your current project before opening an example. Depending on the card,
Brickwright can load source, replace the circuit or robot model, select a
machine and run profile, or install a Controller layout.

| What you want to try | Where to look |
| --- | --- |
| A program in a specific language or for a specific machine | [Code examples](#find-a-code-example) |
| A breadboard circuit, an instrument exercise, or a wired computer | [Circuit examples](#find-a-circuit-example) |
| A robot assembly or a mechanical demonstration | [Robot Lab examples](#find-a-robot-lab-example) |
| A guided exercise with steps and hints | [Brickwright lessons](LESSON-WORKFLOWS.md) |

## Find a Code example

1. Use **Code → Examples** for a quick list scoped to your current machine,
   language, and applicable run profile.
2. Select **Examples library** to search outside that context. Use the
   **Machine**, **Language**, and **Targets** filters to narrow the results.
3. If a title has several variants, expand it and choose the entry for
   the intended machine and language. Review any prompt about changing
   the machine or profile.
4. Check the source and Run profile in Code. Press **Run** and look in
   **Controller** for console or screen output and **Circuit** for
   connected pins and components.

For example, choose the C variant of **Print 42 in EM22** on **Scratch Stage**.
The [Code guide](CODE-WORKFLOWS.md#run-a-first-example) walks through editing
and downloading its linked image.

## Find a Circuit example

1. Open **Circuit → Examples**. Search by title or narrow with **Type**,
   **Lvl**, **Parts**, and **Chip**. Check the board or chip label before
   opening a wired example. Use the information control where available
   to read about the circuit and what to observe.
2. An example can load only a board or come with program source. If Brickwright
   asks to replace the project, review the prompt before accepting.
3. Inspect the wiring and look for the matching output. A passive experiment
   can be measured in Circuit. A computer bench may provide a program or
   boot image, a Controller face, and debugger controls. Open the relevant
   pane and follow the example's instructions to start it.

For a first bench, use **Voltage divider** and match the circuit with the 9 V
source and two 10 kΩ resistors. The [Circuit guide](CIRCUIT-WORKFLOWS.md)
shows which nodes to measure. For a program attached to a bench, keep the same
machine and profile when you reopen your saved copy.

## Find a Robot Lab example

1. Open **Robots → Examples**. Use **Search models and physics**,
   **Physics topic**, or **Model size**. Scroll the results to see more
   matching cards. The filters search the entire available catalog.
2. Use **Read lesson** to inspect the mechanism before loading. Return to the
   gallery to open the model. A card with an included program loads it along
   with the assembly.
3. In **Simulate**, check the mat and the program connection. Then press
   **Run** and compare the motion with the lesson. The
   [Survey rover walkthrough](ROBOT-LAB-WORKFLOWS.md#run-a-gallery-model)
   gives a starting model with three motors and a distance sensor.

Some builds offer **Include experimental** to reveal additional entries.
Check the card's simulation status when choosing a model for a repeatable
motion exercise.

## Diagnose a failed example

Check the example title, catalog ID where available, machine, and profile.
Record which pane shows the problem, the action you took, and the expected
result. If the example uses an attached board, check that the board loaded
and that the program addresses its pins or ports. If the example shows a
console or guest display, check the selected [Controller surface](CONTROLLER-WORKFLOWS.md).
Use the [diagnostic log](DIAGNOSTIC-WORKFLOWS.md) to record the example load
and the first run when reporting a failure.

For contributor checks, see [Circuit example authoring](CIRCUIT-EXAMPLE-AUTHORING.md)
and [gallery artwork generation](GALLERY-ARTWORK.md). The gallery index lists
packaged assets. Verify output in the relevant runner when editing an example.
