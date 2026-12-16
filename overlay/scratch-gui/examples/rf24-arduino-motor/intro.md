# Two Arduinos and an RF24 motor link

The left Uno sends an addressed one-byte packet through its SPI radio. The
right Uno's radio listens on the same channel and address. The Scratch program
reads the packet through the receiver's SPI pins and applies its direction
to the H-bridge. The forward LED lights with the motor and goes dark on Stop.

The Circuit model uses fixed one-byte payloads. Try a different receiver
channel to observe a missed packet. Byte 7 is neutral in this example. Bytes
0–6 reverse and 8–14 move forward. The radio reporter returns −1 when no
packet arrived.

For actual hardware, use one Uno and one nRF24L01+ per endpoint. Power each
radio from a stable 3.3 V supply and keep the Arduino and its radio at the
same ground. The two endpoints exchange packets over the air. The Uno firmware in `examples/circuit/nrf24` in [CrispLib](https://github.com/CrispStrobe/CrispLib)
stops the receiver after 400 ms without a valid command.

## Several packets and an acknowledgement

Use [network.bw](network.bw) with this same circuit and load its text into
Pseudocode. The matching blocks are in the nRF24L01+ extension. Set up both
roles with the network block and match the channel and address width.
The blocks use 1 Mbps and 16-bit CRC. The
example opens receive pipes 1 and 2. On the radio, pipes 2–5 share the final
address bytes of pipe 1.

Queue up to three packets with an even number of hexadecimal digits
from 2 to 64. Use the start block and poll **RF24 queue status**. A value
of 0 means the FIFO still has entries, 1 means it drained, and −4
means the radio exhausted its ACK attempts. Start again to retry the
remaining entries or abort to discard them. After reading a packet, read
**RF24 received pipe** before reading the next packet.

The example receives `0E` and `0F01` on pipe 2. The first is acknowledged
with the reply `2A2B2C`. The second uses NO_ACK. The network example
uses the nRF24 simulator with ACK-payload and TX-FIFO support.
