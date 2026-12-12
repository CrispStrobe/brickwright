The Z80 runs a CP/M program from address $0100. A write to I/O port $40
updates the 74HC374 latch. Q2 enables the L293D channel, and Q1 and Q0
control its direction.

Switch to **Sim mode** and watch the motor run forward, coast, reverse,
brake, and coast again. The firmware disables the bridge before changing
direction inputs. The program writes its result to the CP/M console.
