The 65C02 runs the program from ROM. The W65C22 drives the L293D
through PB2 (enable), PB1 (input 1) and PB0 (input 2). Its Timer 1
paces the motor phases.

Switch to **Sim mode** and watch the motor run forward, coast, reverse,
brake, and coast again. The bridge is disabled during direction
changes and the program leaves it off if the timer fails.
