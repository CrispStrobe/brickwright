# Two Arduinos and an RF24 motor link

The left board sends an addressed one-byte packet through its SPI radio. The
right board's radio listens on the same channel and address. The Scratch program
reads the packet through the receiver's SPI pins and applies its direction
to the H-bridge. The forward LED lights with the motor and goes dark on Stop.

This example uses fixed one-byte payloads. Try a different receiver
channel to observe a missed packet. Byte 7 is neutral in this example. Bytes
0–6 reverse and 8–14 move forward. The radio reporter returns −1 when no
packet arrived.

For actual hardware, use one Uno and one nRF24L01+ per endpoint. Power each
radio from a stable 3.3 V supply and keep the Arduino and its radio at the
same ground. The two endpoints exchange packets over the air. The Uno firmware in `examples/circuit/nrf24` in [CrispLib](https://github.com/CrispStrobe/CrispLib)
stops the receiver after 400 ms without a valid command.

The **RF24 packet queue and acknowledgements** example uses the same circuit.

Choose Uno, Pico, or ESP32 in the Gallery's Chip menu to load the
matching two-board circuit. The Blocks and Pseudocode program stays the same.

| Board | CE | CSN | SCK | MOSI | MISO | IRQ | Motor EN / IN1 / IN2 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Arduino Uno | D9 | D10 | D13 | D11 | D12 | D2 | D4 / D5 / D6 |
| Raspberry Pi Pico | GP20 | GP17 | GP18 | GP19 | GP16 | GP21 | GP4 / GP5 / GP6 |
| ESP32 | GPIO16 | GPIO5 | GPIO18 | GPIO23 | GPIO19 | GPIO17 | GPIO25 / GPIO26 / GPIO27 |

The motor pins are on the receiver. Both radios use 3.3 V and share a
ground with their controller.
