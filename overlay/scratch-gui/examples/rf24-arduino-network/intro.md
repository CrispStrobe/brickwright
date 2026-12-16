# RF24 packet queue and acknowledgements

Choose Arduino Uno, Raspberry Pi Pico, or ESP32 in the Gallery's Chip menu.
Both endpoints use the selected board. Open Blocks and press the green flag
to run the packet queue. If the stage is hidden, click **Show right panel**
to reveal Go and Stop. Open Circuit to see the motor indicator or Code to
inspect the Pseudocode.
Set up both roles with the network block and match the channel and address width.
The blocks use 1 Mbps and 16-bit CRC. The example opens receive pipes 1 and 2.
On the radio, pipes 2–5 share the final address bytes of pipe 1.

Queue up to three packets with an even number of hexadecimal digits
from 2 to 64. Use the start block and poll **RF24 queue status**. A value
of 0 means the FIFO still has entries, 1 means it drained, and −4
means the radio exhausted its ACK attempts. Start again to retry the
remaining entries or abort to discard them. After reading a packet, read
**RF24 received pipe** before reading the next packet.

The example receives `0E` and `0F01` on pipe 2. The first is acknowledged
with the reply `2A2B2C`. The second uses NO_ACK. The network example
turns on the forward motor indicator after it verifies both packets and the
ACK reply. Stop turns the indicator off.
