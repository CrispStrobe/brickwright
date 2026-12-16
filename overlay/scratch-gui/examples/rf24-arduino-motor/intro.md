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

The **RF24 packet queue and acknowledgements** example uses the same circuit.
